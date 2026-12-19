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
    agentReportsEl.innerHTML = "";
    if (!reports.length) {
      agentReportsEl.innerHTML = `<div class="inspector-meta">Ask Atlas to research anything above—his findings and real source links will arrive here.</div>`;
      return;
    }

    for (const rep of reports) {
      const card = document.createElement("div");
      card.className = "report-card";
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
      if (rep.nodeId) {
        const jump = document.createElement("button");
        jump.className = "pill-btn small";
        jump.textContent = "Inspect in 3D";
        jump.addEventListener("click", () => selectNode(rep.nodeId, true));
        card.appendChild(jump);
      }
      agentReportsEl.appendChild(card);
    }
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
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      if (e.key === "Escape") document.activeElement.blur();
      return;
    }

    const k = e.key.toLowerCase();
    keys.add(k);
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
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
    syncCompanionUI();
    settingsModal.classList.add("hidden");
  });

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
      let ix = 0;
      let iz = 0;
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
