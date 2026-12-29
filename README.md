# Year-End Tab Burn

https://github.com/user-attachments/assets/c9b63b82-b867-4a7d-9f5d-01bb737a7379

A small Chrome and Edge extension for clearing out your 2026 tabs before the new year. Line up the tabs sitting in your window, thank the ones you are done with, and carry the rest into 2027.

## Install

- [Chrome Web Store](https://chromewebstore.google.com/detail/mibflddcgchekoicbemgmjkghhinnfpk)
- [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/yearend-tab-burn/gcbpgihknjcnicckhmoncnhgaeoncaea)

## How it works
1. Click the **Year-End Tab Burn** icon in your toolbar.
2. Your open tabs in the current window line up along the 2026 road (pinned tabs and browser system pages are skipped automatically).
3. Go through them one by one:
  - **`↑` / `Space` / `Enter` (Thank you):** Closes the tab and sends it up into the sky.
  - **`→` (Bring to 2027):** Keeps the tab open and sends it running through the 2027 door.
  - **`←` / `Z` (Undo):** Brings back the tab you just closed or kept.
4. At the end, you get **Heaven's Receipt**, a list of every tab you closed (copy as Markdown or save as `.txt`). Close the tab and get back to your day.

Everything above is free.

## Pro ($7 one-time)
No subscription. Click **Pro** in the top corner to buy it or enter a key.

- **Burn Archive:** Your last 1,000 closed tabs, grouped by day with favicons. Search by title or URL, or tap a site to narrow the list, then click a tab to reopen it. Saved on this browser only.
- **Everyday Mode:** The same ritual without the 2026/2027 wording, plus a quiet tab count on the icon once you pass 15, 25, or 40 tabs. You can turn the count off.
- **Themes:** Campfire and Paper Plane, next to the original Heaven. They are for Everyday Mode; Year-End always uses Heaven.

Moving to another computer? Use **Deactivate on this browser** to free up your key.

## Privacy & permissions
- **Two permissions:** `tabs` to list and close tabs, `storage` for the Pro license, settings, and archive. No `host_permissions`, no third-party libraries.
- **Your tab list stays with you:** Tab titles and URLs are never sent to us or any tracking service. The free version doesn't save them either.
- **License requests only:** Activating or deactivating Pro contacts `api.polar.sh` with your key.
- **Favicons:** Your browser may load site icons from the sites themselves when it shows your tabs or archive.
- **No background reloading:** Tabs are never loaded automatically. If you want to check a page before deciding, click **Preview inside sheet** (for sites that block embedded previews, use **Switch to this tab**).

## Good to know
- Undoing a closed tab reopens its URL, so unsaved form inputs or scroll positions will not be restored.
- Full privacy details are in [PRIVACY.md](./PRIVACY.md).

## Run locally
1. Download or clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** in the top right.
4. Click **Load unpacked** and select this folder.

## Built by
Burn Studio ([@jpgateway_dev](https://x.com/jpgateway_dev)) · Also built [Burn Note](https://github.com/AIsenpai-ait/burn-note) for Claude.
