/*
 * Media URL Timestamper (Android port)
 * Original Copyright (C) 2017 Kestrel - MPL 2.0
 */

"use strict";

function findMainVideo(currentSite) {
  let video;
  if (typeof currentSite.getVideo == "function") {
    video = currentSite.getVideo();
  }
  if (video) {
    return video;
  }
  // Assume longest video is main content
  for (let v of document.getElementsByTagName("video")) {
    if (!isNaN(v.duration) && (!video || v.duration > video.duration)) {
      video = v;
    }
  }
  return video;
}

function getMediaTime(force, currentSite) {
  let result = {};
  let livePlaying = false;

  if (currentSite) {
    let adPlaying = typeof currentSite.adPlaying == "function" ? !!currentSite.adPlaying() : false;
    livePlaying = typeof currentSite.livePlaying == "function" ? !!currentSite.livePlaying() : false;

    // Prevent ads/live from replacing existing timestamp
    if (!adPlaying && !livePlaying) {
      if (typeof currentSite.getTimeAndDuration == "function") {
        result = currentSite.getTimeAndDuration();
      } else {
        let mainVideo = findMainVideo(currentSite);
        if (mainVideo) {
          result.timeSec = mainVideo.currentTime;
          result.durationSec = mainVideo.duration;
        }
      }
    }
  }

  window.parent.postMessage({type: "returnMediaTime",
                             time: result.timeSec,
                             duration: result.durationSec,
                             livePlaying,
                             force: force}, '*');
}

function convertTimeStringToSec(timeString) {
  // Convert time format "00:00:00" to seconds
  let parts = timeString.split(':');
  let result = 0;
  for (let i = 0, len = parts.length; i < 3 && i < len; i++) {
    result = result + parseInt(parts[len - 1 - i], 10) * Math.pow(60, i);
  }
  return result;
}

function getTimeString(baseElement, className) {
  let el = baseElement.getElementsByClassName(className)[0];
  if (el) {
    for (let node of el.childNodes) {
      // Make sure text starts with number
      if (!isNaN(parseInt(node.textContent, 10))) {
        return node.textContent;
      }
    }
  }
  return "0";
}

// Register frame
window.parent.postMessage({type: "mediaFrame"}, '*');

window.addEventListener("message", function(event) {
  if (event.data && event.data.type == "getMediaTime") {
    let currentSite = websites.find((w) => w.id == event.data.websiteId);
    getMediaTime(event.data.force, currentSite);
  }
}, false);
