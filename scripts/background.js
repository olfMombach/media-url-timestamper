/*
 * Media URL Timestamper (Android port)
 * Original Copyright (C) 2017 Kestrel - MPL 2.0
 *
 * Firefox for Android has no pageAction, contextMenus or history API,
 * so a browserAction (with popup) is used instead.
 */

"use strict";

function safe(fn) {
  try {
    let r = fn();
    if (r && typeof r.catch == "function") r.catch(() => {});
  } catch (e) {}
}

browser.runtime.onMessage.addListener(function(message, sender) {
  switch (message.action) {
    case "historyDeleteUrl":
      // Not available on Android; only works on desktop.
      if (browser.history && browser.history.deleteUrl) {
        safe(() => browser.history.deleteUrl({url: message.url}));
      }
      break;
    case "updateAction":
      if (sender.tab) {
        updateAction(sender.tab.id, message.show, message.automatic);
      }
      break;
  }
});

function updateAction(tabId, show, automatic) {
  let suffix = automatic ? "" : "disabled";
  safe(() => browser.browserAction.setIcon({tabId, path: "icons/icon" + suffix + ".svg"}));
  let title = browser.i18n.getMessage("extensionName") + " (" +
              (automatic ? browser.i18n.getMessage("tooltip_automaticMode")
                         : browser.i18n.getMessage("tooltip_manualMode")) + ")";
  safe(() => browser.browserAction.setTitle({tabId, title}));
  if (show) {
    safe(() => browser.browserAction.enable(tabId));
  } else {
    safe(() => browser.browserAction.disable(tabId));
  }
}
