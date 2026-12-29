// Tab Burn Pro: license, settings, and the local archive.
// Nothing here writes tab data to storage until Pro is active.
const TabBurnPro = (() => {
  "use strict";

  const HAS_STORAGE = typeof chrome !== "undefined" && !!chrome.storage && !!chrome.storage.local;
  const API_BASE = "https://api.polar.sh/v1/customer-portal/license-keys/";
  const ORGANIZATION_ID = "8404dd27-d1b2-45c0-b0d9-7f8e3c9f1d17";
  const KEY_PREFIX = "TBPRO-";
  const DEVICE_LABEL = "Tab Burn Browser";
  const REQUEST_TIMEOUT_MS = 15000;
  const CONFIRM_MS = 4000;
  const ARCHIVE_LIMIT = 1000;
  const ARCHIVE_PAGE = 50;
  const CHIP_LIMIT = 5;
  const MAX_ICON_URL_LENGTH = 2000;

  const LICENSE_KEYS = ["isPro", "licenseKey", "activationId", "activatedAt"];
  const MODES = ["year-end", "everyday"];
  const THEMES = ["heaven", "campfire", "paper-plane"];
  const BADGE_THRESHOLDS = [0, 15, 25, 40];
  const DEFAULT_SETTINGS = { mode: "year-end", theme: "heaven", badgeThreshold: 25 };

  const byId = (id) => document.getElementById(id);
  const els = {
    archiveBtn: byId("archiveBtn"),
    proBtn: byId("proBtn"),
    receiptProBtn: byId("receiptProBtn"),
    archiveDialog: byId("archiveDialog"),
    archiveSearch: byId("archiveSearch"),
    archiveChips: byId("archiveChips"),
    archiveStatus: byId("archiveStatus"),
    archiveList: byId("archiveList"),
    archiveClearBtn: byId("archiveClearBtn"),
    proDialog: byId("proDialog"),
    proLocked: byId("proLocked"),
    proUnlocked: byId("proUnlocked"),
    licenseForm: byId("licenseForm"),
    licenseInput: byId("licenseInput"),
    activateBtn: byId("activateBtn"),
    leftoverArchive: byId("leftoverArchive"),
    leftoverText: byId("leftoverText"),
    leftoverClearBtn: byId("leftoverClearBtn"),
    themeNote: byId("themeNote"),
    previewDialog: byId("previewDialog"),
    previewImage: byId("previewImage"),
    badgeSelect: byId("badgeSelect"),
    badgeHint: byId("badgeHint"),
    deactivateBtn: byId("deactivateBtn"),
    proMessage: byId("proMessage")
  };

  let license = {};
  let settings = { ...DEFAULT_SETTINGS };
  let archive = [];
  let selectedHost = "";
  let shownLimit = ARCHIVE_PAGE;
  let changeListener = () => {};

  const isPro = () => license.isPro === true;
  const isEveryday = () => isPro() && settings.mode === "everyday";
  // Year-End is always Heaven. The saved theme comes back with Everyday Mode.
  const theme = () => (isEveryday() ? settings.theme : "heaven");

  function isHttpUrl(url) {
    try {
      return /^https?:$/.test(new URL(url).protocol);
    } catch {
      return false;
    }
  }

  // ----- State -----

  async function loadState() {
    if (HAS_STORAGE) {
      const stored = await chrome.storage.local.get([...LICENSE_KEYS, "settings"]);
      license = {};
      LICENSE_KEYS.forEach((k) => { license[k] = stored[k]; });
      const saved = { ...DEFAULT_SETTINGS, ...stored.settings };
      settings = {
        mode: MODES.includes(saved.mode) ? saved.mode : DEFAULT_SETTINGS.mode,
        theme: THEMES.includes(saved.theme) ? saved.theme : DEFAULT_SETTINGS.theme,
        badgeThreshold: BADGE_THRESHOLDS.includes(saved.badgeThreshold)
          ? saved.badgeThreshold
          : DEFAULT_SETTINGS.badgeThreshold
      };
    }
    render();
  }

  async function saveSettings(changes) {
    settings = { ...settings, ...changes };
    render();
    try {
      await chrome.storage.local.set({ settings });
    } catch {
      showMessage("Couldn't save that setting. Try again.", true);
    }
  }

  function render() {
    const pro = isPro();
    document.body.dataset.theme = theme();
    document.body.dataset.mode = isEveryday() ? "everyday" : "year-end";

    els.archiveBtn.classList.toggle("hidden", !pro);
    els.receiptProBtn.textContent = pro
      ? "Open your archive"
      : "Tab Burn Pro: archive, Everyday Mode, themes · $7 one-time";

    els.proLocked.hidden = pro;
    els.proUnlocked.hidden = !pro;
    document.querySelectorAll("[data-setting]").forEach((btn) => {
      const { setting, value } = btn.dataset;
      const current = setting === "theme" ? theme() : settings[setting];
      btn.setAttribute("aria-pressed", String(current === value));    });
    els.themeNote.hidden = isEveryday();
    els.badgeSelect.value = String(settings.badgeThreshold);

    if (!pro) els.archiveDialog.close();
    changeListener();
  }

  function showMessage(text, isError = false) {
    els.proMessage.textContent = text;
    els.proMessage.classList.toggle("is-error", isError);
  }

  // Two-step button: the first click arms it, the second one runs the action
  function armedButton(btn, confirmText, action) {
    let timer = null;
    let restingText = "";
    const disarm = () => {
      if (timer === null) return;
      clearTimeout(timer);
      timer = null;
      btn.textContent = restingText;
    };
    btn.addEventListener("click", () => {
      if (timer !== null) {
        disarm();
        action();
        return;
      }
      restingText = btn.textContent;
      btn.textContent = confirmText;
      timer = setTimeout(disarm, CONFIRM_MS);
    });
    btn.closest("dialog").addEventListener("close", disarm);
  }

  // ----- License -----

  function callPolar(action, body) {
    return fetch(API_BASE + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      body: JSON.stringify({ ...body, organization_id: ORGANIZATION_ID }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
  }

  async function activationError(res) {
    if (res.status === 404 || res.status === 422) {
      return "That key wasn't found. Check it and try again.";
    }
    if (res.status === 403) {
      const { detail } = await res.json().catch(() => ({}));
      return /limit/i.test(String(detail))
        ? "This key is already active on its maximum number of browsers. Deactivate it on one of them first."
        : "This key is no longer active.";
    }
    if (res.status === 429) return "Too many tries. Wait a minute and try again.";
    return "The license service isn't responding properly. Try again soon.";
  }

  async function activate() {
    const key = els.licenseInput.value.trim();
    if (!key.startsWith(KEY_PREFIX)) {
      showMessage(`Enter the key that starts with ${KEY_PREFIX}`, true);
      return;
    }

    els.activateBtn.disabled = true;
    showMessage("Activating...");
    try {
      const res = await callPolar("activate", { key, label: DEVICE_LABEL });
      if (!res.ok) {
        showMessage(await activationError(res), true);
        return;
      }
      const { id } = await res.json();
      if (typeof id !== "string" || !id) {
        showMessage("The license service isn't responding properly. Try again soon.", true);
        return;
      }
      const next = { isPro: true, licenseKey: key, activationId: id, activatedAt: Date.now() };
      try {
        await chrome.storage.local.set(next);
      } catch {
        // Give the slot back, since this browser can't remember the activation
        await callPolar("deactivate", { key, activation_id: id }).catch(() => {});
        showMessage("Couldn't save the license in this browser. Try again.", true);
        return;
      }
      license = next;
      els.licenseInput.value = "";
      showMessage("Pro is on. Thank you!");
      render();
    } catch {
      showMessage("Couldn't connect. Check your connection and try again.", true);
    } finally {
      els.activateBtn.disabled = false;
    }
  }

  async function deactivate() {
    els.deactivateBtn.disabled = true;
    showMessage("Deactivating...");
    try {
      const res = await callPolar("deactivate", {
        key: license.licenseKey,
        activation_id: license.activationId
      });
      // 404 means this activation is already gone, so the slot is free either way
      if (!res.ok && res.status !== 404) {
        showMessage("Couldn't deactivate right now. Try again soon.", true);
        return;
      }
      await chrome.storage.local.remove(LICENSE_KEYS);
      license = {};
      showMessage("Deactivated on this browser.");
      render();
      await refreshArchive();
    } catch {
      showMessage("Couldn't connect. Pro stays on until you're back online.", true);
    } finally {
      els.deactivateBtn.disabled = false;
    }
  }

  // ----- Archive -----

  async function readArchive() {
    if (!HAS_STORAGE) return [];
    const stored = await chrome.storage.local.get("archive");
    if (!Array.isArray(stored.archive)) return [];
    return stored.archive.filter((e) => e && isHttpUrl(e.url));
  }

  // The lock keeps rapid closes, and other open Tab Burn pages, from overwriting each other
  function updateArchive(change) {
    return navigator.locks.request("tab-burn-archive", async () => {
      const next = change(await readArchive());
      if (next) await chrome.storage.local.set({ archive: next });
    });
  }

  function withoutEntry(list, entry) {
    const idx = list.findIndex((e) => e.closedAt === entry.closedAt && e.url === entry.url);
    return idx === -1 ? null : list.toSpliced(idx, 1);
  }

  // Newest first. Resolves to the saved entry, or null if nothing was saved.
  async function archiveTab(tab) {
    if (!HAS_STORAGE || !isPro() || !isHttpUrl(tab.url)) return null;
    const entry = { title: tab.title || "", url: tab.url, closedAt: Date.now() };
    const icon = tab.favIconUrl;
    if (icon && icon.length <= MAX_ICON_URL_LENGTH && isHttpUrl(icon)) entry.favIconUrl = icon;
    try {
      await updateArchive((list) => [entry, ...list].slice(0, ARCHIVE_LIMIT));
      return entry;
    } catch {
      return null;
    }
  }

  async function unarchive(entry) {
    if (!entry) return;
    await updateArchive((list) => withoutEntry(list, entry)).catch(() => {});
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  // For display only. Search and reopen use the full URL.
  const shortUrl = (url) => url.split("?")[0].replace(/^https?:\/\/(www\.)?/, "");

  function buildIcon(entry) {
    const letter = document.createElement("span");
    letter.className = "paper-favicon-fallback";
    letter.textContent = (hostOf(entry.url)[0] || "T").toUpperCase();
    if (!entry.favIconUrl || !isHttpUrl(entry.favIconUrl)) return letter;

    const img = document.createElement("img");
    img.className = "paper-favicon";
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.replaceWith(letter));
    img.src = entry.favIconUrl;
    return img;
  }

  function buildArchiveItem(entry, timeLabel) {
    const li = document.createElement("li");

    const open = document.createElement("button");
    open.type = "button";
    open.className = "archive-open";
    open.title = "Reopen in a new tab";
    const title = document.createElement("span");
    title.className = "receipt-item-title";
    title.textContent = entry.title || shortUrl(entry.url);
    const sub = document.createElement("span");
    sub.className = "receipt-item-url";
    sub.textContent = `${timeLabel} · ${shortUrl(entry.url)}`;
    const text = document.createElement("span");
    text.className = "archive-text";
    text.append(title, sub);
    open.append(buildIcon(entry), text);
    open.addEventListener("click", () => {
      if (!isHttpUrl(entry.url)) return;
      chrome.tabs.create({ url: entry.url }).catch(() => {
        els.archiveStatus.textContent = "Couldn't reopen that tab.";
      });
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "archive-remove";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${entry.title || entry.url} from archive`);
    remove.addEventListener("click", async () => {
      const buttons = () => [...els.archiveList.querySelectorAll(".archive-remove")];
      const idx = buttons().indexOf(remove);
      await unarchive(entry);
      await refreshArchive();
      const rest = buttons();
      (rest[Math.min(idx, rest.length - 1)] || els.archiveSearch).focus({ preventScroll: true });
    });

    li.append(open, remove);
    return li;
  }

  function groupByDay(entries) {
    const today = new Date().setHours(0, 0, 0, 0);
    const yesterday = new Date(today).setDate(new Date(today).getDate() - 1);
    const groups = { Today: [], Yesterday: [], Earlier: [] };
    entries.forEach((e) => {
      const name = e.closedAt >= today ? "Today" : e.closedAt >= yesterday ? "Yesterday" : "Earlier";
      groups[name].push(e);
    });
    return Object.entries(groups).filter(([, items]) => items.length > 0);
  }

  function timeLabel(entry, group) {
    const options = group === "Earlier"
      ? { month: "short", day: "numeric", year: "numeric" }
      : { hour: "numeric", minute: "2-digit" };
    return new Date(entry.closedAt).toLocaleString("en-US", options);
  }

  function renderArchiveList() {
    const words = els.archiveSearch.value.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = archive.filter((e) => {
      if (selectedHost && hostOf(e.url) !== selectedHost) return false;
      const text = `${e.title || ""} ${e.url}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });

    const shown = matches.slice(0, shownLimit);
    const { scrollTop } = els.archiveList;
    els.archiveList.replaceChildren(...groupByDay(shown).map(([name, items]) => {
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = name;
      const ul = document.createElement("ul");
      ul.append(...items.map((e) => buildArchiveItem(e, timeLabel(e, name))));
      section.append(heading, ul);
      return section;
    }));
    if (matches.length > shown.length) els.archiveList.append(buildMoreButton());
    els.archiveList.scrollTop = scrollTop;

    if (archive.length === 0) {
      els.archiveStatus.textContent = "Nothing here yet. Tabs you close from now on will show up here.";
    } else if (matches.length === 0) {
      els.archiveStatus.textContent = "No matches.";
    } else if (matches.length > shown.length) {
      els.archiveStatus.textContent = `Latest ${shown.length} of ${matches.length} tabs`;
    } else {
      els.archiveStatus.textContent = `${matches.length} tab${matches.length === 1 ? "" : "s"}`;
    }
  }

  function buildMoreButton() {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "receipt-sub-btn archive-more";
    more.textContent = "Show more";
    more.addEventListener("click", () => {
      const firstNew = shownLimit;
      shownLimit += ARCHIVE_PAGE;
      renderArchiveList();
      els.archiveList.querySelectorAll(".archive-open")[firstNew]?.focus({ preventScroll: true });
    });
    return more;
  }

  // A new search or site starts over from the newest matches
  function restartArchiveList() {
    shownLimit = ARCHIVE_PAGE;
    renderArchiveList();
    els.archiveList.scrollTop = 0;
  }

  // One-tap filters for the sites that show up most in the archive
  function renderChips() {
    const counts = new Map();
    archive.forEach((e) => {
      const host = hostOf(e.url);
      if (host) counts.set(host, (counts.get(host) || 0) + 1);
    });
    const hosts = [...counts].sort((a, b) => b[1] - a[1]).slice(0, CHIP_LIMIT).map(([host]) => host);
    if (!hosts.includes(selectedHost)) selectedHost = "";

    const chips = ["", ...hosts].map((host) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = host || "All";
      chip.setAttribute("aria-pressed", String(host === selectedHost));
      chip.addEventListener("click", () => {
        selectedHost = host;
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        restartArchiveList();
      });
      return chip;
    });
    els.archiveChips.replaceChildren(...chips);
    els.archiveChips.hidden = hosts.length < 2;
  }

  async function refreshArchive() {
    archive = await readArchive().catch(() => []);
    const empty = archive.length === 0;
    els.archiveDialog.classList.toggle("is-empty", empty);
    els.archiveSearch.hidden = empty;
    els.archiveClearBtn.hidden = empty;
    renderChips();
    renderArchiveList();

    // After deactivating, the free panel still offers a way to delete what was saved
    els.leftoverArchive.hidden = empty;
    els.leftoverText.textContent = `${archive.length} saved tab${archive.length === 1 ? "" : "s"} from Pro still on this browser.`;
  }

  async function clearArchive() {
    try {
      await navigator.locks.request("tab-burn-archive", () => chrome.storage.local.remove("archive"));
      await refreshArchive();
    } catch {
      els.archiveStatus.textContent = "Couldn't clear the archive. Try again.";
      showMessage("Couldn't clear the archive. Try again.", true);
    }
  }

  // ----- Panels -----

  async function openArchive() {
    els.archiveSearch.value = "";
    selectedHost = "";
    shownLimit = ARCHIVE_PAGE;
    await refreshArchive();
    if (!els.archiveDialog.open) els.archiveDialog.showModal();
    // Hold the full list's height while open, so filtering doesn't move the search box
    els.archiveDialog.style.removeProperty("--open-height");
    const { offsetHeight } = els.archiveDialog.querySelector(".panel-body");
    els.archiveDialog.style.setProperty("--open-height", `${offsetHeight}px`);
    els.archiveList.scrollTop = 0;
  }

  async function openPro() {
    showMessage("");
    await refreshArchive();
    if (!els.proDialog.open) els.proDialog.showModal();
  }

  els.archiveBtn.addEventListener("click", openArchive);
  els.proBtn.addEventListener("click", openPro);
  els.receiptProBtn.addEventListener("click", () => (isPro() ? openArchive() : openPro()));
  els.archiveSearch.addEventListener("input", restartArchiveList);
  els.licenseForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!els.activateBtn.disabled) activate();
  });
  document.querySelectorAll("[data-setting]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const { setting, value } = btn.dataset;
      if (setting === "theme" && !isEveryday()) {
        // Heaven is already on in Year-End, so a click there must not replace the saved Everyday theme
        if (value !== "heaven") saveSettings({ mode: "everyday", theme: value });
        return;
      }
      saveSettings({ [setting]: value });
    });
  });
  document.querySelectorAll(".theme-previews button").forEach((btn) => {
    btn.addEventListener("click", () => {
      els.previewImage.src = btn.querySelector("img").src;
      els.previewDialog.showModal();
    });
  });
  els.previewDialog.addEventListener("click", () => els.previewDialog.close());
  els.badgeSelect.addEventListener("change", () => {
    saveSettings({ badgeThreshold: Number(els.badgeSelect.value) });
  });
  // The browser handles opening, outside clicks, and Esc. This only sets the position.
  els.badgeHint.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const head = els.proDialog.querySelector(".setting-head").getBoundingClientRect();
    els.badgeHint.style.left = `${head.left}px`;
    els.badgeHint.style.bottom = `${window.innerHeight - head.top + 6}px`;
  });
  const hideBadgeHint = () => els.badgeHint.hidePopover();
  els.proDialog.addEventListener("scroll", hideBadgeHint, true);
  window.addEventListener("resize", hideBadgeHint);
  armedButton(els.archiveClearBtn, "Confirm: delete all saved tabs?", clearArchive);
  armedButton(els.leftoverClearBtn, "Confirm: delete all saved tabs?", clearArchive);
  armedButton(els.deactivateBtn, "Confirm: deactivate?", deactivate);

  [els.archiveDialog, els.proDialog].forEach((dialog) => {
    dialog.querySelector(".panel-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
    // Focus returns to the button that opened the panel. Drop it so Space goes back to judging tabs.
    dialog.addEventListener("close", () => {
      if (!isPanelOpen() && document.activeElement) document.activeElement.blur();
    });
  });

  function isPanelOpen() {
    return els.archiveDialog.open || els.proDialog.open;
  }

  if (HAS_STORAGE) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.archive && isPanelOpen()) refreshArchive();
      if (changes.settings || LICENSE_KEYS.some((k) => changes[k])) loadState().catch(() => {});
    });
  }

  return {
    ready: loadState().catch(() => render()),
    isEveryday,
    theme,
    isPanelOpen,
    archiveTab,
    unarchive,
    onChange(listener) { changeListener = listener; }
  };
})();
