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

## Privacy & permissions
- **Only `tabs` permission:** No `host_permissions`, no `storage`, no third-party libraries.
- **Runs completely locally:** Tab titles and URLs stay in your browser and are never sent anywhere.
- **No background reloading:** Tabs are never loaded automatically. If you want to check a page before deciding, click **Preview inside sheet** (for sites that block embedded previews, use **Switch to this tab**).

## Good to know
- Undoing a closed tab reopens its URL, so unsaved form inputs or scroll positions will not be restored.
- Full privacy details are in [PRIVACY.md](./PRIVACY.md).

## Install locally (while store review is pending)
1. Download or clone this repo.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Turn on **Developer mode** in the top right.
4. Click **Load unpacked** and select this folder.

## Built by
Yuta ([@jpgateway_dev](https://x.com/jpgateway_dev)) · Also built [Burn Note](https://github.com/AIsenpai-ait/burn-note) for Claude.
