/*
 * Media URL Timestamper (Android port)
 * Original Copyright (C) 2017 Kestrel - MPL 2.0
 */

"use strict";

function saveOption(e) {
  let value;
  switch (e.target.type) {
    case "number":
      if (e.target.validity.valid) {
        value = parseFloat(e.target.value);
      }
      break;
    case "checkbox":
      value = e.target.checked;
      break;
    default:
      value = e.target.value;
  }
  if (value != null) {
    let name = e.target.name;
    if (value === defaultOptions[name]) {
      browser.storage.local.remove(name);
    } else {
      browser.storage.local.set({[name]: value});
    }
  }
}

function restoreOptions() {
  browser.storage.local.get(defaultOptions).then((results) => {
    for (let key of Object.keys(results)) {
      let value = results[key];
      for (let el of document.getElementsByName(key)) {
        switch (el.type) {
          case "checkbox":
            el.checked = value;
            break;
          case "number":
            el.value = value.toString();
            break;
          default:
            el.value = value;
        }
      }
    }
  });
}

function restoreDefaults() {
  browser.storage.local.clear().then(restoreOptions);
}

for (let el of document.querySelectorAll("[data-i18n]")) {
  el.textContent = browser.i18n.getMessage(el.dataset.i18n);
}

for (let input of document.querySelectorAll("input")) {
  input.addEventListener("input", saveOption);
}

document.getElementById("btndefault").addEventListener("click", restoreDefaults);
restoreOptions();
