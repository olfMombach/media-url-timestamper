/*
 * Media URL Timestamper (Android port)
 * Original Copyright (C) 2017 Kestrel - MPL 2.0
 */

"use strict";

const LOCATION_CHANGE_INTERVAL_MS = 1000;

var options,
    currentSite,
    currentMethod,
    currentLocation,
    initialLocation,
    automaticMode,
    updateTimer,
    locationChangeTimer,
    locationChanged,
    frameWindow,
    prevAutoZone,
    prevLivePlaying;

function setupOptions() {
  identifyWebsite();
  if (!currentSite) {
    return;
  }

  automaticMode = options.automaticTimestamp;
  updateAction();

  // Detect location change (also catches SPA navigation on m.youtube.com)
  clearInterval(locationChangeTimer);
  locationChangeTimer = setInterval(function() {
    let url = window.location.href;
    if (url != currentLocation) {
      checkMethodAvailable();
      updateAction();
      currentLocation = url;
      initialLocation = url;
      locationChanged = true;
    }
  }, LOCATION_CHANGE_INTERVAL_MS);

  setupAutomaticTimestamp();
}

function setupAutomaticTimestamp() {
  clearInterval(updateTimer);
  if (automaticMode) {
    updateTimer = setInterval(function() {
      if (checkMethodAvailable()) {
        doTimestamp();
      }
    }, options.pollIntervalSec * 1000);
  }
}

function identifyWebsite() {
  let host = window.location.hostname;
  currentSite = websites.find((site) =>
    site.domains.some((d) => host == d || host.endsWith("." + d)));
}

function checkMethodAvailable() {
  currentMethod = null;
  if (currentSite) {
    for (let method of currentSite.methods) {
      if (!method.disabled && isValidPath(method.paths)) {
        currentMethod = method;
        break;
      }
    }
  }
  return currentMethod != null;
}

function doTimestamp(force) {
  let targetWindow = frameWindow || window;
  targetWindow.postMessage({type: "getMediaTime", force, websiteId: currentSite.id}, '*');
}

window.addEventListener("message", function(event) {
  if (!event.data || !currentSite) {
    return;
  }
  switch (event.data.type) {
    case "returnMediaTime": {
      let timeSec = event.data.time;
      let durationSec = event.data.duration;
      let livePlaying = event.data.livePlaying;
      if (timeSec && durationSec && currentMethod) {
        let force = event.data.force;
        let autoZone = durationSec > options.minimumDurationMin * 60 &&
                       timeSec > options.ignoreStartSec &&
                       timeSec < (durationSec - options.ignoreEndSec);
        if (force || autoZone) {
          let timeString = convertTimeToString(timeSec, currentMethod.format);
          updateTimestamp(timeString);
        }
        // Clear timestamp when transitioning into start/end ignore regions
        if (!locationChanged && !autoZone && prevAutoZone) {
          updateTimestamp("");
        }
        prevAutoZone = autoZone;
        locationChanged = false;
      } else if (livePlaying && !prevLivePlaying) {
        // Clear timestamp when going from delayed to live
        updateTimestamp("");
      }
      prevLivePlaying = livePlaying;
      break;
    }
    case "mediaFrame":
      frameWindow = event.source;
      break;
  }
}, false);

function updateTimestamp(timeString) {
  let oldURL = window.location.href;
  let searchParams = new URLSearchParams(window.location.search);
  let hash = window.location.hash;

  if (!currentMethod) {
    return;
  }

  if (currentMethod.type == "hash") {
    hash = timeString ? "#" + currentMethod.parameter + "=" + timeString : "";
  } else {
    if (!timeString) {
      searchParams.delete(currentMethod.parameter);
    } else {
      searchParams.set(currentMethod.parameter, timeString);
    }
  }

  // Remove other timestamps
  for (let method of currentSite.methods) {
    if (method != currentMethod) {
      if (method.type == "hash") {
        if (window.location.hash.startsWith("#" + method.parameter + "=")) {
          hash = "";
        }
      } else {
        searchParams.delete(method.parameter);
      }
    }
  }
  let query = searchParams.toString();
  query = (query.length > 0 ? "?" : "") + query;

  if (query != window.location.search || hash != window.location.hash) {
    let newPath = window.location.pathname + query + hash;
    // Replace history entry and preserve existing state
    window.history.replaceState(window.history.state, "", newPath);
    updateAction();
    // Desktop only: remove old timestamp URL from global history
    if (!options.keepOriginalVisited || oldURL != initialLocation) {
      browser.runtime.sendMessage({action: "historyDeleteUrl", url: oldURL}).catch(() => {});
    }
    // Update current location so it is not detected as a location change
    currentLocation = window.location.href;
  }
}

function isValidPath(paths) {
  const segments = window.location.pathname.replace(/^\/|\/$/g, '').split("/");
  for (let path of paths) {
    if (["", "/"].includes(path))
      return true;
    let patterns = path.replace(/^\/|\/$/g, '').split("/");
    if (patterns.length > segments.length)
      continue;
    let match = true;
    for (let i = 0; i < patterns.length; i++) {
      // Wildcard matching for path segments, last segment only needs to match
      // start when not closed with trailing slash.
      if (patterns[i] != "*") {
        if (i == patterns.length - 1 && !path.endsWith("/"))
          match = segments[i].startsWith(patterns[i]);
        else
          match = segments[i] == patterns[i];
      }
      if (!match)
        break;
    }
    if (match)
      return true;
  }
  return false;
}

function convertTimeToString(timeSec, format) {
  if (format == "seconds") {
    return Math.trunc(timeSec);
  }
  // Convert seconds to {hours}h{minutes}m{seconds}s
  let hours = Math.trunc(timeSec / 3600);
  let minutes = Math.trunc(timeSec / 60) % 60;
  let seconds = Math.trunc(timeSec % 60);
  return (hours > 0 ? hours + "h" : "") +
         (minutes > 0 ? minutes + "m" : "") +
         (seconds > 0 ? seconds + "s" : "");
}

function updateAction() {
  browser.runtime.sendMessage({action: "updateAction",
                               show: currentMethod != null,
                               automatic: automaticMode}).catch(() => {});
}

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!currentSite) {
    return;
  }
  switch (message.action) {
    case "doTimestamp":
      if (checkMethodAvailable()) {
        doTimestamp(true);
      }
      break;
    case "clearTimestamp":
      checkMethodAvailable();
      updateTimestamp("");
      break;
    case "setAuto":
      automaticMode = !!message.value;
      setupAutomaticTimestamp();
      updateAction();
      break;
    case "getState":
      sendResponse({automatic: !!automaticMode, available: checkMethodAvailable()});
      break;
  }
});

browser.storage.local.get(defaultOptions).then((items) => {
  options = Array.isArray(items) ? items[0] : items;
  setupOptions();
});

browser.storage.onChanged.addListener(function(changes) {
  if (!options) {
    return;
  }
  for (let item of Object.keys(changes)) {
    let value = changes[item].newValue;
    if (typeof value === "undefined") {
      value = defaultOptions[item];
    }
    options[item] = value;
  }
  setupOptions();
});
