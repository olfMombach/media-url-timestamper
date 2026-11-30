# Media URL Timestamper - Android port

Based on https://github.com/nkestrel/mediaurltimestamper (MPL 2.0).

## Changes
- `pageAction` -> `browserAction` with popup (update / clear / auto toggle / settings)
- Removed `contextMenus` and `history` permissions (not available on Android). History cleanup is skipped there.
- New add-on ID (`mediaurltimestamper-android@example.com`) - change it to your own.
- `browser_specific_settings.gecko_android` added; `applications` removed.
- Own mobile-friendly options page (no `chrome://` stylesheet).
- YouTube mobile (m.youtube.com): robust video/ad/live detection, SPA navigation handled via URL polling.
- Safer message handling (null data, unknown sites).

## Install
1. Zip the folder contents (manifest.json at the zip root).
2. https://addons.mozilla.org/developers/ -> Submit a new add-on -> "On your own" (unlisted) -> upload; download the signed .xpi.
3. Firefox Android: Settings -> About Firefox -> tap the logo 5x -> back to Settings -> "Install extension from file".
   (Alternatively use Firefox Nightly with a custom add-on collection.)
4. Use: menu -> Extensions -> Media URL Timestamper.
(Will possibly be published on AMO / Mozilla Extension Market Place later for free as derivative work under MPLv2)

If your Firefox is older than the min versions in manifest.json, lower `strict_min_version` (and remove `data_collection_permissions`).
