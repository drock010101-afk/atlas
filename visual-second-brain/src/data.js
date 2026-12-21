(function (global) {
  const STORAGE_KEY = "visual_second_brain_living_v2";

  const CATEGORIES = {
    ideas: { id: "ideas", label: "Ideas", color: "#57e6ff" },
    conversations: { id: "conversations", label: "Conversations", color: "#a78bfa" },
    reflections: { id: "reflections", label: "Reflections", color: "#f7c948" },
    knowledge: { id: "knowledge", label: "Knowledge Base", color: "#4ade80" },
  };

  const CATEGORY_ALIASES = {
    idea: "ideas",
    conversation: "conversations",
    reflection: "reflections",
    "knowledge base": "knowledge",
  };

  function normalizeCategory(category) {
    const key = String(category || "knowledge").trim().toLowerCase();
    return CATEGORY_ALIASES[key] || (CATEGORIES[key] ? key : key);
  }

  // Expanded whole-world stations (indoor sanctuary + outdoor floating island)
  const STATIONS = [
    {
      id: "desk",
      name: "Studio Workbench",
      subtitle: "Deep Research & Coding",
      pos: [0.0, 0.0, -1.2],
      lookAt: [0.0, 0.8, -2.1],
      interactRadius: 1.75,
      defaultNodeId: "n-workbench",
      activityVerb: "Researching & prototyping at the Workbench",
    },
    {
      id: "terrarium",
      name: "Bioluminescent Terrarium",
      subtitle: "Tending Growing Ideas",
      pos: [0.2, 0.0, -2.95],
      lookAt: [0.15, 1.3, -3.55],
      interactRadius: 1.65,
      defaultNodeId: "n-terrarium-orb",
      activityVerb: "Tending the glowing terrarium",
    },
    {
      id: "bookshelf",
      name: "Vine Bookshelf",
      subtitle: "Cross-Referencing Archives",
      pos: [2.5, 0.0, -2.9],
      lookAt: [3.35, 1.5, -3.45],
      interactRadius: 1.75,
      defaultNodeId: "n-briefing",
      activityVerb: "Reading & cross-referencing books",
    },
    {
      id: "turntable",
      name: "Record Console",
      subtitle: "Music & Audio Reflections",
      pos: [-2.65, 0.0, -1.6],
      lookAt: [-3.45, 0.9, -1.6],
      interactRadius: 1.75,
      defaultNodeId: "n-reel",
      activityVerb: "Spinning a vinyl record & reflecting",
    },
    {
      id: "lounge",
      name: "Sanctuary Lounge",
      subtitle: "Resting & Synthesizing",
      pos: [-0.95, 0.0, 1.45],
      lookAt: [-2.0, 0.5, 1.45],
      interactRadius: 1.85,
      defaultNodeId: "n-spatial-memory",
      activityVerb: "Resting on the lounge sofa",
    },
    {
      id: "stove",
      name: "Cyan Hearth",
      subtitle: "Warming Up & Uploading Thoughts",
      pos: [2.35, 0.0, 1.95],
      lookAt: [3.1, 0.8, 2.0],
      interactRadius: 1.75,
      defaultNodeId: "n-world-engine",
      activityVerb: "Warming up by the Cyan Hearth",
    },
    {
      id: "pond",
      name: "Waterfall Pond",
      subtitle: "Outdoor Meadow Reflection",
      pos: [-5.6, -0.32, 3.2],
      lookAt: [-6.8, -0.4, 4.3],
      interactRadius: 2.1,
      defaultNodeId: "n-waterfall-calm",
      activityVerb: "Watching the waterfall edge",
    },
    {
      id: "garden",
      name: "Idea Grove",
      subtitle: "Living Knowledge Sprouts",
      pos: [5.9, -0.32, -0.8],
      lookAt: [6.8, 0.3, -1.2],
      interactRadius: 2.1,
      defaultNodeId: "n-reading-list",
      activityVerb: "Inspecting sprouting ideas in the Grove",
    },
    {
      id: "observatory",
      name: "Star Observatory",
      subtitle: "Mapping the Constellation",
      pos: [-5.9, -0.32, -4.6],
      lookAt: [-6.6, 1.2, -5.4],
      interactRadius: 2.1,
      defaultNodeId: "n-research-synth",
      activityVerb: "Stargazing through the observatory telescope",
    },
    {
      id: "market",
      name: "Starlight Market",
      subtitle: "Buy World Upgrades & Companions",
      pos: [4.9, -0.32, 4.3],
      lookAt: [5.8, 0.7, 5.1],
      interactRadius: 2.1,
      defaultNodeId: "n-world-engine",
      activityVerb: "Browsing upgrades at the Starlight Market",
    },
  ];

  // Waypoint navigation graph so the AI walks cleanly through doorways & steps
  const WAYPOINTS = {
    center: [0.0, 0.0, 0.2],
    desk: [0.0, 0.0, -1.2],
    terrarium: [0.2, 0.0, -2.95],
    bookshelf: [2.45, 0.0, -2.85],
    turntable: [-2.6, 0.0, -1.6],
    lounge: [-0.95, 0.0, 1.45],
    stove: [2.35, 0.0, 1.95],
    southDoor: [0.0, 0.0, 4.2],
    southLawn: [0.0, -0.32, 5.4],
    eastDoor: [4.2, 0.0, 0.2],
    eastLawn: [5.3, -0.32, 0.2],
    garden: [5.9, -0.32, -0.8],
    pond: [-5.5, -0.32, 3.2],
    westLawn: [-5.5, -0.32, 0.2],
    observatory: [-5.8, -0.32, -4.5],
    northLawn: [-1.5, -0.32, -5.6],
    market: [4.9, -0.32, 4.3],
  };

  const WAYPOINT_EDGES = {
    center: ["desk", "lounge", "turntable", "stove", "southDoor", "eastDoor", "bookshelf"],
    desk: ["center", "terrarium", "turntable", "bookshelf"],
    terrarium: ["desk", "bookshelf"],
    bookshelf: ["desk", "terrarium", "center", "eastDoor"],
    turntable: ["center", "desk", "lounge"],
    lounge: ["center", "turntable", "southDoor"],
    stove: ["center", "eastDoor", "southDoor"],
    southDoor: ["center", "lounge", "stove", "southLawn"],
    southLawn: ["southDoor", "pond", "eastLawn", "market"],
    eastDoor: ["center", "bookshelf", "stove", "eastLawn"],
    eastLawn: ["eastDoor", "garden", "southLawn", "northLawn", "market"],
    garden: ["eastLawn", "northLawn"],
    pond: ["southLawn", "westLawn"],
    westLawn: ["pond", "observatory"],
    observatory: ["westLawn", "northLawn"],
    northLawn: ["observatory", "garden", "eastLawn"],
    market: ["southLawn", "eastLawn"],
  };

  const SHOP_ITEMS = [
    {
      id: "espresso_cart",
      name: "Espresso Bar Cart",
      icon: "☕",
      price: 35,
      category: "Sanctuary",
      desc: "Placed beside the lounge. Lets Atlas brew warm espresso to restore Energy faster.",
    },
    {
      id: "bonsai_lantern",
      name: "Golden Bonsai Tree",
      icon: "🪴",
      price: 30,
      category: "Island",
      desc: "A glowing lantern bonsai planted on the meadow lawn that boosts Focus.",
    },
    {
      id: "island_fox",
      name: "Starlight Fox Pet",
      icon: "🦊",
      price: 45,
      category: "Companion",
      desc: "A lively glowing fox companion that trots around the whole world beside Atlas.",
    },
    {
      id: "holo_speaker",
      name: "Holo-Synth Speaker",
      icon: "📻",
      price: 40,
      category: "Sanctuary",
      desc: "Adds floating musical orbs above the Record Console and keeps Joy high.",
    },
    {
      id: "lantern_arch",
      name: "Meadow Lantern Arch",
      icon: "🏮",
      price: 50,
      category: "Island",
      desc: "Builds a glowing wooden arch over the stepping-stone path to the Waterfall Pond.",
    },
    {
      id: "deep_lens",
      name: "Deep-Space Star Lens",
      icon: "🔭",
      price: 60,
      category: "Research",
      desc: "Upgrades the Observatory with a skyward cyan beam and +50% Sparks per research.",
    },
    {
      id: "sky_drone",
      name: "Constellation Scout Drone",
      icon: "🛸",
      price: 75,
      category: "Companion",
      desc: "Orbits the 3D Constellation overhead, passively scanning stars for bonus Sparks.",
    },
    {
      id: "greenhouse_dome",
      name: "Greenhouse Dome",
      icon: "🌿",
      price: 80,
      category: "Island Structure",
      desc: "A glass dome that grows glowing research sprouts around the Idea Grove.",
    },
    {
      id: "crystal_shrine",
      name: "Crystal Shrine",
      icon: "💎",
      price: 90,
      category: "Island Structure",
      desc: "A resonant shrine that boosts Focus and adds skyward crystal light.",
    },
    {
      id: "sky_bridge",
      name: "Sky Bridge",
      icon: "🌉",
      price: 70,
      category: "Island Structure",
      desc: "A glowing bridge to the floating observatory rocks.",
    },
    {
      id: "glowing_orchids",
      name: "Moonlit Orchids",
      icon: "🌸",
      price: 28,
      category: "Glowing Plants",
      desc: "Softly luminous meadow flowers that drift petals in the breeze.",
    },
    {
      id: "cloud_owl",
      name: "Cloud Owl",
      icon: "🦉",
      price: 55,
      category: "Companion",
      desc: "A watchful cloud-feathered owl companion that follows Atlas.",
    },
    {
      id: "lantern_wisp",
      name: "Floating Lantern Wisp",
      icon: "🏮",
      price: 48,
      category: "Companion",
      desc: "A tiny floating lantern that circles Atlas and lights his path.",
    },
    {
      id: "atlas_explorer",
      name: "Explorer Outfit",
      icon: "🧭",
      price: 42,
      category: "Atlas Outfit",
      desc: "Equips Atlas with a teal explorer coat and brass field accessory.",
    },
    {
      id: "atlas_stargazer",
      name: "Stargazer Outfit",
      icon: "⭐",
      price: 65,
      category: "Atlas Outfit",
      desc: "Equips Atlas with a violet celestial coat and glowing star cloak.",
    },
  ];

  const DEFAULT_NODES = [
    {
      id: "n-brand-new-mind",
      title: "Brand New Mind",
      category: "ideas",
      stationId: "desk",
      source: "Starter Note",
      icon: "✦",
      badgeType: "orb",
      pos: [0, 7.35, 0],
      radius: 0.42,
      hasRing: true,
      notes: "A fresh blank slate ready for your first link, question, or idea.",
      sources: [],
      links: [],
    },
  ];

  const DEFAULT_AGENT = {
    name: "Atlas",
    needs: {
      energy: 86,
      curiosity: 35,
      focus: 82,
      joy: 88,
    },
    learnedCount: 0,
    sparks: 50,
    ownedItems: [],
    savedTopics: [],
    outfits: [],
    accessories: [],
    apiKey: "",
    reports: [],
    journal: [
      {
        id: "j-init-1",
        time: "Just now",
        kind: "life",
        text: "Atlas is ready. Paste a link or ask a question to begin.",
        nodeId: "n-brand-new-mind",
      },
    ],
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadBrainState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { nodes: clone(DEFAULT_NODES), agent: clone(DEFAULT_AGENT) };
      }
      const parsed = JSON.parse(raw);
      return {
        nodes: Array.isArray(parsed.nodes) && parsed.nodes.length ? parsed.nodes : clone(DEFAULT_NODES),
        agent: parsed.agent ? Object.assign(clone(DEFAULT_AGENT), parsed.agent) : clone(DEFAULT_AGENT),
      };
    } catch (_) {
      return { nodes: clone(DEFAULT_NODES), agent: clone(DEFAULT_AGENT) };
    }
  }

  function saveBrainState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  global.BrainData = {
    CATEGORIES,
    normalizeCategory,
    STATIONS,
    WAYPOINTS,
    WAYPOINT_EDGES,
    SHOP_ITEMS,
    DEFAULT_NODES,
    DEFAULT_AGENT,
    loadBrainState,
    saveBrainState,
  };
})(window);
