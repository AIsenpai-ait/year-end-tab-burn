chrome.action.onClicked.addListener(async (tab) => {
  const url = chrome.runtime.getURL("burn.html");
  const existing = await chrome.tabs.query({ url, currentWindow: true });
  if (existing.length > 0) {
    await chrome.tabs.update(existing[0].id, { active: true });
    return;
  }
  await chrome.tabs.create({ url, windowId: tab.windowId });
});

// Quiet tab count badge (Pro only). Runs on tab and window events, never on a timer loop.
const DEFAULT_BADGE_THRESHOLD = 25;
let badgeTimer = null;

async function getBadgeText() {
  const { isPro, settings } = await chrome.storage.local.get(["isPro", "settings"]);
  const threshold = settings?.badgeThreshold ?? DEFAULT_BADGE_THRESHOLD;
  if (isPro !== true || !threshold) return "";

  const win = await chrome.windows.getLastFocused({ populate: true, windowTypes: ["normal"] });
  const count = (win.tabs || []).filter((t) => !t.pinned && /^https?:/.test(t.url || "")).length;
  return count >= threshold ? String(count) : "";
}

// Short debounce so opening or closing many tabs at once causes a single update
function scheduleBadgeUpdate() {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(async () => {
    try {
      const text = await getBadgeText();
      await chrome.action.setBadgeBackgroundColor({ color: "#6f6c66" });
      await chrome.action.setBadgeText({ text });
    } catch {
      // No normal window is open. The next event will update the badge.
    }
  }, 200);
}

chrome.tabs.onCreated.addListener(scheduleBadgeUpdate);
chrome.tabs.onRemoved.addListener(scheduleBadgeUpdate);
chrome.tabs.onAttached.addListener(scheduleBadgeUpdate);
chrome.tabs.onDetached.addListener(scheduleBadgeUpdate);
chrome.tabs.onUpdated.addListener((_id, change) => {
  if (change.url || change.pinned !== undefined) scheduleBadgeUpdate();
});
chrome.windows.onFocusChanged.addListener(scheduleBadgeUpdate);
chrome.runtime.onInstalled.addListener(scheduleBadgeUpdate);
chrome.runtime.onStartup.addListener(scheduleBadgeUpdate);
chrome.storage.onChanged.addListener((changes) => {
  if (changes.isPro || changes.settings) scheduleBadgeUpdate();
});
