(function (global) {
  const { CATEGORIES, STATIONS, SHOP_ITEMS, DEFAULT_NODES, DEFAULT_AGENT, loadBrainState, saveBrainState } = global.BrainData;
  const { Engine } = global.WorldEngine;
  const SanctuaryWorld = global.SanctuaryWorld;
  const LivingAgent = global.LivingAgent;

  const canvas = document.getElementById("world-canvas");
  const labelLayer = document.getElementById("label-layer");
  const searchInput = document.getElementById("search-input");
  const searchClear = document.getElementById("search-clear");
  const categoryBar = document.getElementById("category-bar");
  const proximityBanner = document.getElementById("proximity-banner");
  const proximityText = document.getElementById("proximity-text");

  const btnViewFollow = document.getElementById("btn-view-follow");
  const btnViewIsland = document.getElementById("btn-view-island");
  const btnViewConstellation = document.getElementById("btn-view-constellation");
  const btnAddNode = document.getElementById("btn-add-node");
  const btnOpenShop = document.getElementById("btn-open-shop");
  const btnSettings = document.getElementById("btn-settings");

  // Companion HUD elements
  const companionBody = document.getElementById("companion-body");
  const btnCollapsePanel = document.getElementById("btn-collapse-panel");
  const btnToggleAuto = document.getElementById("btn-toggle-auto");
  const btnDaySpeed = document.getElementById("btn-day-speed");
  const agentLiveDot = document.getElementById("agent-live-dot");
  const agentNameEl = document.getElementById("agent-name");
  const agentLearnedBadge = document.getElementById("agent-learned-badge");
  const agentSparksBadge = document.getElementById("agent-sparks-badge");
  const agentStatusText = document.getElementById("agent-status-text");
  const agentJournalEl = document.getElementById("agent-journal");
  const agentReportsEl = document.getElementById("agent-reports");
  const tabFeed = document.getElementById("tab-feed");
  const tabReports = document.getElementById("tab-reports");
  const taskForm = document.getElementById("task-form");
  const taskInput = document.getElementById("task-input");
  const btnSaveTopic = document.getElementById("btn-save-topic");
  const savedTopicList = document.getElementById("saved-topic-list");
  const reportFilter = document.getElementById("report-filter");
  const btnExportReports = document.getElementById("btn-export-reports");
  const btnMute = document.getElementById("btn-mute");
  const btnDownloadApp = document.getElementById("btn-download-app");
  const touchControls = document.getElementById("touch-controls");
  const touchStick = document.getElementById("touch-stick");
  const touchAction = document.getElementById("touch-action");

  let audioContext = null;
  let muted = false;
  function ensureAudio() {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === "suspended") audioContext.resume();
  }
  function playTone(frequency = 440, duration = 0.12, volume = 0.035) {
    if (muted) return;
    ensureAudio();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
    osc.connect(gain).connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + duration);
  }
  btnMute.addEventListener("click", () => {
    muted = !muted;
    btnMute.textContent = muted ? "🔇" : "🔊";
    btnMute.title = muted ? "Unmute audio" : "Mute audio";
    if (!muted) playTone(660, 0.1);
  });
  document.addEventListener("pointerdown", () => playTone(520, 0.04, 0.012), { once: true });
  setInterval(() => {
    if (!muted && document.visibilityState === "visible") playTone(440 + Math.random() * 220, 1.8, 0.008);
  }, 9000);

  const valEnergy = document.getElementById("val-energy");
  const valCuriosity = document.getElementById("val-curiosity");
  const valFocus = document.getElementById("val-focus");
  const barEnergy = document.getElementById("bar-energy");
  const barCuriosity = document.getElementById("bar-curiosity");
  const barFocus = document.getElementById("bar-focus");

  // Inspector elements
  const inspector = document.getElementById("inspector");
  const inspectorBadge = document.getElementById("inspector-badge");
  const inspectorTitle = document.getElementById("inspector-title");
  const inspectorMeta = document.getElementById("inspector-meta");
  const inspectorCategory = document.getElementById("inspector-category");
  const inspectorNotes = document.getElementById("inspector-notes");
  const inspectorSaved = document.getElementById("inspector-saved");
  const inspectorSources = document.getElementById("inspector-sources");
  const inspectorLinks = document.getElementById("inspector-links");
  const btnSaveNotes = document.getElementById("btn-save-notes");
  const btnFocusNode = document.getElementById("btn-focus-node");
  const btnCloseInspector = document.getElementById("btn-close-inspector");
  const btnBranchNode = document.getElementById("btn-branch-node");

  const CUSTOM_CATEGORY_COLORS = ["#fb7185", "#22d3ee", "#c084fc", "#f97316", "#2dd4bf", "#60a5fa"];

  function ensureCategory(categoryKey) {
    if (!categoryKey) return CATEGORIES.knowledge;
    if (CATEGORIES[categoryKey]) return CATEGORIES[categoryKey];
    let hash = 0;
    for (const char of String(categoryKey)) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
    const category = {
      id: categoryKey,
      label: categoryKey.replace(/[-_]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      color: CUSTOM_CATEGORY_COLORS[Math.abs(hash) % CUSTOM_CATEGORY_COLORS.length],
    };
    CATEGORIES[categoryKey] = category;
    return category;
  }

  // Modals
  const addModal = document.getElementById("add-modal");
  const addNodeForm = document.getElementById("add-node-form");
  const btnCloseModal = document.getElementById("btn-close-modal");
  const btnCancelModal = document.getElementById("btn-cancel-modal");
  const nodeTitleInput = document.getElementById("node-title-input");
  const nodeCatInput = document.getElementById("node-cat-input");
  const nodeStationInput = document.getElementById("node-station-input");
  const nodeSourceInput = document.getElementById("node-source-input");
  const nodeNotesInput = document.getElementById("node-notes-input");
  const nodeParentInput = document.getElementById("node-parent-input");

  const settingsModal = document.getElementById("settings-modal");
  const settingsForm = document.getElementById("settings-form");
  const btnCloseSettings = document.getElementById("btn-close-settings");
  const btnCancelSettings = document.getElementById("btn-cancel-settings");
  const btnExportSave = document.getElementById("btn-export-save");
  const btnImportSave = document.getElementById("btn-import-save");
  const importSaveInput = document.getElementById("import-save-input");
  const btnResetWorld = document.getElementById("btn-reset-world");
  const settingsNameInput = document.getElementById("settings-name-input");
  const settingsKeyInput = document.getElementById("settings-key-input");

  const shopModal = document.getElementById("shop-modal");
  const shopGrid = document.getElementById("shop-grid");
  const shopBalanceBadge = document.getElementById("shop-balance-badge");
  const btnCloseShop = document.getElementById("btn-close-shop");

  const engine = new Engine(canvas);
  const world = new SanctuaryWorld(engine);
  let brainState = loadBrainState();
  for (const node of brainState.nodes || []) ensureCategory(node.category);

  const appState = {
    viewMode: "follow", // "follow" | "island" | "constellation" | "focus"
    activeCategory: "all",
    searchQuery: "",
    selectedNodeId: null,
    nearestStation: null,
    dayPhase: 0.28,
    daySpeed: 0.008, // slow natural cycle
  };

  const cam = {
    yaw: 0.55,
    pitch: 0.42,
    dist: 10.5,
    targetYaw: 0.55,
    targetPitch: 0.42,
    targetDist: 10.5,
    lookAt: [0, 1.4, 0],
    targetLookAt: [0, 1.4, 0],
  };

  function syncCompanionUI() {
    const ag = brainState.agent;
    agentNameEl.textContent = ag.name || "Atlas";
    agentLearnedBadge.textContent = `${ag.learnedCount || 0} learned`;
    agentSparksBadge.textContent = `✦ ${ag.sparks ?? 0}`;
    shopBalanceBadge.textContent = `✦ ${ag.sparks ?? 0}`;
    agentStatusText.textContent = agent.autonomous
      ? agent.activityLabel
      : "Manual Control (WASD / Arrows)";

    agentLiveDot.className =
      "live-dot" +
      (!agent.autonomous ? " manual" : agent.mode === "researching" ? " researching" : "");

    const e = Math.round(ag.needs.energy);
    const c = Math.round(ag.needs.curiosity);
    const f = Math.round(ag.needs.focus);
    valEnergy.textContent = `${e}%`;
    valCuriosity.textContent = `${c}%`;
    valFocus.textContent = `${f}%`;
    barEnergy.style.width = `${e}%`;
    barCuriosity.style.width = `${c}%`;
    barFocus.style.width = `${f}%`;
  }

  function renderJournal() {
    agentJournalEl.innerHTML = "";
    for (const entry of brainState.agent.journal || []) {
      const div = document.createElement("div");
      div.className = "journal-entry" + (entry.nodeId ? " clickable" : "");
      div.innerHTML = `<span class="journal-time">${escapeHtml(entry.time)}</span>${escapeHtml(entry.text)}`;
      if (entry.nodeId) {
        div.addEventListener("click", () => selectNode(entry.nodeId, true));
      }
      agentJournalEl.appendChild(div);
    }
  }

  function renderReports() {
    const reports = brainState.agent.reports || [];
    tabReports.textContent = `Reports (${reports.length})`;
    const tools = agentReportsEl.querySelector(".report-tools");
    agentReportsEl.innerHTML = "";
    if (tools) agentReportsEl.appendChild(tools);
    if (!reports.length) {
      agentReportsEl.innerHTML = `<div class="inspector-meta">Ask Atlas to research anything above—his findings and real source links will arrive here.</div>`;
      if (tools) agentReportsEl.appendChild(tools);
      return;
    }

    for (const rep of reports) {
      const card = document.createElement("div");
      card.className = "report-card";
      card.dataset.search = [rep.title, rep.summary, ...(rep.sources || []).flatMap((s) => [s.quote, ...(s.quotes || [])])].join(" ").toLowerCase();
      card.innerHTML = `
        <div class="report-head">
          <span>🔬 ${escapeHtml(rep.title)}</span>
          <span class="journal-time">${escapeHtml(rep.time)}</span>
        </div>
        <div class="inspector-meta">${escapeHtml(rep.sourceTag || "Research")}</div>
        <div class="report-summary">${escapeHtml(rep.summary)}</div>
        <div class="report-links"></div>
      `;
      const linksBox = card.querySelector(".report-links");
      for (const src of rep.sources || []) {
        linksBox.appendChild(buildSourceBlock(src));
      }
      if (rep.factCheck) {
        const fc = document.createElement("div");
        fc.className = "fact-check";
        fc.innerHTML = `<strong>Fact Check</strong><div>${escapeHtml(rep.factCheck.summary || "")}</div>`;
        for (const source of rep.factCheck.sources || []) linksBox.appendChild(buildSourceBlock(source));
        card.appendChild(fc);
      }
      const actions = document.createElement("div");
      actions.className = "report-actions";
      const dig = document.createElement("button");
      dig.className = "pill-btn small";
      dig.textContent = "Dig Deeper";
      dig.addEventListener("click", () => {
        const takeaway = (rep.takeaways || [])[0];
        const summarySentence = String(rep.summary || "").split(/[.!?]/)[0];
        agent.enqueueTask(takeaway ? `${rep.title}: ${takeaway}` : `${rep.title}: ${summarySentence || "key implications"}`);
      });
      const fact = document.createElement("button");
      fact.className = "pill-btn small";
      fact.textContent = "Fact Check";
      fact.addEventListener("click", async () => {
        fact.disabled = true;
        fact.textContent = "Checking...";
        await agent.factCheck(rep);
        saveBrainState(brainState);
        renderReports();
      });
      actions.append(dig, fact);
      card.appendChild(actions);
      if (rep.nodeId) {
        const jump = document.createElement("button");
        jump.className = "pill-btn small";
        jump.textContent = "Inspect in 3D";
        jump.addEventListener("click", () => selectNode(rep.nodeId, true));
        card.appendChild(jump);
      }
      agentReportsEl.appendChild(card);
    }
    applyReportFilter();
  }

  function setPanelTab(tab) {
    const showReports = tab === "reports";
    tabFeed.classList.toggle("active", !showReports);
    tabReports.classList.toggle("active", showReports);
    agentJournalEl.classList.toggle("hidden", showReports);
    agentReportsEl.classList.toggle("hidden", !showReports);
  }

  tabFeed.addEventListener("click", () => setPanelTab("feed"));
  tabReports.addEventListener("click", () => setPanelTab("reports"));

  const agent = new LivingAgent(brainState, world, {
    onStateChange: () => syncCompanionUI(),
    onNewNode: () => {
      saveBrainState(brainState);
      renderCategoryBar();
      renderJournal();
    },
    onReport: () => {
      saveBrainState(brainState);
      renderReports();
      setPanelTab("reports");
    },
    onLog: () => {
      saveBrainState(brainState);
      renderJournal();
    },
    onShopChange: () => {
      saveBrainState(brainState);
      if (!shopModal.classList.contains("hidden")) renderShop();
    },
  });

  function renderShop() {
    const owned = new Set(brainState.agent.ownedItems || []);
    const sparks = brainState.agent.sparks || 0;
    shopBalanceBadge.textContent = `✦ ${sparks}`;
    shopGrid.innerHTML = "";

    for (const item of SHOP_ITEMS) {
      const isOwned = owned.has(item.id);
      const canAfford = sparks >= item.price;
      const card = document.createElement("div");
      card.className = "shop-item" + (isOwned ? " owned" : "");
      card.innerHTML = `
        <div>
          <div class="shop-item-head">
            <span class="shop-item-title">${item.icon} ${escapeHtml(item.name)}</span>
            <span class="sparks-badge">${isOwned ? "Owned ✓" : `✦ ${item.price}`}</span>
          </div>
          <div class="inspector-meta" style="margin:3px 0 6px;">${escapeHtml(item.category)}</div>
          <div class="shop-item-desc">${escapeHtml(item.desc)}</div>
        </div>
        <div class="shop-item-actions"></div>
      `;
      const actions = card.querySelector(".shop-item-actions");
      if (!isOwned) {
        const walkBtn = document.createElement("button");
        walkBtn.className = "pill-btn small accent";
        walkBtn.textContent = canAfford ? "Send Atlas to Buy" : `Need ✦ ${item.price}`;
        walkBtn.disabled = !canAfford;
        walkBtn.style.opacity = canAfford ? "1" : "0.45";
        walkBtn.addEventListener("click", () => {
          if (agent.requestPurchase(item.id, false)) {
            agent.autonomous = true;
            btnToggleAuto.classList.add("active");
            btnToggleAuto.textContent = "Auto-Live";
            shopModal.classList.add("hidden");
            setViewMode("follow");
          }
        });

        const nowBtn = document.createElement("button");
        nowBtn.className = "pill-btn small";
        nowBtn.textContent = "Buy Now";
        nowBtn.disabled = !canAfford;
        nowBtn.style.opacity = canAfford ? "1" : "0.45";
        nowBtn.addEventListener("click", () => {
          agent.requestPurchase(item.id, true);
        });
        actions.appendChild(walkBtn);
        actions.appendChild(nowBtn);
      }
      shopGrid.appendChild(card);
    }
  }

  function setViewMode(mode, focusTarget) {
    appState.viewMode = mode;
    btnViewFollow.classList.toggle("active", mode === "follow");
    btnViewIsland.classList.toggle("active", mode === "island");
    btnViewConstellation.classList.toggle("active", mode === "constellation" || mode === "focus");

    if (mode === "follow") {
      cam.targetPitch = 0.4;
      cam.targetDist = 9.5;
    } else if (mode === "island") {
      cam.targetPitch = 0.46;
      cam.targetDist = 23.0;
      cam.targetLookAt = [0, 0.4, 0];
    } else if (mode === "constellation") {
      cam.targetPitch = 0.4;
      cam.targetDist = 15.5;
      cam.targetLookAt = [0, 6.4, -0.3];
    } else if (mode === "focus" && focusTarget) {
      cam.targetPitch = 0.28;
      cam.targetDist = 5.6;
      cam.targetLookAt = [...focusTarget];
    }
  }

  function renderCategoryBar() {
    categoryBar.innerHTML = "";
    const counts = { all: brainState.nodes.length };
    for (const key of Object.keys(CATEGORIES)) counts[key] = 0;
    for (const n of brainState.nodes) counts[n.category] = (counts[n.category] || 0) + 1;

    const makePill = (id, label, color, count) => {
      const btn = document.createElement("button");
      btn.className = "cat-pill" + (appState.activeCategory === id ? " active" : "");
      btn.innerHTML = `
        <span class="cat-dot" style="background:${color}; box-shadow:0 0 8px ${color}"></span>
        <span>${label}</span>
        <span class="cat-count">${count}</span>
      `;
      btn.addEventListener("click", () => {
        appState.activeCategory = id;
        renderCategoryBar();
      });
      return btn;
    };

    categoryBar.appendChild(makePill("all", "All", "#e2e8f0", counts.all));
    for (const cat of Object.values(CATEGORIES)) {
      categoryBar.appendChild(makePill(cat.id, cat.label, cat.color, counts[cat.id] || 0));
    }
  }

  // Projected label DOM pool + Thought Bubble
  const labelEls = new Map();
  let thoughtBubbleEl = null;

  function ensureThoughtBubble() {
    if (!thoughtBubbleEl) {
      thoughtBubbleEl = document.createElement("div");
      thoughtBubbleEl.className = "thought-bubble";
      labelLayer.appendChild(thoughtBubbleEl);
    }
    return thoughtBubbleEl;
  }

  function syncLabels(nodeVisuals) {
    const validIds = new Set();
    const showConstellationLabels = appState.viewMode === "constellation" || appState.viewMode === "focus" || Boolean(appState.searchQuery.trim());

    for (const nv of nodeVisuals) {
      const n = nv.node;
      validIds.add(n.id);
      let el = labelEls.get(n.id);
      if (!el) {
        el = document.createElement("button");
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          selectNode(n.id, true);
        });
        labelLayer.appendChild(el);
        labelEls.set(n.id, el);
      }

      const cat = ensureCategory(n.category);
      const desiredClass =
        (n.badgeType === "orb" ? "node-orb-badge" : "node-pill") +
        (nv.isSelected ? " selected" : "") +
        (!nv.highlighted ? " dimmed" : "");
      if (el.className !== desiredClass) el.className = desiredClass;

      const renderKey = `${n.badgeType}:${n.title}:${cat.color}:${n.icon}`;
      if (el.dataset.renderedKey !== renderKey) {
        el.dataset.renderedKey = renderKey;
        if (n.badgeType === "orb") {
          el.textContent = n.icon || "✦";
          el.title = n.title;
        } else {
          el.innerHTML = `<span class="pill-dot" style="background:${cat.color}"></span><span class="pill-icon">${n.icon || "✦"}</span><span>${escapeHtml(n.title)}</span>`;
        }
      }

      const offsetY = n.badgeType === "orb" ? 0 : n.radius + 0.25;
      const screen = engine.projectToScreen([nv.pos[0], nv.pos[1] + offsetY, nv.pos[2]]);
      if (!screen || (!showConstellationLabels && !nv.isSelected && screen.y < 140) || screen.y < 68 || screen.y > window.innerHeight - 68) {
        el.style.display = "none";
      } else {
        el.style.display = n.badgeType === "orb" ? "grid" : "inline-flex";
        el.style.left = `${screen.x.toFixed(1)}px`;
        el.style.top = `${screen.y.toFixed(1)}px`;
        el.style.zIndex = nv.isSelected ? "25" : String(Math.max(1, Math.round(20 - screen.depth)));
      }
    }

    for (const [id, el] of labelEls.entries()) {
      if (!validIds.has(id)) {
        el.remove();
        labelEls.delete(id);
      }
    }

    // Floating Thought Bubble above Atlas
    const bubble = ensureThoughtBubble();
    const bText = agent.autonomous ? agent.thought : `${brainState.agent.name} (Manual)`;
    if (bubble.textContent !== bText) bubble.textContent = bText;
    const bScreen = engine.projectToScreen([
      world.avatar.pos[0],
      world.avatar.pos[1] + 1.95,
      world.avatar.pos[2],
    ]);
    if (bScreen && bScreen.y > 68 && bScreen.y < window.innerHeight - 70 && appState.viewMode !== "constellation") {
      bubble.style.display = "block";
      bubble.style.left = `${bScreen.x.toFixed(1)}px`;
      bubble.style.top = `${bScreen.y.toFixed(1)}px`;
    } else {
      bubble.style.display = "none";
    }
  }

  // One source: clickable link, a short description, and a real quote from the page
  function buildSourceBlock(src) {
    const wrap = document.createElement("div");
    wrap.className = "source-block";

    const a = document.createElement("a");
    a.className = "source-link";
    a.href = /^https?:\/\//i.test(src.url || "") ? src.url : "#";
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    const titleEl = document.createElement("span");
    titleEl.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    titleEl.textContent = src.title || "Source";
    const kindEl = document.createElement("span");
    kindEl.className = "source-kind";
    kindEl.textContent = `${src.kind || "Link"} ↗`;
    a.appendChild(titleEl);
    a.appendChild(kindEl);
    wrap.appendChild(a);

    if (src.description) {
      const d = document.createElement("div");
      d.className = "source-desc";
      d.textContent = src.description;
      wrap.appendChild(d);
    }
    if (src.quote) {
      const q = document.createElement("blockquote");
      q.className = "source-quote";
      q.textContent = `“${src.quote}”`;
      wrap.appendChild(q);
    }
    return wrap;
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function selectNode(nodeId, flyTo = false) {
    const node = brainState.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    appState.selectedNodeId = nodeId;
    if (flyTo) setViewMode("focus", node.pos);

    const cat = ensureCategory(node.category);
    const station = STATIONS.find((s) => s.id === node.stationId);

    inspectorCategory.innerHTML = "";
    for (const optionCategory of Object.values(CATEGORIES)) {
      const option = document.createElement("option");
      option.value = optionCategory.id;
      option.textContent = optionCategory.label;
      inspectorCategory.appendChild(option);
    }
    inspectorCategory.value = node.category;
    inspectorBadge.textContent = cat.label;
    inspectorBadge.style.borderColor = cat.color;
    inspectorTitle.textContent = node.title;
    inspectorMeta.textContent = `${node.source || "Note"} · Anchored to ${station ? station.name : "Sanctuary"}`;
    inspectorNotes.value = node.notes || "";
    inspectorSaved.textContent = "Saved locally";

    inspectorSources.innerHTML = "";
    const srcs = node.sources || [];
    if (!srcs.length) {
      inspectorSources.innerHTML = `<div class="inspector-meta">No external links attached to this node.</div>`;
    } else {
      for (const src of srcs) {
        inspectorSources.appendChild(buildSourceBlock(src));
      }
    }

    inspectorLinks.innerHTML = "";
    const linked = (node.links || [])
      .map((lid) => brainState.nodes.find((x) => x.id === lid))
      .filter(Boolean);
    if (!linked.length) {
      inspectorLinks.innerHTML = `<div class="inspector-meta">No connected thoughts yet.</div>`;
    } else {
      for (const ln of linked) {
        const lcat = ensureCategory(ln.category);
        const btn = document.createElement("button");
        btn.className = "link-item";
        btn.innerHTML = `<span>${ln.icon || "✦"} ${escapeHtml(ln.title)}</span><span style="color:${lcat.color}">→</span>`;
        btn.addEventListener("click", () => selectNode(ln.id, true));
        inspectorLinks.appendChild(btn);
      }
    }

    inspector.classList.remove("hidden");
  }

  inspectorCategory.addEventListener("change", () => {
    const node = brainState.nodes.find((n) => n.id === appState.selectedNodeId);
    if (!node) return;
    node.category = inspectorCategory.value;
    const category = ensureCategory(node.category);
    inspectorBadge.textContent = category.label;
    inspectorBadge.style.borderColor = category.color;
    inspectorSaved.textContent = "Saved category";
    renderCategoryBar();
    saveBrainState(brainState);
  });

  // Controls & Events
  const keys = new Set();
  let touchVector = [0, 0];
  function updateTouchControls() {
    const active = !agent.autonomous && matchMedia("(pointer: coarse)").matches;
    touchControls.classList.toggle("hidden", !active);
    touchControls.setAttribute("aria-hidden", String(!active));
  }
  touchStick.addEventListener("pointerdown", (e) => {
    touchStick.setPointerCapture(e.pointerId);
  });
  touchStick.addEventListener("pointermove", (e) => {
    if (!touchStick.hasPointerCapture(e.pointerId)) return;
    const rect = touchStick.getBoundingClientRect();
    let x = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    let y = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    touchVector = [x, y];
    touchStick.querySelector("span").style.transform = `translate(${x * 24}px, ${y * 24}px)`;
  });
  const resetTouchStick = (e) => {
    if (touchStick.hasPointerCapture(e.pointerId)) touchStick.releasePointerCapture(e.pointerId);
    touchVector = [0, 0];
    touchStick.querySelector("span").style.transform = "";
  };
  touchStick.addEventListener("pointerup", resetTouchStick);
  touchStick.addEventListener("pointercancel", resetTouchStick);
  touchAction.addEventListener("click", () => {
    if (!appState.nearestStation) return;
    const node = brainState.nodes.find((n) => n.id === appState.nearestStation.defaultNodeId) ||
      brainState.nodes.find((n) => n.stationId === appState.nearestStation.id);
    if (node) selectNode(node.id, false);
  });
  btnToggleAuto.addEventListener("click", updateTouchControls);
  window.addEventListener("keydown", updateTouchControls);
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      if (e.key === "Escape") document.activeElement.blur();
      return;
    }

    const k = e.key.toLowerCase();
    keys.add(k);
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      playTone(110, 0.035, 0.018);
      if (agent.autonomous) {
        agent.autonomous = false;
        btnToggleAuto.classList.remove("active");
        btnToggleAuto.textContent = "Manual";
        syncCompanionUI();
      }
    } else if (e.key === " ") {
      e.preventDefault();
      setViewMode(appState.viewMode === "constellation" ? "follow" : "constellation");
    } else if ((k === "x" || k === "e") && appState.nearestStation) {
      const node =
        brainState.nodes.find((n) => n.id === appState.nearestStation.defaultNodeId) ||
        brainState.nodes.find((n) => n.stationId === appState.nearestStation.id);
      if (node) selectNode(node.id, false);
    } else if (e.key === "Escape") {
      inspector.classList.add("hidden");
      appState.selectedNodeId = null;
    }
  });

  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

  let dragging = false;
  let movedDist = 0;
  let lastX = 0;
  let lastY = 0;
  let latestNodeVisuals = [];

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    movedDist = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedDist += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    cam.targetYaw -= dx * 0.006;
    cam.targetPitch = Math.max(-0.2, Math.min(1.25, cam.targetPitch + dy * 0.005));
  });

  canvas.addEventListener("pointerup", (e) => {
    dragging = false;
    if (movedDist < 6) {
      const hit = engine.pickSphere(e.clientX, e.clientY, latestNodeVisuals);
      if (hit) selectNode(hit.node.id, true);
    }
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      cam.targetDist = Math.max(3.8, Math.min(26, cam.targetDist + e.deltaY * 0.009));
    },
    { passive: false }
  );

  // Task Submission ("Ask Atlas to Research / Do")
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = taskInput.value.trim();
    if (!val) return;
    taskInput.value = "";
    agent.autonomous = true;
    btnToggleAuto.classList.add("active");
    btnToggleAuto.textContent = "Auto-Live";
    agent.enqueueTask(val);
    setViewMode("follow");
  });

  function renderSavedTopics() {
    brainState.agent.savedTopics = brainState.agent.savedTopics || [];
    savedTopicList.innerHTML = "";
    for (const topic of brainState.agent.savedTopics) {
      const row = document.createElement("div");
      row.className = "saved-topic-row";
      row.innerHTML = `<span></span><button type="button" class="icon-btn" title="Remove">✕</button>`;
      row.querySelector("span").textContent = topic;
      row.querySelector("button").addEventListener("click", () => {
        brainState.agent.savedTopics = brainState.agent.savedTopics.filter((x) => x !== topic);
        saveBrainState(brainState);
        renderSavedTopics();
      });
      savedTopicList.appendChild(row);
    }
  }

  btnSaveTopic.addEventListener("click", () => {
    const topic = taskInput.value.trim();
    if (!topic) return;
    brainState.agent.savedTopics = brainState.agent.savedTopics || [];
    if (!brainState.agent.savedTopics.includes(topic)) brainState.agent.savedTopics.push(topic);
    taskInput.value = "";
    saveBrainState(brainState);
    renderSavedTopics();
  });

  function applyReportFilter() {
    const q = (reportFilter?.value || "").trim().toLowerCase();
    agentReportsEl.querySelectorAll(".report-card").forEach((card) => {
      card.classList.toggle("hidden", !!q && !card.dataset.search.includes(q));
    });
  }
  reportFilter?.addEventListener("input", applyReportFilter);

  btnExportReports?.addEventListener("click", () => {
    const reports = brainState.agent.reports || [];
    const md = ["# Atlas Research Reports", ""].concat(reports.map((r) => {
      const quotes = (r.sources || []).filter((s) => s.quote).map((s) => `> ${s.quote}`).join("\n");
      const links = (r.sources || []).map((s) => `- [${s.title || s.kind || "Source"}](${s.url || "#"})`).join("\n");
      return `## ${r.title}\n\n${r.summary}\n\n${quotes ? `### Quotes\n${quotes}\n\n` : ""}${links ? `### Sources\n${links}\n\n` : ""}${r.factCheck ? `### Fact Check\n${r.factCheck.summary}\n` : ""}`;
    })).join("\n");
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "atlas-research-reports.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  btnToggleAuto.addEventListener("click", () => {
    agent.autonomous = !agent.autonomous;
    btnToggleAuto.classList.toggle("active", agent.autonomous);
    btnToggleAuto.textContent = agent.autonomous ? "Auto-Live" : "Manual";
    if (agent.autonomous) agent.triggerAutonomousAction();
    syncCompanionUI();
  });

  btnCollapsePanel.addEventListener("click", () => {
    const collapsed = companionBody.classList.toggle("hidden");
    btnCollapsePanel.textContent = collapsed ? "▸" : "▾";
  });

  btnDaySpeed.addEventListener("click", () => {
    if (appState.daySpeed === 0.008) {
      appState.daySpeed = 0.08;
      btnDaySpeed.textContent = "⚡ Fast Cycle";
    } else if (appState.daySpeed === 0.08) {
      appState.daySpeed = 0;
      appState.dayPhase = 0.75;
      btnDaySpeed.textContent = "🌙 Starry Night";
    } else {
      appState.daySpeed = 0.008;
      appState.dayPhase = 0.28;
      btnDaySpeed.textContent = "☀ Day Cycle";
    }
  });

  // Search & View buttons
  searchInput.addEventListener("input", () => {
    appState.searchQuery = searchInput.value;
    searchClear.classList.toggle("hidden", !searchInput.value);
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && searchInput.value.trim()) {
      const q = searchInput.value.trim().toLowerCase();
      const first = brainState.nodes.find((n) => n.title.toLowerCase().includes(q));
      if (first) selectNode(first.id, true);
    }
  });

  searchClear.addEventListener("click", () => {
    searchInput.value = "";
    appState.searchQuery = "";
    searchClear.classList.add("hidden");
  });

  btnViewFollow.addEventListener("click", () => setViewMode("follow"));
  btnViewIsland.addEventListener("click", () => setViewMode("island"));
  btnViewConstellation.addEventListener("click", () => setViewMode("constellation"));

  btnSaveNotes.addEventListener("click", () => {
    const node = brainState.nodes.find((n) => n.id === appState.selectedNodeId);
    if (!node) return;
    node.notes = inspectorNotes.value;
    saveBrainState(brainState);
    inspectorSaved.textContent = "Saved!";
  });

  btnFocusNode.addEventListener("click", () => {
    const node = brainState.nodes.find((n) => n.id === appState.selectedNodeId);
    if (node) setViewMode("focus", node.pos);
  });

  btnCloseInspector.addEventListener("click", () => {
    inspector.classList.add("hidden");
    appState.selectedNodeId = null;
    if (appState.viewMode === "focus") setViewMode("constellation");
  });

  // Add Node Modal
  function openAddModal(parentNodeId = "") {
    nodeParentInput.value = parentNodeId;
    nodeTitleInput.value = "";
    nodeSourceInput.value = "";
    nodeNotesInput.value = "";
    if (parentNodeId) {
      const p = brainState.nodes.find((n) => n.id === parentNodeId);
      if (p) {
        nodeCatInput.value = p.category;
        nodeStationInput.value = p.stationId;
      }
    }
    addModal.classList.remove("hidden");
    nodeTitleInput.focus();
  }

  btnAddNode.addEventListener("click", () => openAddModal(""));
  btnOpenShop.addEventListener("click", () => {
    renderShop();
    shopModal.classList.remove("hidden");
  });
  btnCloseShop.addEventListener("click", () => shopModal.classList.add("hidden"));
  btnBranchNode.addEventListener("click", () => openAddModal(appState.selectedNodeId || ""));
  btnCloseModal.addEventListener("click", () => addModal.classList.add("hidden"));
  btnCancelModal.addEventListener("click", () => addModal.classList.add("hidden"));

  addNodeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = nodeTitleInput.value.trim();
    if (!title) return;
    const category = nodeCatInput.value;
    const stationId = nodeStationInput.value;
    const parentId = nodeParentInput.value;
    const st = STATIONS.find((s) => s.id === stationId) || STATIONS[0];
    const parent = brainState.nodes.find((n) => n.id === parentId);

    const angle = Math.random() * Math.PI * 2;
    const basePos = parent ? parent.pos : [st.pos[0], 6.5, st.pos[2]];
    const newNode = {
      id: "n-" + Date.now(),
      title,
      category,
      stationId,
      source: nodeSourceInput.value.trim() || "Personal Note",
      icon: category === "ideas" ? "💡" : category === "conversations" ? "💬" : category === "reflections" ? "✨" : "📄",
      badgeType: "pill",
      pos: [
        Math.max(-5.2, Math.min(5.2, basePos[0] + Math.cos(angle) * 1.5)),
        Math.max(5.2, Math.min(10.4, basePos[1] + (Math.random() - 0.3) * 1.2)),
        Math.max(-5.2, Math.min(5.2, basePos[2] + Math.sin(angle) * 1.5)),
      ],
      radius: 0.34,
      hasRing: true,
      notes: nodeNotesInput.value.trim(),
      links: parent ? [parent.id] : st.defaultNodeId ? [st.defaultNodeId] : [],
    };

    if (parent) parent.links = Array.from(new Set([...(parent.links || []), newNode.id]));
    brainState.nodes.push(newNode);
    saveBrainState(brainState);
    renderCategoryBar();
    addModal.classList.add("hidden");
    selectNode(newNode.id, true);
  });

  // Settings Modal
  btnSettings.addEventListener("click", () => {
    settingsNameInput.value = brainState.agent.name || "Atlas";
    settingsKeyInput.value = brainState.agent.apiKey || "";
    settingsModal.classList.remove("hidden");
  });
  btnCloseSettings.addEventListener("click", () => settingsModal.classList.add("hidden"));
  btnCancelSettings.addEventListener("click", () => settingsModal.classList.add("hidden"));

  settingsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    brainState.agent.name = settingsNameInput.value.trim() || "Atlas";
    brainState.agent.apiKey = settingsKeyInput.value.trim();
    saveBrainState(brainState);
    syncCompanionUI();
    settingsModal.classList.add("hidden");
  });

  btnExportSave.addEventListener("click", () => {
    const payload = JSON.stringify(brainState, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "atlas-world-save.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  btnImportSave.addEventListener("click", () => importSaveInput.click());
  importSaveInput.addEventListener("change", async () => {
    const file = importSaveInput.files?.[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!imported || !Array.isArray(imported.nodes) || !imported.agent || typeof imported.agent !== "object") {
        throw new Error("Save JSON must contain nodes and agent data.");
      }
      brainState = imported;
      localStorage.setItem("visual_second_brain_living_v2", JSON.stringify(brainState));
      agent.brainState = brainState;
      for (const node of brainState.nodes) ensureCategory(node.category);
      saveBrainState(brainState);
      renderCategoryBar();
      renderJournal();
      renderReports();
      renderSavedTopics();
      syncCompanionUI();
      settingsModal.classList.add("hidden");
    } catch (err) {
      alert(`Could not import save: ${err.message}`);
    } finally {
      importSaveInput.value = "";
    }
  });

  btnResetWorld.addEventListener("click", () => {
    brainState.nodes = JSON.parse(JSON.stringify(DEFAULT_NODES));
    brainState.agent = JSON.parse(JSON.stringify(DEFAULT_AGENT));
    agent.brainState = brainState;
    agent.taskQueue = [];
    agent.pendingTask = null;
    agent.currentTask = null;
    agent.mode = "idle";
    agent.userCooldownUntil = 0;
    agent.bootCooldownUntil = Date.now() + 60000;
    agent.hasSubmittedTopic = false;
    agent.actionTimer = 2;
    agent.idleWatchdog = 0;
    setTimeout(() => {
      if (agent.autonomous && agent.mode === "idle") agent.triggerAutonomousAction();
    }, 1200);
    saveBrainState(brainState);
    renderCategoryBar();
    renderJournal();
    renderReports();
    renderSavedTopics();
    syncCompanionUI();
    settingsModal.classList.add("hidden");
  });

  btnDownloadApp.addEventListener("click", async () => {
    const files = ["index.html", "styles.css", "src/data.js", "src/engine.js", "src/world.js", "src/agent.js", "src/app.js"];
    try {
      btnDownloadApp.disabled = true;
      btnDownloadApp.textContent = "Building...";
      const entries = [];
      for (const path of files) {
        const response = await fetch(path);
        if (!response.ok) throw new Error(`Could not load ${path}`);
        entries.push({ name: path, data: new Uint8Array(await response.arrayBuffer()) });
      }
      const url = URL.createObjectURL(makeStoreZip(entries));
      const a = document.createElement("a");
      a.href = url;
      a.download = "atlas-visual-second-brain.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      alert(`Could not build download: ${err.message}`);
    } finally {
      btnDownloadApp.disabled = false;
      btnDownloadApp.textContent = "⬇ Download";
    }
  });

  function makeStoreZip(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c >>> 0;
    }
    const crc32 = (data) => {
      let c = 0xffffffff;
      for (const byte of data) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    const u16 = (v) => [v & 255, (v >>> 8) & 255];
    const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    let offset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const crc = crc32(entry.data);
      const local = new Uint8Array(30 + name.length + entry.data.length);
      local.set([80,75,3,4,...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(entry.data.length),...u32(entry.data.length),...u16(name.length),...u16(0)], 0);
      local.set(name, 30);
      local.set(entry.data, 30 + name.length);
      localParts.push(local);
      const central = new Uint8Array(46 + name.length);
      central.set([80,75,1,2,...u16(20),...u16(20),...u16(0),...u16(0),...u16(0),...u16(0),...u32(crc),...u32(entry.data.length),...u32(entry.data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset)], 0);
      central.set(name, 46);
      centralParts.push(central);
      offset += local.length;
    }
    const centralSize = centralParts.reduce((n, p) => n + p.length, 0);
    const eocd = new Uint8Array(22);
    eocd.set([80,75,5,6,0,0,0,0,...u16(entries.length),...u16(entries.length),...u32(centralSize),...u32(offset),...u16(0)], 0);
    const out = new Uint8Array(offset + centralSize + 22);
    let pos = 0;
    for (const part of localParts) { out.set(part, pos); pos += part.length; }
    for (const part of centralParts) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return new Blob([out], { type: "application/zip" });
  }

  // Initial Render Setup
  renderCategoryBar();
  renderJournal();
  renderReports();
  syncCompanionUI();

  setTimeout(() => {
    if (agent.autonomous && agent.mode === "idle") agent.triggerAutonomousAction();
  }, 1200);

  let uiTick = 0;
  let prevTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const time = now / 1000;

    appState.dayPhase = (appState.dayPhase + dt * appState.daySpeed) % 1;

    if (agent.autonomous) {
      agent.update(dt);
    } else {
      let ix = touchVector[0];
      let iz = -touchVector[1];
      if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
      if (keys.has("d") || keys.has("arrowright")) ix += 1;
      if (keys.has("w") || keys.has("arrowup")) iz += 1;
      if (keys.has("s") || keys.has("arrowdown")) iz -= 1;
      world.updateAvatarManual(dt, [ix, iz], cam.yaw);
    }

    uiTick += dt;
    if (uiTick > 1.0) {
      uiTick = 0;
      syncCompanionUI();
    }

    if (appState.viewMode === "follow") {
      cam.targetLookAt = [world.avatar.pos[0] * 0.8, world.avatar.pos[1] + 1.5, world.avatar.pos[2] * 0.8];
    }

    const nearest = world.findNearestStation(STATIONS);
    appState.nearestStation = nearest;
    if (nearest && !agent.autonomous) {
      proximityBanner.classList.remove("hidden");
      proximityText.textContent = `Inspect ${nearest.name}`;
    } else {
      proximityBanner.classList.add("hidden");
    }

    const lerp = Math.min(1, dt * 6.0);
    cam.yaw += (cam.targetYaw - cam.yaw) * lerp;
    cam.pitch += (cam.targetPitch - cam.pitch) * lerp;
    cam.dist += (cam.targetDist - cam.dist) * lerp;
    cam.lookAt[0] += (cam.targetLookAt[0] - cam.lookAt[0]) * lerp;
    cam.lookAt[1] += (cam.targetLookAt[1] - cam.lookAt[1]) * lerp;
    cam.lookAt[2] += (cam.targetLookAt[2] - cam.lookAt[2]) * lerp;

    const cp = Math.cos(cam.pitch);
    const camPos = [
      cam.lookAt[0] + Math.sin(cam.yaw) * cp * cam.dist,
      cam.lookAt[1] + Math.sin(cam.pitch) * cam.dist,
      cam.lookAt[2] + Math.cos(cam.yaw) * cp * cam.dist,
    ];

    latestNodeVisuals = world.render(time, camPos, cam.lookAt, {
      nodes: brainState.nodes,
      categories: CATEGORIES,
      selectedNodeId: appState.selectedNodeId,
      activeCategory: appState.activeCategory,
      searchQuery: appState.searchQuery,
      nearestStation: appState.nearestStation,
      dayPhase: appState.dayPhase,
      agentMode: agent.mode,
      ownedItems: brainState.agent.ownedItems,
    });

    syncLabels(latestNodeVisuals);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})(window);
