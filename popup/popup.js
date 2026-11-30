"use strict";

const $ = (id) => document.getElementById(id);
const msg = (key) => browser.i18n.getMessage(key);

for (let el of document.querySelectorAll("[data-i18n]")) {
  el.textContent = msg(el.dataset.i18n);
}

async function sendToTab(message) {
  let tabs = await browser.tabs.query({active: true, currentWindow: true});
  if (!tabs[0]) throw new Error("no tab");
  return browser.tabs.sendMessage(tabs[0].id, message);
}

function setEnabled(enabled) {
  for (let id of ["update", "clear", "auto"]) {
    $(id).disabled = !enabled;
  }
}

async function refresh() {
  try {
    let state = await sendToTab({action: "getState"});
    $("auto").checked = !!state.automatic;
    setEnabled(state.available);
    $("status").textContent = state.available ? "" : msg("popup_noMethod");
  } catch (e) {
    setEnabled(false);
    $("status").textContent = msg("popup_unsupported");
  }
}

async function run(message) {
  try {
    await sendToTab(message);
    $("status").textContent = msg("popup_done");
  } catch (e) {
    $("status").textContent = msg("popup_unsupported");
  }
}

$("update").addEventListener("click", () => run({action: "doTimestamp"}));
$("clear").addEventListener("click", () => run({action: "clearTimestamp"}));
$("auto").addEventListener("change", async (e) => {
  await run({action: "setAuto", value: e.target.checked});
  refresh();
});
$("settings").addEventListener("click", () => {
  browser.runtime.openOptionsPage();
  window.close();
});

refresh();
