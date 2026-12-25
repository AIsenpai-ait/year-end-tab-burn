(() => {
  "use strict";

  const HAS_CHROME_TABS = typeof chrome !== "undefined" && !!chrome.tabs;
  const KOFI_URL = "https://ko-fi.com/";
  const NORMAL_BEAT_MS = 230;
  const BOW_BEAT_MS = 450;
  const DOUBLE_TAP_GUARD_MS = 110;
  const STALE_DAYS = 7;

  const FRAME_BLOCKED_HOSTS = [
    "youtube.com", "youtu.be", "x.com", "twitter.com", "github.com",
    "google.com", "mail.google.com", "docs.google.com", "drive.google.com",
    "claude.ai", "chatgpt.com", "openai.com", "reddit.com", "notion.so",
    "figma.com", "slack.com", "discord.com", "linkedin.com", "amazon.com",
    "amazon.co.jp", "netflix.com", "instagram.com", "facebook.com",
    "apple.com", "stripe.com", "medium.com", "substack.com", "qiita.com",
    "zenn.dev", "note.com"
  ];

  const DEMO_TABS = [
    {
      id: -1,
      title: "10-Minute Morning Abs Workout (No Equipment)",
      url: "https://example.com/morning-abs-workout",
      daysOld: 42,
      demoLines: [
        "Opened on a Sunday night full of optimism.",
        "Step 1: Roll out the mat. Step 2: Actually get on the floor.",
        "You still have 2027. Let this tab rest in peace."
      ]
    },
    {
      id: -2,
      title: "How to Keep a Sourdough Starter Alive Forever",
      url: "https://example.com/sourdough-starter-guide",
      daysOld: 29,
      demoLines: [
        "Feed equal parts flour and water every 12 hours at 24°C.",
        "Note to self: buy a kitchen scale before trying this again."
      ]
    },
    {
      id: -3,
      title: "Why am I still tired after 8 hours of sleep?",
      url: "https://example.com/sleep-cycles-explained",
      daysOld: 19,
      demoLines: [
        "Opened at 2:14 AM while looking at a bright screen.",
        "Sleep latency, caffeine half-life, and circadian drift explained."
      ]
    },
    {
      id: -4,
      title: "Cheap flights to Kyoto in autumn",
      url: "https://example.com/kyoto-autumn-flights",
      daysOld: 61,
      demoLines: [
        "Autumn ended three weeks ago, yet the price alert tab remains.",
        "Maybe next November."
      ]
    },
    {
      id: -5,
      title: "The Art of Finishing Small Projects Instead of Starting 12 New Ones",
      url: "https://example.com/finish-small-projects",
      daysOld: 14,
      demoLines: [
        "Ironically bookmarked and left unread for two weeks.",
        "Key takeaway: ship version 0.1 before polishing the logo."
      ]
    },
    {
      id: -6,
      title: "GitHub - AIsenpai-ait/burn-note: Disposable sticky notes for Claude",
      url: "https://github.com/AIsenpai-ait/burn-note",
      daysOld: 2,
      demoLines: [
        "Zero dependencies. 5 plain files. Built to close cleanly."
      ]
    },
    {
      id: -7,
      title: "Best Mechanical Keyboard Switches 2026 Comparison",
      url: "https://example.com/tactile-vs-linear-switches",
      daysOld: 35,
      demoLines: [
        "45g actuation force vs 55g bottom-out. Sound test timestamps below.",
        "Your current keyboard works fine."
      ]
    },
    {
      id: -8,
      title: "Quick 5-Ingredient Weeknight Pasta",
      url: "https://example.com/5-ingredient-pasta",
      daysOld: 11,
      demoLines: [
        "Garlic, olive oil, chili flakes, pasta water, parmesan.",
        "Keep this one for 2027?"
      ]
    },
    {
      id: -9,
      title: "Tax Deductions Checklist for Solo Builders",
      url: "https://example.com/solo-builder-tax-checklist",
      daysOld: 4,
      demoLines: [
        "Software subscriptions, domains, home office expenses, and receipts.",
        "Definitely worth bringing across the finish line."
      ]
    },
    {
      id: -10,
      title: "Is Rust worth learning for weekend web tools?",
      url: "https://example.com/rust-weekend-tools",
      daysOld: 23,
      demoLines: [
        "320 comments debating borrow checkers vs shipping fast in plain JS."
      ]
    },
    {
      id: -11,
      title: "Minimalist Folding Method - T-Shirts & Hoodies",
      url: "https://example.com/minimalist-folding-guide",
      daysOld: 48,
      demoLines: [
        "Keep what still serves you. Thank the rest and let it go lightly."
      ]
    },
    {
      id: -12,
      title: "2027 Personal Reading List (Draft)",
      url: "https://example.com/2027-reading-list",
      daysOld: 1,
      demoLines: [
        "12 books, zero pressure. Ready for January 1."
      ]
    }
  ];

  const RARE_TYPES = [
    { key: "bow", text: "thank you..." },
    { key: "blush", text: "aww, stop it..." },
    { key: "cry", text: "i was useful, right?" }
  ];

  const els = {
    doorFlash: document.getElementById("doorFlash"),
    progressPill: document.getElementById("progressPill"),
    staleBatchBtn: document.getElementById("staleBatchBtn"),
    undoBtn: document.getElementById("undoBtn"),
    demoBtn: document.getElementById("demoBtn"),
    stageView: document.getElementById("stageView"),
    queueLayer: document.getElementById("queueLayer"),
    flightLayer: document.getElementById("flightLayer"),
    activeSlot: document.getElementById("activeSlot"),
    controls: document.getElementById("controls"),
    burnBtn: document.getElementById("burnBtn"),
    keepBtn: document.getElementById("keepBtn"),
    receiptView: document.getElementById("receiptView"),
    receiptSummary: document.getElementById("receiptSummary"),
    statBurned: document.getElementById("statBurned"),
    statKept: document.getElementById("statKept"),
    receiptListWrap: document.getElementById("receiptListWrap"),
    receiptList: document.getElementById("receiptList"),
    copyMdBtn: document.getElementById("copyMdBtn"),
    saveTxtBtn: document.getElementById("saveTxtBtn"),
    closeBtn: document.getElementById("closeBtn"),
    kofiLink: document.getElementById("kofiLink")
  };

  let uidCounter = 1;

  const state = {
    isDemo: false,
    selfTabId: null,
    queue: [],
    totalCount: 0,
    burned: [],
    kept: [],
    history: [],
    beatTimer: null,
    awaitingNext: false,
    lastJudgeAt: 0,
    rareIndex: 0,
    queueDomMap: new Map(),
    batchArmed: false,
    batchConfirmTimer: null,
    pendingClosures: new Set()
  };

  function ensureUid(tab) {
    if (!tab._uid) {
      tab._uid = "t_" + String(uidCounter++);
    }
    return tab;
  }

  function parseHost(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function isSafeHttpUrl(url) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }

  function isSafePreviewUrl(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") return false;
      const h = parsed.hostname.toLowerCase();
      if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
      if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
      if (h.includes(":")) return false;
      return true;
    } catch {
      return false;
    }
  }

  function isFrameBlocked(url) {
    const host = parseHost(url).toLowerCase();
    return FRAME_BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith("." + blocked));
  }

  function getTabAgeDays(tab) {
    if (typeof tab.daysOld === "number") return tab.daysOld;
    if (typeof tab.lastAccessed === "number" && tab.lastAccessed > 0) {
      return Math.floor((Date.now() - tab.lastAccessed) / 86400000);
    }
    return 0;
  }

  function formatAgeLabel(days) {
    if (days >= 30) return `${Math.floor(days / 30)}mo ago`;
    if (days >= 1) return `${days}d ago`;
    return "Today";
  }

  function isEligibleTab(tab, selfId) {
    if (!tab || tab.id === selfId || tab.pinned) return false;
    const url = tab.url || "";
    return isSafeHttpUrl(url);
  }

  function pickRareReaction() {
    if (state.isDemo) {
      const burnedSoFar = state.burned.length;
      if (burnedSoFar === 1) return RARE_TYPES[0];
      if (burnedSoFar === 4) return RARE_TYPES[1];
      if (burnedSoFar === 7) return RARE_TYPES[2];
      return null;
    }
    if (Math.random() < 0.24) {
      const rare = RARE_TYPES[state.rareIndex % RARE_TYPES.length];
      state.rareIndex += 1;
      return rare;
    }
    return null;
  }

  function triggerDoorFlash() {
    els.doorFlash.classList.remove("is-flashing");
    void els.doorFlash.offsetWidth;
    els.doorFlash.classList.add("is-flashing");
  }

  function disarmBatchConfirm() {
    state.batchArmed = false;
    if (state.batchConfirmTimer !== null) {
      clearTimeout(state.batchConfirmTimer);
      state.batchConfirmTimer = null;
    }
  }

  // Safely fetch latest URL/title right before closing, and confirm actual removal
  function closeRealTabSafely(tabRecord) {
    if (state.isDemo || !HAS_CHROME_TABS || typeof tabRecord.id !== "number") {
      return Promise.resolve(true);
    }

    const p = (async () => {
      try {
        const latest = await chrome.tabs.get(tabRecord.id);
        if (latest) {
          if (latest.title) tabRecord.title = latest.title;
          if (latest.url && isSafeHttpUrl(latest.url)) tabRecord.url = latest.url;
        }
      } catch {
        // Tab was already closed manually before judgment
        tabRecord._removed = false;
        return false;
      }

      try {
        await chrome.tabs.remove(tabRecord.id);
      } catch {
        tabRecord._removed = false;
        return false;
      }

      // Brief check in case a beforeunload ("Leave site?") dialog kept the tab alive
      await new Promise((r) => setTimeout(r, 120));
      try {
        await chrome.tabs.get(tabRecord.id);
        // Still exists -> user cancelled closing
        tabRecord._removed = false;
        return false;
      } catch {
        tabRecord._removed = true;
        return true;
      }
    })();

    state.pendingClosures.add(p);
    p.finally(() => state.pendingClosures.delete(p));
    return p;
  }

  async function loadRealTabs() {
    state.isDemo = false;
    els.demoBtn.textContent = "Demo (12)";

    if (!HAS_CHROME_TABS) {
      loadDemoTabs();
      return;
    }

    try {
      const currentTab = await chrome.tabs.getCurrent();
      state.selfTabId = currentTab ? currentTab.id : null;
      const allTabs = await chrome.tabs.query({ currentWindow: true });
      const eligible = allTabs.filter((t) => isEligibleTab(t, state.selfTabId));

      if (eligible.length === 0) {
        loadDemoTabs();
        return;
      }

      resetSession(eligible);
    } catch {
      loadDemoTabs();
    }
  }

  function loadDemoTabs() {
    state.isDemo = true;
    els.demoBtn.textContent = HAS_CHROME_TABS ? "Use my tabs" : "Restart Demo";
    const cloned = DEMO_TABS.map((t) => ({ ...t }));
    resetSession(cloned);
  }

  function resetSession(items) {
    clearBeatTimer();
    disarmBatchConfirm();
    els.flightLayer.replaceChildren();
    els.queueLayer.replaceChildren();
    state.queueDomMap.clear();

    state.queue = items.map((t) => ensureUid(t));
    state.totalCount = state.queue.length;
    state.burned = [];
    state.kept = [];
    state.history = [];
    state.awaitingNext = false;
    state.lastJudgeAt = 0;
    state.rareIndex = 0;

    els.receiptView.classList.add("hidden");
    els.stageView.classList.remove("hidden");
    renderAll(true, true);
  }

  function clearBeatTimer() {
    if (state.beatTimer !== null) {
      clearTimeout(state.beatTimer);
      state.beatTimer = null;
    }
  }

  function renderAll(animateEnter, immediateQueue = false) {
    updateHud();
    renderQueueDomino(immediateQueue);

    if (state.queue.length === 0) {
      els.activeSlot.replaceChildren();
      showReceipt();
      return;
    }

    renderActivePaper(state.queue[0], animateEnter);
  }

  function updateHud() {
    const remaining = state.queue.length;
    const total = Math.max(state.totalCount, state.burned.length + state.kept.length + remaining);
    els.progressPill.textContent = state.isDemo
      ? `Demo · ${remaining} / ${total}`
      : `${remaining} / ${total}`;

    els.undoBtn.disabled = state.history.length === 0;

    const staleCount = state.queue.filter((t) => getTabAgeDays(t) >= STALE_DAYS).length;
    if (state.queue.length >= 15 && staleCount > 0) {
      if (!state.batchArmed) {
        els.staleBatchBtn.textContent = `Close ${staleCount} tabs untouched ${STALE_DAYS}d+`;
      }
      els.staleBatchBtn.classList.remove("hidden");
    } else {
      disarmBatchConfirm();
      els.staleBatchBtn.classList.add("hidden");
    }
  }

  function getQueueSlotStyle(depth) {
    const offsetX = -165 - depth * 82;
    const offsetY = -8 - depth * 11;
    const scale = Math.max(0.22, 0.72 - depth * 0.1);
    const opacity = depth > 5 ? 0 : Math.max(0.24, 0.9 - depth * 0.14);
    const rotate = -depth * 1.4;
    return {
      transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale}) rotate(${rotate}deg)`,
      opacity: String(opacity),
      zIndex: String(10 - depth)
    };
  }

  function renderQueueDomino(immediate = false) {
    const upcoming = state.queue.slice(1, 6);
    const activeUids = new Set(upcoming.map((t) => t._uid));

    for (const [uid, node] of state.queueDomMap.entries()) {
      if (!activeUids.has(uid)) {
        node.remove();
        state.queueDomMap.delete(uid);
      }
    }

    upcoming.forEach((tab, idx) => {
      const depth = idx + 1;
      const targetStyle = getQueueSlotStyle(depth);
      let sheet = state.queueDomMap.get(tab._uid);

      if (!sheet) {
        sheet = document.createElement("div");
        sheet.className = "queue-sheet";

        const title = document.createElement("div");
        title.className = "queue-sheet-title";
        title.textContent = tab.title || parseHost(tab.url) || "Untitled tab";

        const lines = document.createElement("div");
        lines.className = "queue-sheet-lines";
        for (let i = 0; i < 4; i += 1) {
          lines.appendChild(document.createElement("span"));
        }

        sheet.appendChild(title);
        sheet.appendChild(lines);

        if (immediate) {
          sheet.style.transform = targetStyle.transform;
          sheet.style.opacity = targetStyle.opacity;
          sheet.style.zIndex = targetStyle.zIndex;
          els.queueLayer.appendChild(sheet);
        } else {
          const startStyle = getQueueSlotStyle(depth + 1);
          sheet.style.transform = startStyle.transform;
          sheet.style.opacity = "0";
          sheet.style.zIndex = targetStyle.zIndex;
          els.queueLayer.appendChild(sheet);
          void sheet.offsetWidth;
          sheet.style.transform = targetStyle.transform;
          sheet.style.opacity = targetStyle.opacity;
        }

        state.queueDomMap.set(tab._uid, sheet);
      } else {
        sheet.style.zIndex = targetStyle.zIndex;
        sheet.style.transform = targetStyle.transform;
        sheet.style.opacity = targetStyle.opacity;
      }
    });
  }

  function buildPaperElement(tab, options = {}) {
    const { isClone = false, animateEnter = false } = options;
    const host = parseHost(tab.url) || "page";
    const ageDays = getTabAgeDays(tab);

    const wrap = document.createElement("div");
    wrap.className = "paper-wrap" + (animateEnter ? " is-entering" : "");

    const halo = document.createElement("div");
    halo.className = "paper-halo";
    wrap.appendChild(halo);

    const sheet = document.createElement("article");
    sheet.className = "paper-sheet";

    const head = document.createElement("div");
    head.className = "paper-head";

    if (tab.favIconUrl && isSafeHttpUrl(tab.favIconUrl)) {
      const img = document.createElement("img");
      img.className = "paper-favicon";
      img.src = tab.favIconUrl;
      img.alt = "";
      img.addEventListener("error", () => {
        const fb = createFaviconFallback(host);
        img.replaceWith(fb);
      });
      head.appendChild(img);
    } else {
      head.appendChild(createFaviconFallback(host));
    }

    const meta = document.createElement("div");
    meta.className = "paper-meta";

    const titleEl = document.createElement("h2");
    titleEl.className = "paper-title";
    titleEl.textContent = tab.title || host;

    const sub = document.createElement("div");
    sub.className = "paper-sub";

    const hostEl = document.createElement("span");
    hostEl.className = "paper-host";
    hostEl.textContent = host;

    const ageEl = document.createElement("span");
    ageEl.className = "paper-age" + (ageDays >= STALE_DAYS ? " is-stale" : "");
    ageEl.textContent = formatAgeLabel(ageDays);

    sub.appendChild(hostEl);
    sub.appendChild(ageEl);
    meta.appendChild(titleEl);
    meta.appendChild(sub);
    head.appendChild(meta);
    sheet.appendChild(head);

    // Body: zero automatic background requests; on-demand safe preview only when user asks
    const body = document.createElement("div");
    body.className = "paper-body";

    const fallback = document.createElement("div");
    fallback.className = "paper-fallback";

    const topBlock = document.createElement("div");
    if (state.isDemo && Array.isArray(tab.demoLines)) {
      const article = document.createElement("div");
      article.className = "demo-article";
      tab.demoLines.forEach((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        article.appendChild(p);
      });
      topBlock.appendChild(article);
    }

    const urlBox = document.createElement("div");
    urlBox.className = "fallback-url";
    urlBox.textContent = tab.url || "";
    topBlock.appendChild(urlBox);

    const canPreviewOnDemand = !state.isDemo && !isClone && isSafePreviewUrl(tab.url) && !isFrameBlocked(tab.url);
    if (canPreviewOnDemand) {
      const previewBtn = document.createElement("button");
      previewBtn.className = "preview-btn";
      previewBtn.type = "button";
      previewBtn.textContent = "Preview inside sheet";
      previewBtn.addEventListener("click", () => {
        const iframe = document.createElement("iframe");
        iframe.className = "paper-iframe";
        iframe.src = tab.url;
        iframe.title = tab.title || host;
        iframe.setAttribute("sandbox", "allow-scripts");
        iframe.setAttribute("referrerpolicy", "no-referrer");
        body.replaceChildren(iframe);
      });
      topBlock.appendChild(previewBtn);
    }

    fallback.appendChild(topBlock);
    body.appendChild(fallback);
    sheet.appendChild(body);

    if (!isClone) {
      const foot = document.createElement("div");
      foot.className = "paper-foot";

      const hint = document.createElement("span");
      hint.className = "paper-foot-hint";
      hint.textContent = state.isDemo ? "Demo sheet" : "Existing open tab";
      foot.appendChild(hint);

      if (!state.isDemo && HAS_CHROME_TABS && typeof tab.id === "number") {
        const switchBtn = document.createElement("button");
        switchBtn.className = "switch-tab-btn";
        switchBtn.type = "button";
        switchBtn.textContent = "Switch to this tab ↗";
        switchBtn.addEventListener("click", () => switchToExistingTab(tab));
        foot.appendChild(switchBtn);
      }

      sheet.appendChild(foot);
    }

    wrap.appendChild(sheet);
    return wrap;
  }

  function createFaviconFallback(host) {
    const fb = document.createElement("div");
    fb.className = "paper-favicon-fallback";
    fb.textContent = (host[0] || "T").toUpperCase();
    return fb;
  }

  function renderActivePaper(tab, animateEnter) {
    els.activeSlot.replaceChildren();
    const paper = buildPaperElement(tab, { isClone: false, animateEnter });
    els.activeSlot.appendChild(paper);
  }

  function switchToExistingTab(tab) {
    if (!HAS_CHROME_TABS || typeof tab.id !== "number") return;
    chrome.tabs.update(tab.id, { active: true }).catch(() => {});
    if (typeof tab.windowId === "number") {
      chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
    }
  }

  function spawnBurnFlight(tab, rare, delayMs = 0) {
    setTimeout(() => {
      const item = document.createElement("div");
      item.className = "flight-item";

      let durationMs = 540;

      if (rare && rare.key === "bow") {
        const stage = document.createElement("div");
        stage.className = "bow-stage";

        const bottomHalf = document.createElement("div");
        bottomHalf.className = "bow-half bow-half-bottom";
        bottomHalf.appendChild(buildPaperElement(tab, { isClone: true }));

        const creaseShadow = document.createElement("div");
        creaseShadow.className = "bow-crease-shadow";

        const topHalf = document.createElement("div");
        topHalf.className = "bow-half bow-half-top";
        topHalf.appendChild(buildPaperElement(tab, { isClone: true }));

        stage.appendChild(bottomHalf);
        stage.appendChild(creaseShadow);
        stage.appendChild(topHalf);
        item.appendChild(stage);

        const whisper = document.createElement("div");
        whisper.className = "rare-whisper";
        whisper.textContent = rare.text;
        item.appendChild(whisper);

        item.classList.add("anim-rare-bow");
        durationMs = 940;
      } else {
        const paper = buildPaperElement(tab, { isClone: true });
        const sheet = paper.querySelector(".paper-sheet");
        item.appendChild(paper);

        if (rare) {
          const whisper = document.createElement("div");
          whisper.className = "rare-whisper";
          whisper.textContent = rare.text;
          item.appendChild(whisper);

          if (rare.key === "blush") {
            const cL = document.createElement("div");
            cL.className = "blush-cheek left";
            const cR = document.createElement("div");
            cR.className = "blush-cheek right";
            sheet.appendChild(cL);
            sheet.appendChild(cR);
            item.classList.add("anim-rare-blush");
            durationMs = 700;
          } else if (rare.key === "cry") {
            const tL = document.createElement("div");
            tL.className = "tear-drop left";
            const tR = document.createElement("div");
            tR.className = "tear-drop right";
            sheet.appendChild(tL);
            sheet.appendChild(tR);
            item.classList.add("anim-rare-cry");
            durationMs = 720;
          }
        } else {
          item.classList.add("anim-ascend");
        }
      }

      els.flightLayer.appendChild(item);
      setTimeout(() => item.remove(), durationMs + 60);
    }, delayMs);
  }

  function spawnKeepFlight(tab) {
    const item = document.createElement("div");
    item.className = "flight-item anim-run";

    const paper = buildPaperElement(tab, { isClone: true });

    const legs = document.createElement("div");
    legs.className = "paper-legs";
    const legL = document.createElement("div");
    legL.className = "paper-leg left";
    const legR = document.createElement("div");
    legR.className = "paper-leg right";
    legs.appendChild(legL);
    legs.appendChild(legR);

    paper.appendChild(legs);
    item.appendChild(paper);
    els.flightLayer.appendChild(item);

    setTimeout(() => triggerDoorFlash(), 410);
    setTimeout(() => item.remove(), 640);
  }

  function judgeCurrent(action) {
    if (state.queue.length === 0) return;

    // Guard accidental double-click/bounce (<110ms) while keeping intentional rapid-fire crisp
    const now = Date.now();
    if (now - state.lastJudgeAt < DOUBLE_TAP_GUARD_MS) return;
    state.lastJudgeAt = now;

    disarmBatchConfirm();

    const wasRapid = state.awaitingNext;
    if (wasRapid) {
      clearBeatTimer();
      state.awaitingNext = false;
    }

    const tab = state.queue.shift();
    els.activeSlot.replaceChildren();

    let nextDelay = NORMAL_BEAT_MS;

    if (action === "burn") {
      tab._removed = true;
      state.burned.push(tab);
      state.history.push({ type: "burn", items: [tab] });

      const rare = wasRapid ? null : pickRareReaction();
      if (rare && rare.key === "bow") {
        nextDelay = BOW_BEAT_MS;
      }
      spawnBurnFlight(tab, rare, 0);
      closeRealTabSafely(tab);
    } else {
      state.kept.push(tab);
      state.history.push({ type: "keep", items: [tab] });
      spawnKeepFlight(tab);
    }

    updateHud();

    if (state.queue.length === 0) {
      renderQueueDomino(false);
      state.awaitingNext = true;
      state.beatTimer = setTimeout(() => {
        state.awaitingNext = false;
        state.beatTimer = null;
        showReceipt();
      }, nextDelay + 200);
      return;
    }

    state.awaitingNext = true;
    state.beatTimer = setTimeout(() => {
      state.awaitingNext = false;
      state.beatTimer = null;
      if (state.queue.length > 0) {
        renderQueueDomino(false);
        renderActivePaper(state.queue[0], true);
      }
    }, nextDelay);
  }

  function batchBurnStale() {
    clearBeatTimer();
    disarmBatchConfirm();
    state.awaitingNext = false;

    const stale = [];
    const fresh = [];
    state.queue.forEach((tab) => {
      if (getTabAgeDays(tab) >= STALE_DAYS) {
        tab._removed = true;
        stale.push(tab);
      } else {
        fresh.push(tab);
      }
    });

    if (stale.length === 0) return;

    state.queue = fresh;
    state.burned.push(...stale);
    state.history.push({ type: "batch", items: stale });
    els.activeSlot.replaceChildren();

    stale.slice(0, 8).forEach((tab, idx) => {
      spawnBurnFlight(tab, null, idx * 60);
    });

    // Close one-by-one safely so one already-closed tab never aborts the rest
    stale.forEach((tab) => {
      closeRealTabSafely(tab);
    });

    updateHud();
    renderQueueDomino(false);

    const pause = Math.min(540, 240 + stale.length * 40);
    state.beatTimer = setTimeout(() => {
      state.beatTimer = null;
      if (state.queue.length === 0) {
        showReceipt();
      } else {
        renderActivePaper(state.queue[0], true);
      }
    }, pause);
  }

  async function undoLast() {
    if (state.history.length === 0) return;
    clearBeatTimer();
    disarmBatchConfirm();
    state.awaitingNext = false;

    const last = state.history.pop();
    els.receiptView.classList.add("hidden");
    els.stageView.classList.remove("hidden");

    if (last.type === "keep") {
      const tab = last.items[0];
      const idx = state.kept.lastIndexOf(tab);
      if (idx !== -1) state.kept.splice(idx, 1);
      state.queue.unshift(ensureUid(tab));
    } else {
      if (state.pendingClosures.size > 0) {
        await Promise.allSettled(Array.from(state.pendingClosures));
      }
      const restored = [];
      for (const tab of last.items) {
        const bIdx = state.burned.lastIndexOf(tab);
        if (bIdx !== -1) state.burned.splice(bIdx, 1);

        if (!state.isDemo && HAS_CHROME_TABS && tab._removed !== false && isSafeHttpUrl(tab.url)) {
          try {
            const reopened = await chrome.tabs.create({ url: tab.url, active: false });
            restored.push(ensureUid({ ...tab, id: reopened.id, windowId: reopened.windowId, _removed: undefined }));
          } catch {
            restored.push(ensureUid({ ...tab, _removed: undefined }));
          }
        } else {
          restored.push(ensureUid({ ...tab, _removed: undefined }));
        }
      }
      state.queue.unshift(...restored);
    }

    renderAll(true, false);
  }

  async function showReceipt() {
    if (state.pendingClosures.size > 0) {
      await Promise.allSettled(Array.from(state.pendingClosures));
    }

    els.stageView.classList.add("hidden");
    els.receiptView.classList.remove("hidden");

    const actualBurned = state.burned.filter((t) => t._removed !== false);
    const burnedCount = actualBurned.length;
    const keptCount = state.kept.length;

    els.statBurned.textContent = String(burnedCount);
    els.statKept.textContent = String(keptCount);
    els.receiptSummary.textContent = burnedCount > 0
      ? `You thanked ${burnedCount} tab${burnedCount === 1 ? "" : "s"} and traveled light into 2027.`
      : "Every tab made the cut for 2027.";

    els.receiptList.replaceChildren();
    if (burnedCount === 0) {
      els.receiptListWrap.classList.add("hidden");
    } else {
      els.receiptListWrap.classList.remove("hidden");
      actualBurned.forEach((tab) => {
        const li = document.createElement("li");
        const t = document.createElement("span");
        t.className = "receipt-item-title";
        t.textContent = tab.title || parseHost(tab.url) || "Untitled";
        const u = document.createElement("span");
        u.className = "receipt-item-url";
        u.textContent = tab.url || "";
        li.appendChild(t);
        li.appendChild(u);
        els.receiptList.appendChild(li);
      });
    }

    if (KOFI_URL && KOFI_URL !== "https://ko-fi.com/") {
      els.kofiLink.href = KOFI_URL;
      els.kofiLink.classList.remove("hidden");
    } else {
      els.kofiLink.classList.add("hidden");
    }
  }

  function buildReceiptText(asMarkdown) {
    const actualBurned = state.burned.filter((t) => t._removed !== false);
    const lines = [
      asMarkdown ? "# Heaven's Receipt (2026 → 2027)" : "Heaven's Receipt (2026 -> 2027)",
      "",
      `Thanked & released: ${actualBurned.length}`,
      `Brought to 2027: ${state.kept.length}`,
      ""
    ];

    if (actualBurned.length > 0) {
      lines.push(asMarkdown ? "## Thanked & Released" : "--- Thanked & Released ---");
      actualBurned.forEach((t) => {
        const title = t.title || parseHost(t.url) || "Untitled";
        lines.push(asMarkdown ? `- [${title}](${t.url})` : `- ${title} (${t.url})`);
      });
      lines.push("");
    }

    if (state.kept.length > 0) {
      lines.push(asMarkdown ? "## Brought to 2027" : "--- Brought to 2027 ---");
      state.kept.forEach((t) => {
        const title = t.title || parseHost(t.url) || "Untitled";
        lines.push(asMarkdown ? `- [${title}](${t.url})` : `- ${title} (${t.url})`);
      });
    }

    return lines.join("\n");
  }

  async function copyMarkdown() {
    const md = buildReceiptText(true);
    try {
      await navigator.clipboard.writeText(md);
      els.copyMdBtn.textContent = "Copied ✓";
      setTimeout(() => { els.copyMdBtn.textContent = "Copy Markdown"; }, 1800);
    } catch {
      els.copyMdBtn.textContent = "Copy failed";
      setTimeout(() => { els.copyMdBtn.textContent = "Copy Markdown"; }, 1800);
    }
  }

  function saveTxt() {
    const text = buildReceiptText(false);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "heavens-receipt-2026.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  els.burnBtn.addEventListener("click", () => judgeCurrent("burn"));
  els.keepBtn.addEventListener("click", () => judgeCurrent("keep"));
  els.undoBtn.addEventListener("click", () => undoLast());

  els.staleBatchBtn.addEventListener("click", () => {
    if (state.batchArmed) {
      batchBurnStale();
      return;
    }
    const staleCount = state.queue.filter((t) => getTabAgeDays(t) >= STALE_DAYS).length;
    if (staleCount === 0) return;
    state.batchArmed = true;
    els.staleBatchBtn.textContent = `Confirm: close ${staleCount} tabs?`;
    state.batchConfirmTimer = setTimeout(() => {
      disarmBatchConfirm();
      updateHud();
    }, 4000);
  });

  els.copyMdBtn.addEventListener("click", () => copyMarkdown());
  els.saveTxtBtn.addEventListener("click", () => saveTxt());
  els.closeBtn.addEventListener("click", () => {
    if (HAS_CHROME_TABS && typeof state.selfTabId === "number") {
      chrome.tabs.remove(state.selfTabId).catch(() => window.close());
    } else {
      window.close();
    }
  });

  els.demoBtn.addEventListener("click", () => {
    if (state.isDemo && HAS_CHROME_TABS) {
      loadRealTabs();
    } else {
      loadDemoTabs();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.shiftKey && (e.key === "D" || e.key === "d")) {
      // Prevent accidental wipe of real-tab progress/receipt
      if (!state.isDemo && state.history.length > 0) return;
      e.preventDefault();
      if (state.isDemo && HAS_CHROME_TABS) loadRealTabs();
      else loadDemoTabs();
      return;
    }

    if (e.key === "z" || e.key === "Z" || e.key === "ArrowLeft") {
      e.preventDefault();
      undoLast();
      return;
    }

    if (!els.receiptView.classList.contains("hidden")) return;

    // If user tabbed onto a button/link, let Enter/Space trigger that focused control instead of burning
    const isControlFocused = tag === "BUTTON" || tag === "A";
    if ((e.code === "Space" || e.key === "Enter") && isControlFocused) return;

    if (e.code === "Space" || e.key === "Enter" || e.key === "ArrowUp") {
      e.preventDefault();
      judgeCurrent("burn");
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      judgeCurrent("keep");
    }
  });

  loadRealTabs();
})();
