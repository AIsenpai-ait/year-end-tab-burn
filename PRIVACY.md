# Privacy Policy for Year-End Tab Burn

**Effective Date:** December 28, 2026

Year-End Tab Burn runs inside your browser. There is no developer server and no analytics.

## What data the extension accesses
- **Open tab metadata (`tabs` permission):** Reads the title, URL, favicon, and last-accessed timestamp of non-pinned HTTP/HTTPS tabs in your current window so you can review, keep, or close them. With Pro, it also counts those tabs to show a number on the icon.

## Free version
- **Nothing is sent to us or anyone else:** Tab titles, URLs, and your receipt are never sent to the developer or any third-party service.
- **Nothing about your tabs is saved:** Once you close the Year-End Tab Burn tab, the receipt is cleared from memory unless you copy it or save the `.txt` file yourself.
- **No background page loads:** Tabs are never reloaded automatically. An embedded preview is loaded directly by your browser only if you click "Preview inside sheet".

## Pro (optional, one-time purchase)
- **License check:** When you activate Pro, your license key and a generic label ("Tab Burn Browser") are sent to `api.polar.sh`. When you deactivate, your key and the activation ID are sent there. The product's public organization ID goes along with both. No tab data is included. As with any web request, Polar can see your IP address.
- **Burn Archive:** While Pro is active, the title, URL, favicon address, and closing time of tabs you close with the extension are saved in this browser's local extension storage (`chrome.storage.local`). It keeps the latest 1,000 and drops older ones.
- **Favicons:** Opening the archive shows each site's favicon. Your browser may load those images from the address the site itself gave, just as it does for open tabs. No referrer is sent, and nothing goes to the developer.
- **License and settings:** Your key, activation ID, activation time, and choices for mode, theme, and tab count are saved in the same local storage.
- **None of this is sent to the developer.** You can delete single archive entries or clear the whole archive at any time. Deactivating removes the license from this browser but leaves the archive until you clear it. Removing the extension deletes everything.

Purchases happen on Polar's own checkout page and follow [Polar's privacy policy](https://polar.sh/legal/privacy).

## Optional external links
The extension includes optional links to the Pro checkout page on Polar and to the creator's profiles on X and GitHub. Opening those links follows each site's own privacy policy.

## Contact
Reach out via GitHub Issues on this repository or on X (`@jpgateway_dev`).
