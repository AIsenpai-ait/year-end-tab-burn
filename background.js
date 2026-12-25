chrome.action.onClicked.addListener(async (tab) => {
  const url = chrome.runtime.getURL("burn.html");
  const existing = await chrome.tabs.query({ url, currentWindow: true });
  if (existing.length > 0) {
    await chrome.tabs.update(existing[0].id, { active: true });
    return;
  }
  await chrome.tabs.create({ url, windowId: tab.windowId });
});
