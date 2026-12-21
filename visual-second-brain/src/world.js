(function (global) {
  const { hexToRgb } = global.WorldEngine;

  function categoryFor(categories, key) {
    if (categories[key]) return categories[key];
    let hash = 0;
    for (const char of String(key || "")) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
    const palette = ["#fb7185", "#22d3ee", "#c084fc", "#f97316", "#2dd4bf", "#60a5fa"];
    return { id: key, label: key, color: palette[Math.abs(hash) % palette.length] };
  }

  function buildStaticRoomMeshes() {
    const m = [];

    // True floating-island silhouette: tapered crags beneath the meadow,
    // layered ledges, hanging roots, and nearby satellite rocks.
    m.push({ geo: "cone", pos: [0, -3.15, 0], rot: [Math.PI, 0, 0], scale: [7.8, 3.1, 7.8], color: "#352419" });
    m.push({ geo: "cone", pos: [0.8, -4.55, -0.4], rot: [Math.PI, 0, 0.12], scale: [4.5, 2.0, 4.2], color: "#24180f" });
    m.push({ geo: "cone", pos: [-2.8, -2.7, 2.4], rot: [Math.PI, 0, 0.2], scale: [2.2, 2.0, 2.0], color: "#46301f" });
    m.push({ geo: "cylinder", pos: [-9.0, -3.2, -1.8], scale: [1.15, 0.5, 1.15], color: "#3b291d" });
    m.push({ geo: "sphere", pos: [-9.0, -2.55, -1.8], scale: [1.4, 0.55, 1.1], color: "#354b32" });
    m.push({ geo: "cylinder", pos: [8.8, -4.4, 2.0], scale: [0.78, 0.42, 0.78], color: "#332319" });
    m.push({ geo: "sphere", pos: [8.8, -3.95, 2.0], scale: [0.95, 0.38, 0.75], color: "#2f4930" });
    for (let i = 0; i < 14; i++) {
      const angle = i * 2.399;
      const radius = 5.7 + (i % 3);
      m.push({ geo: "cylinder", pos: [Math.cos(angle) * radius, -2.2 - (i % 4) * 0.32, Math.sin(angle) * radius], rot: [0.15, angle, 0.1], scale: [0.16, 1.1 + (i % 3) * 0.35, 0.16], color: i % 2 ? "#4a3020" : "#263d25" });
    }

    // 1. Floating Grassy Island Meadow & Layered Earthen Underside (like Short 0:06 concept)
    m.push({ geo: "box", pos: [0, -0.58, 0], scale: [16.8, 0.5, 16.8], color: "#2d6a3e", specular: 0.06 });
    m.push({ geo: "box", pos: [0, -1.12, 0], scale: [15.4, 0.62, 15.4], color: "#6d4528", specular: 0.04 });
    m.push({ geo: "box", pos: [0, -1.72, 0], scale: [12.4, 0.65, 12.4], color: "#4f311c", specular: 0.04 });
    m.push({ geo: "box", pos: [0, -2.3, 0], scale: [8.4, 0.6, 8.4], color: "#362216", specular: 0.04 });

    // Hanging earthen roots / stalactites beneath island
    const roots = [
      [-4.2, -2.75, 3.8, 0.35, 1.4],
      [3.9, -2.8, -3.5, 0.3, 1.5],
      [0.4, -2.95, 0.8, 0.45, 1.8],
      [-2.1, -2.6, -4.1, 0.28, 1.1],
    ];
    for (const [rx, ry, rz, rw, rh] of roots) {
      m.push({ geo: "cone", pos: [rx, ry, rz], rot: [Math.PI, 0, 0], scale: [rw, rh, rw], color: "#3a2518" });
    }

    // Wooden Steps from Sanctuary South & East doors onto the grass
    m.push({ geo: "box", pos: [0, -0.18, 4.75], scale: [1.9, 0.16, 0.6], color: "#7f4e27" });
    m.push({ geo: "box", pos: [0, -0.31, 5.25], scale: [1.9, 0.14, 0.55], color: "#6e4220" });
    m.push({ geo: "box", pos: [4.75, -0.18, 0.2], scale: [0.6, 0.16, 1.9], color: "#7f4e27" });
    m.push({ geo: "box", pos: [5.25, -0.31, 0.2], scale: [0.55, 0.14, 1.9], color: "#6e4220" });

    // Stepping stones across the meadow
    const stones = [
      [-1.5, 5.4], [-3.1, 4.9], [-4.5, 4.1],
      [5.8, -0.3], [4.5, -3.6], [-1.8, -5.6], [-4.2, -5.1],
    ];
    for (const [sx, sz] of stones) {
      m.push({ geo: "cylinder", pos: [sx, -0.31, sz], scale: [0.65, 0.06, 0.52], color: "#7c8594" });
    }

    // Outdoor Waterfall Pond (South-West edge)
    m.push({
      geo: "cylinder",
      pos: [-6.4, -0.3, 4.2],
      scale: [3.6, 0.08, 3.1],
      color: "#2998d6",
      emissive: [0.06, 0.24, 0.36],
      specular: 0.7,
    });
    // Pond rim rocks
    const pondRocks = [[-4.8, 3.3], [-5.2, 5.2], [-7.7, 2.9], [-7.9, 5.1]];
    for (const [px, pz] of pondRocks) {
      m.push({ geo: "sphere", pos: [px, -0.22, pz], scale: [0.7, 0.42, 0.6], color: "#636c7a" });
    }

    // Outdoor Star Observatory Deck (North-West rim)
    m.push({ geo: "cylinder", pos: [-6.2, -0.22, -5.0], scale: [2.8, 0.22, 2.8], color: "#7a4c28", specular: 0.2 });
    // Telescope tripod + brass tube angled at the sky constellation
    m.push({ geo: "cylinder", pos: [-6.4, 0.28, -5.2], rot: [0.22, 0, -0.22], scale: [0.08, 1.0, 0.08], color: "#232834" });
    m.push({ geo: "cylinder", pos: [-6.1, 0.28, -5.3], rot: [-0.22, 0, 0.18], scale: [0.08, 1.0, 0.08], color: "#232834" });
    m.push({ geo: "cylinder", pos: [-6.25, 0.28, -4.9], rot: [0.22, 0, 0.18], scale: [0.08, 1.0, 0.08], color: "#232834" });
    m.push({
      geo: "cylinder",
      pos: [-6.25, 0.92, -5.15],
      rot: [-0.65, 0.6, 0],
      scale: [0.2, 1.25, 0.2],
      color: "#d4a64a",
      specular: 0.6,
    });
    m.push({
      geo: "cylinder",
      pos: [-5.1, 0.15, -4.2],
      scale: [0.24, 0.55, 0.24],
      color: "#f7e2a8",
      emissive: [0.45, 0.35, 0.12],
    });

    // Idea Grove Stone Planter Rim (East meadow)
    m.push({ geo: "cylinder", pos: [6.4, -0.26, -1.0], scale: [2.9, 0.16, 3.6], color: "#225732" });
    m.push({ geo: "box", pos: [6.5, -0.15, -3.1], scale: [2.0, 0.3, 0.7], color: "#6e4626" }); // garden bench

    // Starlight Market Stall (South-East meadow)
    m.push({ geo: "box", pos: [5.9, -0.26, 5.2], scale: [2.4, 0.12, 2.0], color: "#5e3b20" }); // stall deck
    m.push({ geo: "box", pos: [5.9, 0.2, 5.35], scale: [1.9, 0.78, 0.65], color: "#8c572b" }); // counter
    m.push({ geo: "box", pos: [5.05, 0.85, 4.65], scale: [0.1, 2.1, 0.1], color: "#3d2514" }); // front-left post
    m.push({ geo: "box", pos: [6.75, 0.85, 4.65], scale: [0.1, 2.1, 0.1], color: "#3d2514" }); // front-right post
    m.push({ geo: "box", pos: [5.05, 0.95, 5.75], scale: [0.1, 2.3, 0.1], color: "#3d2514" }); // back-left post
    m.push({ geo: "box", pos: [6.75, 0.95, 5.75], scale: [0.1, 2.3, 0.1], color: "#3d2514" }); // back-right post
    // Striped cyan & gold awning
    for (let a = 0; a < 5; a++) {
      m.push({
        geo: "box",
        pos: [5.14 + a * 0.38, 1.92, 5.2],
        rot: [0.22, 0, 0],
        scale: [0.38, 0.08, 1.5],
        color: a % 2 === 0 ? "#2499c7" : "#f7c948",
        emissive: a % 2 === 0 ? [0.05, 0.22, 0.32] : [0.28, 0.2, 0.04],
      });
    }
    // Market display items & glowing crystal sign
    m.push({ geo: "box", pos: [5.4, 0.68, 5.3], scale: [0.32, 0.18, 0.32], color: "#d49a52" });
    m.push({ geo: "sphere", pos: [5.95, 0.72, 5.3], scale: [0.22, 0.26, 0.22], color: "#57e6ff", emissive: [0.25, 0.75, 0.95] });
    m.push({ geo: "sphere", pos: [6.45, 0.7, 5.3], scale: [0.2, 0.2, 0.2], color: "#f7c948", emissive: [0.75, 0.55, 0.12] });

    // 2. Central Studio Sanctuary Floor & Open-Cube Frame
    m.push({
      geo: "box",
      pos: [0, -0.18, 0],
      scale: [8.9, 0.32, 8.9],
      color: "#22160f",
      specular: 0.08,
    });
    m.push({
      geo: "plane",
      pos: [0, 0, 0],
      scale: [8.7, 1, 8.7],
      color: "#d9a97c",
      tex: "chevronWood",
      uvScale: [2.4, 2.4],
      specular: 0.22,
    });

    // Dark structural open-cube frame
    const beamCol = "#0c1018";
    const corners = [[-4.35, -4.35], [4.35, -4.35], [-4.35, 4.35], [4.35, 4.35]];
    for (const [cx, cz] of corners) {
      m.push({ geo: "box", pos: [cx, 2.15, cz], scale: [0.18, 4.5, 0.18], color: beamCol, specular: 0.2 });
    }
    m.push({ geo: "box", pos: [0, 4.35, -4.35], scale: [8.88, 0.18, 0.18], color: beamCol });
    m.push({ geo: "box", pos: [0, 4.35, 4.35], scale: [8.88, 0.18, 0.18], color: beamCol });
    m.push({ geo: "box", pos: [-4.35, 4.35, 0], scale: [0.18, 0.18, 8.88], color: beamCol });
    m.push({ geo: "box", pos: [4.35, 4.35, 0], scale: [0.18, 0.18, 8.88], color: beamCol });

    // Back-left gallery wall
    m.push({ geo: "box", pos: [-4.22, 1.45, -1.5], scale: [0.12, 2.9, 4.1], color: "#191c24", specular: 0.05 });

    // 3. Studio Workbench & Green Cutting Mat
    m.push({ geo: "box", pos: [0, 0.78, -2.05], scale: [2.4, 0.09, 1.05], color: "#9c6030", specular: 0.25 });
    for (const lx of [-1.05, 1.05]) {
      for (const lz of [-2.45, -1.65]) {
        m.push({ geo: "box", pos: [lx, 0.37, lz], scale: [0.09, 0.74, 0.09], color: "#2c1d13" });
      }
    }
    m.push({ geo: "box", pos: [-0.15, 0.835, -2.02], scale: [1.45, 0.02, 0.68], color: "#167a4e", specular: 0.15 });
    // Architect lamp
    m.push({ geo: "cylinder", pos: [0.85, 0.85, -2.2], scale: [0.22, 0.04, 0.22], color: "#14161c" });
    m.push({ geo: "cylinder", pos: [0.85, 1.15, -2.25], rot: [0.22, 0, -0.15], scale: [0.035, 0.6, 0.035], color: "#181b22" });
    m.push({ geo: "cylinder", pos: [0.74, 1.46, -2.14], rot: [0.45, 0, 0.38], scale: [0.035, 0.42, 0.035], color: "#181b22" });
    m.push({
      geo: "cone",
      pos: [0.62, 1.54, -2.02],
      rot: [2.4, 0, 0.35],
      scale: [0.24, 0.24, 0.24],
      color: "#151820",
      emissive: [0.18, 0.13, 0.05],
    });
    // Monitor
    m.push({ geo: "box", pos: [0.82, 1.08, -2.42], rot: [0, -0.35, 0], scale: [0.46, 0.32, 0.04], color: "#101622" });
    m.push({
      geo: "plane",
      pos: [0.805, 1.08, -2.395],
      rot: [Math.PI / 2, 0, -0.35],
      scale: [0.41, 1, 0.27],
      color: "#ffffff",
      emissive: [0.18, 0.55, 0.78],
      tex: "monitor",
    });

    // 4. Bioluminescent Terrarium
    m.push({ geo: "box", pos: [0.15, 0.48, -3.55], scale: [1.65, 0.96, 0.72], color: "#202630", specular: 0.12 });
    m.push({ geo: "box", pos: [0.15, 0.99, -3.55], scale: [1.72, 0.07, 0.78], color: "#8c572b" });
    m.push({ geo: "box", pos: [0.15, 1.38, -3.55], scale: [1.28, 0.72, 0.56], color: "#1c232d", alpha: 0.36, specular: 0.5 });
    m.push({ geo: "box", pos: [0.15, 1.75, -3.55], scale: [1.32, 0.05, 0.6], color: "#161922" });
    for (let i = 0; i < 6; i++) {
      const lx = -0.3 + i * 0.18;
      m.push({
        geo: "sphere",
        pos: [lx, 1.18 + (i % 2) * 0.08, -3.55 + ((i % 3) - 1) * 0.08],
        scale: [0.28, 0.18, 0.22],
        color: i % 2 === 0 ? "#247d47" : "#349c5a",
      });
    }

    // 5. Vine Bookshelf
    m.push({ geo: "box", pos: [3.35, 1.55, -3.45], scale: [1.25, 3.1, 0.56], color: "#784924" });
    for (let s = 0; s < 4; s++) {
      const sy = 0.45 + s * 0.72;
      m.push({ geo: "box", pos: [3.35, sy, -3.42], scale: [1.16, 0.06, 0.52], color: "#9c6334" });
      const bookCols = ["#d64550", "#2a9d8f", "#e9c46a", "#457b9d", "#f4a261"];
      for (let b = 0; b < 5; b++) {
        m.push({
          geo: "box",
          pos: [2.9 + b * 0.18, sy + 0.2, -3.42],
          scale: [0.11, 0.34 + ((b + s) % 2) * 0.08, 0.34],
          color: bookCols[(b + s) % bookCols.length],
        });
      }
    }
    for (let v = 0; v < 9; v++) {
      m.push({
        geo: "cylinder",
        pos: [2.72 + Math.sin(v * 0.9) * 0.14, 2.9 - v * 0.28, -3.14],
        rot: [0.2, 0.4, 0.2],
        scale: [0.24, 0.03, 0.24],
        color: v % 2 === 0 ? "#24874b" : "#34a862",
      });
    }

    // 6. Record Console & Framed Art
    m.push({ geo: "box", pos: [-3.45, 0.55, -1.6], scale: [0.78, 0.52, 1.75], color: "#8f582c", specular: 0.22 });
    for (const lz of [-2.35, -0.85]) {
      for (const lx of [-3.75, -3.15]) {
        m.push({ geo: "cylinder", pos: [lx, 0.15, lz], scale: [0.06, 0.3, 0.06], color: "#2b1c12" });
      }
    }
    m.push({ geo: "box", pos: [-3.45, 0.85, -1.95], scale: [0.48, 0.08, 0.56], color: "#f1f3f7", specular: 0.4 });
    m.push({ geo: "cylinder", pos: [-3.45, 0.9, -1.95], scale: [0.36, 0.02, 0.36], color: "#15171e", specular: 0.6 });
    m.push({ geo: "cylinder", pos: [-3.45, 0.915, -1.95], scale: [0.1, 0.025, 0.1], color: "#e63946" });
    const cBooks = ["#7b2cbf", "#3a86ff", "#ffbe0b", "#fb5607"];
    for (let i = 0; i < 4; i++) {
      m.push({ geo: "box", pos: [-3.45, 0.97, -1.3 + i * 0.1], scale: [0.32, 0.32, 0.07], color: cBooks[i] });
    }
    m.push({ geo: "box", pos: [-4.13, 1.95, -2.05], scale: [0.05, 0.82, 0.64], color: "#231912" });
    m.push({
      geo: "plane",
      pos: [-4.09, 1.95, -2.05],
      rot: [0, 0, -Math.PI / 2],
      scale: [0.72, 1, 0.54],
      color: "#ffffff",
      emissive: [0.12, 0.12, 0.12],
      tex: "artWarm",
    });
    m.push({ geo: "box", pos: [-4.13, 1.95, -1.2], scale: [0.05, 0.82, 0.64], color: "#231912" });
    m.push({
      geo: "plane",
      pos: [-4.09, 1.95, -1.2],
      rot: [0, 0, -Math.PI / 2],
      scale: [0.72, 1, 0.54],
      color: "#ffffff",
      emissive: [0.12, 0.12, 0.12],
      tex: "artCool",
    });

    // 7. Cozy Lounge
    m.push({
      geo: "plane",
      pos: [-0.85, 0.015, 1.45],
      scale: [3.2, 1, 2.7],
      color: "#ffffff",
      tex: "kilimRug",
      specular: 0.05,
    });
    m.push({ geo: "box", pos: [-2.0, 0.28, 1.45], scale: [0.95, 0.38, 2.05], color: "#b57a4a" });
    m.push({ geo: "box", pos: [-2.35, 0.68, 1.45], scale: [0.24, 0.58, 2.05], color: "#a1683b" });
    m.push({ geo: "box", pos: [-2.0, 0.54, 0.5], scale: [0.95, 0.34, 0.2], color: "#9c6337" });
    m.push({ geo: "box", pos: [-2.0, 0.54, 2.4], scale: [0.95, 0.34, 0.2], color: "#9c6337" });
    m.push({ geo: "box", pos: [-0.65, 0.42, 1.45], scale: [0.78, 0.08, 1.25], color: "#804e26", specular: 0.25 });
    for (const tz of [0.95, 1.95]) {
      m.push({ geo: "cylinder", pos: [-0.65, 0.2, tz], scale: [0.07, 0.4, 0.07], color: "#2b1b10" });
    }
    m.push({ geo: "cylinder", pos: [-0.65, 0.58, 1.45], scale: [0.08, 0.24, 0.08], color: "#1d242d" });
    m.push({
      geo: "cone",
      pos: [-0.65, 0.74, 1.45],
      scale: [0.34, 0.22, 0.34],
      color: "#229954",
      emissive: [0.08, 0.28, 0.14],
    });

    m.push({ geo: "cylinder", pos: [-2.2, 0.04, 2.8], scale: [0.32, 0.05, 0.32], color: "#1b1e26" });
    m.push({ geo: "cylinder", pos: [-2.2, 0.95, 2.8], scale: [0.045, 1.82, 0.045], color: "#20242e" });
    m.push({
      geo: "cylinder",
      pos: [-2.2, 1.88, 2.8],
      scale: [0.42, 0.36, 0.42],
      color: "#f7eed7",
      emissive: [0.45, 0.38, 0.22],
    });

    // 8. Cyan Hearth
    m.push({ geo: "box", pos: [3.1, 0.52, 2.0], scale: [0.92, 0.96, 0.88], color: "#14171f", specular: 0.35 });
    m.push({ geo: "box", pos: [2.62, 0.48, 2.0], scale: [0.05, 0.44, 0.44], color: "#ff7b3b", emissive: [0.85, 0.32, 0.08] });
    m.push({
      geo: "cylinder",
      pos: [3.1, 2.55, 2.0],
      scale: [0.22, 3.2, 0.22],
      color: "#57e6ff",
      emissive: [0.24, 0.78, 0.95],
      specular: 0.6,
    });

    // 9. Foliage, Bushes, Bird-of-Paradise & Mushrooms (Studio Rim + Outer Meadow)
    const foliageAnchors = [
      [-3.85, 3.65, 0.0, 1.1],
      [3.85, 3.65, 0.0, 1.1],
      [-3.95, -3.6, 0.0, 1.1],
      [5.4, 5.4, -0.3, 1.5],
      [7.1, 2.5, -0.3, 1.4],
      [-7.2, -1.2, -0.3, 1.4],
      [2.2, -6.4, -0.3, 1.5],
      [-2.8, 6.6, -0.3, 1.3],
    ];
    for (let i = 0; i < foliageAnchors.length; i++) {
      const [fx, fz, fy, sc] = foliageAnchors[i];
      for (let leaf = 0; leaf < 3; leaf++) {
        m.push({
          geo: "sphere",
          pos: [fx + (leaf - 1) * 0.25, fy + 0.26 * sc, fz + ((leaf % 2) - 0.5) * 0.22],
          rot: [0.2 * leaf, leaf * 1.1, 0.3],
          scale: [0.58 * sc, 0.25 * sc, 0.44 * sc],
          color: leaf % 2 === 0 ? "#1f7843" : "#2e9956",
        });
      }
      if (i % 2 === 0) {
        m.push({
          geo: "cone",
          pos: [fx, fy + 0.72 * sc, fz],
          rot: [0.4, i * 0.7, 0.35],
          scale: [0.16, 0.45, 0.16],
          color: "#ff7f2a",
          emissive: [0.22, 0.08, 0.02],
        });
      }
    }

    const mushrooms = [
      [-3.6, 3.2, 0, "#e63946", 1.0],
      [1.3, 3.8, 0, "#9b5de5", 1.1],
      [-5.6, 5.8, -0.3, "#f15bb5", 1.2],
      [-6.8, 1.8, -0.3, "#9b5de5", 1.4],
      [5.5, 4.1, -0.3, "#e63946", 1.1],
      [4.2, -5.8, -0.3, "#f15bb5", 1.15],
    ];
    for (const [mx, mz, my, capCol, s] of mushrooms) {
      m.push({ geo: "cylinder", pos: [mx, my + 0.14 * s, mz], scale: [0.09 * s, 0.28 * s, 0.09 * s], color: "#f1ede4" });
      m.push({ geo: "sphere", pos: [mx, my + 0.29 * s, mz], scale: [0.3 * s, 0.18 * s, 0.3 * s], color: capCol });
      m.push({ geo: "sphere", pos: [mx + 0.06 * s, my + 0.35 * s, mz + 0.04 * s], scale: [0.06 * s, 0.04 * s, 0.06 * s], color: "#ffffff" });
    }

    return m;
  }

  function buildStarfield() {
    const stars = [];
    for (let i = 0; i < 180; i++) {
      const theta = (i * 137.5 * Math.PI) / 180;
      const r = 16 + (i % 21) * 1.2;
      const y = -4 + ((i * 7) % 26);
      stars.push({
        pos: [Math.cos(theta) * r, y, Math.sin(theta) * r],
        size: 0.06 + (i % 4) * 0.025,
        phase: i * 0.45,
      });
    }
    return stars;
  }

  function pushRingLines(lines, center, radius, tiltX, tiltZ, colorRgb, alpha, segments = 36) {
    const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
    const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
    const rotPt = (px, pz) => {
      const y1 = -pz * sx;
      const z1 = pz * cx;
      const x2 = px * cz - y1 * sz;
      const y2 = px * sz + y1 * cz;
      return [center[0] + x2, center[1] + y2, center[2] + z1];
    };

    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const p0 = rotPt(Math.cos(a0) * radius, Math.sin(a0) * radius);
      const p1 = rotPt(Math.cos(a1) * radius, Math.sin(a1) * radius);
      lines.push(
        p0[0], p0[1], p0[2], colorRgb[0], colorRgb[1], colorRgb[2], alpha,
        p1[0], p1[1], p1[2], colorRgb[0], colorRgb[1], colorRgb[2], alpha
      );
    }
  }

  class SanctuaryWorld {
    constructor(engine) {
      this.engine = engine;
      this.staticMeshes = buildStaticRoomMeshes();
      this.stars = buildStarfield();
      this.avatar = {
        pos: [0.0, 0.0, -0.5],
        rotY: Math.PI,
        walkPhase: 0,
        moving: false,
      };
      this.pet = {
        pos: [-0.8, 0.0, -0.9],
        rotY: Math.PI,
      };
      this.orbBirthTimes = new Map();
      this.seenOrbIds = new Set();
      this.orbRingInitialized = false;
    }

    updateAvatarManual(dt, inputDir, camYaw) {
      const speed = 3.8;
      if (inputDir[0] !== 0 || inputDir[1] !== 0) {
        const forward = [-Math.sin(camYaw), -Math.cos(camYaw)];
        const right = [Math.cos(camYaw), -Math.sin(camYaw)];
        let vx = right[0] * inputDir[0] + forward[0] * inputDir[1];
        let vz = right[1] * inputDir[0] + forward[1] * inputDir[1];
        const len = Math.hypot(vx, vz) || 1;
        vx /= len;
        vz /= len;

        const nextX = Math.max(-7.6, Math.min(7.6, this.avatar.pos[0] + vx * speed * dt));
        const nextZ = Math.max(-7.6, Math.min(7.6, this.avatar.pos[2] + vz * speed * dt));

        // Desk & sofa keep-out inside sanctuary
        const blocked =
          (Math.abs(nextX - 0) < 1.35 && Math.abs(nextZ + 2.05) < 0.72) ||
          (Math.abs(nextX - 0.15) < 1.0 && Math.abs(nextZ + 3.55) < 0.55) ||
          (Math.abs(nextX + 2.0) < 0.65 && Math.abs(nextZ - 1.45) < 1.15) ||
          (Math.abs(nextX - 3.1) < 0.65 && Math.abs(nextZ - 2.0) < 0.65);

        if (!blocked) {
          this.avatar.pos[0] = nextX;
          this.avatar.pos[2] = nextZ;
          const inside = Math.abs(nextX) <= 4.35 && Math.abs(nextZ) <= 4.35;
          const targetY = inside ? 0.0 : -0.32;
          this.avatar.pos[1] += (targetY - this.avatar.pos[1]) * Math.min(1, dt * 10);
        }

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - this.avatar.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.avatar.rotY += diff * Math.min(1, dt * 12);
        this.avatar.walkPhase += dt * 10;
        this.avatar.moving = true;
      } else {
        this.avatar.moving = false;
      }
    }

    findNearestStation(stations) {
      let best = null;
      let bestDist = Infinity;
      for (const st of stations) {
        const d = Math.hypot(this.avatar.pos[0] - st.pos[0], this.avatar.pos[2] - st.pos[2]);
        if (d < st.interactRadius && d < bestDist) {
          bestDist = d;
          best = st;
        }
      }
      return best;
    }

    render(time, camPos, camTarget, state) {
      const { nodes, categories, selectedNodeId, activeCategory, searchQuery, nearestStation, dayPhase, agentMode, ownedItems } = state;
      const owned = new Set(ownedItems || []);

      // Day/Golden/Night lighting modulation
      const sunCycle = 0.5 + 0.5 * Math.sin(dayPhase * Math.PI * 2); // 1 = bright day, 0 = starry night
      const warmNight = 1.0 + (1.0 - sunCycle) * 0.55;

      const lights = [
        { pos: [0.45, 1.65, -2.0], color: [1.35 * warmNight, 0.95 * warmNight, 0.55 * warmNight], radius: 8.5 },
        { pos: [0.15, 1.35, -3.4], color: [1.1 * warmNight, 0.92 * warmNight, 0.35], radius: 6.5 },
        { pos: [3.1, 2.2, 2.0], color: [0.35 + sunCycle * 0.35, 0.95 + sunCycle * 0.2, 1.15 + sunCycle * 0.2], radius: 13.0 },
      ];

      this.engine.beginFrame(camPos, camTarget, lights);

      // 1. Static Island + Sanctuary Meshes
      for (const item of this.staticMeshes) {
        if (item.alpha !== undefined && item.alpha < 1) continue;
        this.engine.drawMesh(item);
      }

      // 2. Animated Waterfall cascading off South-West rim
      for (let w = 0; w < 6; w++) {
        const drop = ((time * 1.4 + w * 0.35) % 2.1);
        this.engine.drawMesh({
          geo: "box",
          pos: [-7.85 - w * 0.08, -0.35 - drop, 4.35 + (w % 2) * 0.32],
          scale: [0.22, 0.55, 0.24],
          color: "#57d6ff",
          emissive: [0.15, 0.45, 0.65],
          alpha: 0.78 - drop * 0.28,
        });
      }
      // Pond mist ripples
      this.engine.drawMesh({
        geo: "sphere",
        pos: [-7.85, -2.45 + Math.sin(time * 3) * 0.08, 4.45],
        scale: [1.1 + Math.sin(time * 2) * 0.15, 0.25, 0.9],
        color: "#b8f2ff",
        emissive: [0.2, 0.45, 0.6],
        alpha: 0.45,
      });

      // 3. Dynamic Idea Sprouts in the East Grove (1 sprout per node learned, up to 14!)
      const sproutCount = Math.min(14, Math.max(3, nodes.length - 8));
      for (let i = 0; i < sproutCount; i++) {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const gx = 5.6 + row * 0.68;
        const gz = -2.0 + col * 0.78;
        const catKeys = Object.keys(categories);
        const c = categories[catKeys[i % catKeys.length]];
        const rgb = hexToRgb(c.color);
        const h = 0.45 + (i % 3) * 0.16;

        this.engine.drawMesh({
          geo: "cylinder",
          pos: [gx, -0.25 + h * 0.5, gz],
          scale: [0.06, h, 0.06],
          color: "#38b065",
        });
        this.engine.drawMesh({
          geo: "sphere",
          pos: [gx, -0.25 + h + Math.sin(time * 2 + i) * 0.04, gz],
          scale: [0.24, 0.24, 0.24],
          color: c.color,
          emissive: [rgb[0] * 0.75, rgb[1] * 0.75, rgb[2] * 0.75],
        });
      }

      // 4. Animated Meadow Butterflies / Fireflies
      for (let b = 0; b < 8; b++) {
        const a = time * (0.55 + (b % 3) * 0.15) + b * 1.3;
        const bx = Math.cos(a) * (5.6 + (b % 3) * 0.8);
        const bz = Math.sin(a * 0.8) * (5.2 + (b % 2) * 0.9);
        const by = 0.45 + Math.sin(time * 3.5 + b) * 0.35;
        this.engine.drawMesh({
          geo: "sphere",
          pos: [bx, by, bz],
          scale: [0.11, 0.09, 0.11],
          color: b % 2 === 0 ? "#ffe169" : "#7bf0ff",
          emissive: b % 2 === 0 ? [0.9, 0.75, 0.2] : [0.25, 0.85, 1.0],
        });
      }

      // 5. Animated room orbs
      this.engine.drawMesh({
        geo: "sphere",
        pos: [0.42, 1.05 + Math.sin(time * 2.1) * 0.06, -1.9],
        scale: [0.22, 0.22, 0.22],
        color: "#7bf0ff",
        emissive: [0.25, 0.85, 0.95],
      });
      this.engine.drawMesh({
        geo: "sphere",
        pos: [-0.12, 1.44 + Math.sin(time * 1.7) * 0.05, -3.5],
        scale: [0.14, 0.14, 0.14],
        color: "#ffe169",
        emissive: [0.85, 0.7, 0.18],
      });
      this.engine.drawMesh({
        geo: "sphere",
        pos: [0.42, 1.38 + Math.cos(time * 1.9) * 0.05, -3.52],
        scale: [0.12, 0.12, 0.12],
        color: "#ffe169",
        emissive: [0.85, 0.7, 0.18],
      });

      // 6. 3D Avatar + Purchased World Items & Companions
      this._drawAvatar(time, agentMode, owned);
      this._drawOwnedItems(time, owned);

      // 7. Translucent terrarium glass
      for (const item of this.staticMeshes) {
        if (item.alpha !== undefined && item.alpha < 1) {
          this.engine.drawMesh(item);
        }
      }

      // 8. Starfield in void
      if (sunCycle < 0.48) {
        const shooting = (time * 0.18) % 1;
        this.engine.drawMesh({
          geo: "box",
          pos: [8 - shooting * 16, 8 - shooting * 3, -12],
          rot: [0, 0, -0.35],
          scale: [1.8 * (1 - shooting), 0.025, 0.025],
          color: "#dff8ff",
          emissive: [0.8, 0.9, 1],
        });
      }
      for (let c = 0; c < 7; c++) {
        const cx = -12 + c * 4 + Math.sin(time * 0.08 + c) * 1.2;
        this.engine.drawMesh({
          geo: "sphere",
          pos: [cx, -5.8 + (c % 2) * 0.35, -5 + (c % 3)],
          scale: [2.4 + (c % 2), 0.38, 1.2],
          color: "#d8edf4",
          emissive: [0.12, 0.18, 0.22],
          alpha: 0.34,
        });
      }
      for (const st of this.stars) {
        const pulse = 0.55 + 0.45 * Math.sin(time * 1.3 + st.phase);
        this.engine.drawMesh({
          geo: "sphere",
          pos: st.pos,
          scale: [st.size, st.size, st.size],
          color: "#cceeff",
          emissive: [0.4 * pulse, 0.65 * pulse, 0.85 * pulse],
        });
      }

      // 9. Constellation Nodes & Lines
      const q = (searchQuery || "").trim().toLowerCase();
      const nodeMap = new Map();
      const nodeVisuals = [];
      const lineVerts = [];

      // Avatar foot ring (glows cyan when researching!)
      const footCol =
        agentMode === "researching"
          ? [0.34, 0.9, 1.0]
          : nearestStation
          ? [0.96, 0.45, 0.71]
          : [0.55, 0.92, 0.82];
      pushRingLines(
        lineVerts,
        [this.avatar.pos[0], this.avatar.pos[1] + 0.03, this.avatar.pos[2]],
        0.5 + (agentMode === "researching" ? 0.14 * Math.sin(time * 6) : 0),
        0,
        0,
        footCol,
        0.9
      );

      if (!this.orbRingInitialized) {
        for (const n of nodes) {
          this.seenOrbIds.add(n.id);
          this.orbBirthTimes.set(n.id, time - 1.5);
        }
        this.orbRingInitialized = true;
      }
      for (let i = 0; i < nodes.length; i++) {
        if (!this.seenOrbIds.has(nodes[i].id)) {
          this.seenOrbIds.add(nodes[i].id);
          this.orbBirthTimes.set(nodes[i].id, time);
        }
      }

      const ringRadius = Math.min(12, 8 + nodes.length * 0.11);
      const orbitSpeed = 0.035;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const cat = categoryFor(categories, n.category);
        const catMatch = activeCategory === "all" || n.category === activeCategory;
        const searchMatch =
          !q ||
          n.title.toLowerCase().includes(q) ||
          (n.notes && n.notes.toLowerCase().includes(q)) ||
          (n.source && n.source.toLowerCase().includes(q));
        const highlighted = catMatch && searchMatch;
        const isSelected = n.id === selectedNodeId;
        const isStationLinked = nearestStation && n.stationId === nearestStation.id;

        const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2 + time * orbitSpeed;
        const tilt = 0.72;
        const bobY = Math.sin(time * 1.25 + i * 0.9) * 0.18;
        const categoryLift = catMatch && activeCategory !== "all" ? -0.35 : 0;
        const pos = [
          Math.cos(angle) * ringRadius,
          7.35 + Math.sin(angle) * 0.55 + bobY + categoryLift,
          Math.sin(angle) * ringRadius * tilt,
        ];
        n.pos = [pos[0], pos[1], pos[2]];

        const rgb = hexToRgb(cat.color);
        const glowScale = isSelected ? 1.25 : isStationLinked ? 1.12 : highlighted ? 0.82 : 0.2;
        const birthAge = time - (this.orbBirthTimes.get(n.id) ?? (time - 1.5));
        const spawnScale = Math.min(1, birthAge < 0.8 ? 0.18 + birthAge / 0.8 * 0.82 : 1);
        const pulse = birthAge < 0.8 ? 1 + Math.sin(birthAge * 8) * 0.12 : 1;
        const diam = n.radius * (isSelected ? 2.25 : 1.9) * spawnScale * pulse;

        this.engine.drawMesh({
          geo: "sphere",
          pos,
          rot: [time * 0.45 + i, time * 0.62 + i * 0.7, time * 0.28],
          scale: [diam, diam, diam],
          color: highlighted ? cat.color : "#293446",
          emissive: [rgb[0] * glowScale, rgb[1] * glowScale, rgb[2] * glowScale],
          alpha: highlighted ? 0.96 : 0.35,
          specular: 0.5,
        });

        if (n.hasRing || isSelected) {
          pushRingLines(
            lineVerts,
            pos,
            n.radius * 1.55,
            0.55 + (i % 3) * 0.25,
            time * 0.18 + i,
            rgb,
            highlighted ? (isSelected ? 0.95 : 0.55) : 0.15
          );
        }

        const pickObj = { node: n, pos, pickRadius: n.radius * 1.45, highlighted, isSelected };
        nodeMap.set(n.id, pickObj);
        nodeVisuals.push(pickObj);
      }

      const drawnPairs = new Set();
      for (const nv of nodeVisuals) {
        for (const targetId of nv.node.links || []) {
          const other = nodeMap.get(targetId);
          if (!other) continue;
          const pairKey = nv.node.id < targetId ? `${nv.node.id}:${targetId}` : `${targetId}:${nv.node.id}`;
          if (drawnPairs.has(pairKey)) continue;
          drawnPairs.add(pairKey);

          const activeEdge = nv.highlighted && other.highlighted;
          const selectedEdge = nv.isSelected || other.isSelected;
          const alpha = selectedEdge ? 0.82 : activeEdge ? 0.36 : 0.08;
          const col = selectedEdge ? [0.34, 0.9, 1.0] : [0.68, 0.84, 0.96];
          lineVerts.push(
            nv.pos[0], nv.pos[1], nv.pos[2], col[0], col[1], col[2], alpha,
            other.pos[0], other.pos[1], other.pos[2], col[0], col[1], col[2], alpha
          );
        }
      }

      for (let i = 0; i < nodeVisuals.length; i++) {
        for (let j = i + 1; j < nodeVisuals.length; j++) {
          const a = nodeVisuals[i];
          const b = nodeVisuals[j];
          if (a.node.category !== b.node.category) continue;
          const pairKey = a.node.id < b.node.id ? `${a.node.id}:${b.node.id}` : `${b.node.id}:${a.node.id}`;
          if (drawnPairs.has(pairKey)) continue;
          drawnPairs.add(pairKey);
          const activeEdge = a.highlighted && b.highlighted;
          const selectedEdge = a.isSelected || b.isSelected;
          const alpha = selectedEdge ? 0.72 : activeEdge ? 0.28 : 0.06;
          const col = selectedEdge ? [0.34, 0.9, 1.0] : hexToRgb(categoryFor(categories, a.node.category).color);
          lineVerts.push(
            a.pos[0], a.pos[1], a.pos[2], col[0], col[1], col[2], alpha,
            b.pos[0], b.pos[1], b.pos[2], col[0], col[1], col[2], alpha
          );
        }
      }

      for (const nv of nodeVisuals) {
        if (nv.isSelected || (nearestStation && nv.node.stationId === nearestStation.id)) {
          const st = global.BrainData.STATIONS.find((s) => s.id === nv.node.stationId);
          if (st) {
            lineVerts.push(
              nv.pos[0], nv.pos[1], nv.pos[2], 0.34, 0.9, 1.0, 0.55,
              st.pos[0], st.pos[1] + 1.0, st.pos[2], 0.34, 0.9, 1.0, 0.12
            );
          }
        }
      }

      this.engine.drawLines(lineVerts, false);
      return nodeVisuals;
    }

    _drawAvatar(time, agentMode, owned = new Set()) {
      const [ax, ay, az] = this.avatar.pos;
      const ry = this.avatar.rotY;
      const swing = this.avatar.moving ? Math.sin(this.avatar.walkPhase) * 0.35 : 0;
      const actArm = agentMode === "researching" ? Math.sin(time * 9) * 0.18 - 0.55 : 0;
      const bob = this.avatar.moving ? Math.abs(Math.sin(this.avatar.walkPhase)) * 0.05 : Math.sin(time * 2.2) * 0.015;

      const rotPt = (lx, ly, lz) => {
        const c = Math.cos(ry), s = Math.sin(ry);
        return [ax + lx * c + lz * s, ay + ly + bob, az - lx * s + lz * c];
      };

      // Legs
      this.engine.drawMesh({
        geo: "cylinder",
        pos: rotPt(-0.1, 0.32, Math.sin(swing) * 0.12),
        rot: [swing, ry, 0],
        scale: [0.13, 0.62, 0.13],
        color: "#eef0f5",
      });
      this.engine.drawMesh({
        geo: "cylinder",
        pos: rotPt(0.1, 0.32, -Math.sin(swing) * 0.12),
        rot: [-swing, ry, 0],
        scale: [0.13, 0.62, 0.13],
        color: "#eef0f5",
      });

      // Torso (cozy dark jacket with subtle cyan pin)
      const jacket = owned.has("atlas_stargazer") ? "#4c1d95" : owned.has("atlas_explorer") ? "#164e63" : "#1a1f2b";
      this.engine.drawMesh({
        geo: "cylinder",
        pos: rotPt(0, 0.84, 0),
        rot: [0, ry, 0],
        scale: [0.32, 0.48, 0.24],
        color: jacket,
      });
      this.engine.drawMesh({
        geo: "sphere",
        pos: rotPt(0.08, 0.92, 0.12),
        scale: [0.06, 0.06, 0.04],
        color: "#57e6ff",
        emissive: [0.3, 0.85, 1.0],
      });

      // Arms
      this.engine.drawMesh({
        geo: "cylinder",
        pos: rotPt(-0.22, 0.82, -Math.sin(swing) * 0.08),
        rot: [actArm || -swing * 0.7, ry, 0.14],
        scale: [0.09, 0.42, 0.09],
        color: jacket,
      });
      this.engine.drawMesh({
        geo: "cylinder",
        pos: rotPt(0.22, 0.82, Math.sin(swing) * 0.08),
        rot: [actArm ? -actArm * 0.8 : swing * 0.7, ry, -0.14],
        scale: [0.09, 0.42, 0.09],
        color: jacket,
      });
      if (agentMode === "researching") {
        this.engine.drawMesh({
          geo: "box",
          pos: rotPt(0.16, 0.72, 0.22),
          rot: [0.15, ry, 0.05],
          scale: [0.28, 0.38, 0.035],
          color: "#d8c7a5",
          emissive: [0.12, 0.1, 0.06],
        });
      }

      // Head + Hair
      this.engine.drawMesh({
        geo: "sphere",
        pos: rotPt(0, 1.24, 0.02),
        scale: [0.3, 0.3, 0.3],
        color: "#c68b67",
      });
      this.engine.drawMesh({
        geo: "sphere",
        pos: rotPt(0, 1.31, -0.02),
        scale: [0.34, 0.28, 0.33],
        color: "#1c1411",
      });
    }

    _drawOwnedItems(time, owned) {
      // 1. Espresso Bar Cart (inside Sanctuary near lounge)
      if (owned.has("espresso_cart")) {
        this.engine.drawMesh({ geo: "box", pos: [-3.35, 0.44, 2.85], scale: [0.85, 0.72, 0.56], color: "#784924" });
        this.engine.drawMesh({ geo: "box", pos: [-3.35, 0.98, 2.85], scale: [0.46, 0.38, 0.36], color: "#cfd8e3", specular: 0.7 });
        this.engine.drawMesh({ geo: "cylinder", pos: [-3.35, 1.02, 2.65], scale: [0.1, 0.14, 0.1], color: "#ffffff" });
        this.engine.drawMesh({
          geo: "sphere",
          pos: [-3.35, 1.25 + ((time * 0.4) % 0.45), 2.65],
          scale: [0.1, 0.1, 0.1],
          color: "#ffffff",
          alpha: 0.45,
        });
      }

      // 2. Golden Bonsai Tree (South-West lawn)
      if (owned.has("bonsai_lantern")) {
        this.engine.drawMesh({ geo: "cylinder", pos: [-2.2, -0.18, 6.1], scale: [0.95, 0.26, 0.95], color: "#2b3240" });
        this.engine.drawMesh({ geo: "cylinder", pos: [-2.2, 0.35, 6.1], rot: [0.12, 0, 0.15], scale: [0.22, 1.0, 0.22], color: "#5e3820" });
        this.engine.drawMesh({ geo: "sphere", pos: [-2.35, 0.98, 6.15], scale: [0.95, 0.52, 0.85], color: "#2b9454" });
        this.engine.drawMesh({ geo: "sphere", pos: [-1.85, 0.78, 5.95], scale: [0.65, 0.38, 0.62], color: "#34ab63" });
        this.engine.drawMesh({
          geo: "sphere",
          pos: [-2.45, 0.78 + Math.sin(time * 2) * 0.03, 6.4],
          scale: [0.18, 0.22, 0.18],
          color: "#f7c948",
          emissive: [0.85, 0.65, 0.15],
        });
      }

      // 3. Holo-Synth Speaker (beside Record Console)
      if (owned.has("holo_speaker")) {
        this.engine.drawMesh({ geo: "box", pos: [-3.45, 1.02, -2.55], scale: [0.36, 0.44, 0.36], color: "#19202e", specular: 0.5 });
        this.engine.drawMesh({ geo: "cylinder", pos: [-3.26, 1.02, -2.55], rot: [0, 0, Math.PI / 2], scale: [0.24, 0.04, 0.24], color: "#57e6ff", emissive: [0.2, 0.75, 0.95] });
        for (let m = 0; m < 3; m++) {
          const lift = (time * 0.6 + m * 0.45) % 1.3;
          this.engine.drawMesh({
            geo: "sphere",
            pos: [-3.35 + Math.sin(time * 2 + m) * 0.15, 1.35 + lift, -2.55 + Math.cos(time * 2 + m) * 0.15],
            scale: [0.1, 0.1, 0.1],
            color: m % 2 === 0 ? "#a78bfa" : "#57e6ff",
            emissive: m % 2 === 0 ? [0.6, 0.4, 0.9] : [0.2, 0.8, 0.95],
            alpha: 1 - lift * 0.65,
          });
        }
      }

      // 4. Meadow Lantern Arch (over pond stepping stones)
      if (owned.has("lantern_arch")) {
        this.engine.drawMesh({ geo: "cylinder", pos: [-3.2, 0.55, 5.5], scale: [0.14, 1.75, 0.14], color: "#6e3824" });
        this.engine.drawMesh({ geo: "cylinder", pos: [-4.2, 0.55, 4.1], scale: [0.14, 1.75, 0.14], color: "#6e3824" });
        this.engine.drawMesh({ geo: "box", pos: [-3.7, 1.45, 4.8], rot: [0, 0.92, 0], scale: [0.22, 0.16, 2.2], color: "#a83232" });
        this.engine.drawMesh({ geo: "sphere", pos: [-3.4, 1.18, 5.2], scale: [0.2, 0.24, 0.2], color: "#ffd166", emissive: [0.95, 0.65, 0.15] });
        this.engine.drawMesh({ geo: "sphere", pos: [-4.0, 1.18, 4.4], scale: [0.2, 0.24, 0.2], color: "#ffd166", emissive: [0.95, 0.65, 0.15] });
      }

      // 5. Deep-Space Star Lens (glowing skyward beam from Observatory telescope)
      if (owned.has("deep_lens")) {
        this.engine.drawMesh({
          geo: "cylinder",
          pos: [-4.7, 3.6, -4.0],
          rot: [-0.65, 0.6, 0],
          scale: [0.11, 6.2, 0.11],
          color: "#57e6ff",
          emissive: [0.3, 0.85, 1.0],
          alpha: 0.42,
        });
      }

      // 6. Constellation Scout Drone (orbits sky constellation)
      if (owned.has("sky_drone")) {
        const da = time * 0.7;
        const dx = Math.cos(da) * 4.2;
        const dz = Math.sin(da) * 4.2;
        const dy = 8.4 + Math.sin(time * 2.4) * 0.35;
        this.engine.drawMesh({ geo: "cylinder", pos: [dx, dy, dz], scale: [0.42, 0.14, 0.42], color: "#d8e4f2", specular: 0.7 });
        this.engine.drawMesh({ geo: "sphere", pos: [dx, dy + 0.08, dz], scale: [0.22, 0.16, 0.22], color: "#57e6ff", emissive: [0.3, 0.9, 1.0] });
      }

      // 7. Starlight Fox Pet (trots near Atlas everywhere!)
      if (owned.has("island_fox")) {
        const targetX = this.avatar.pos[0] - Math.sin(this.avatar.rotY) * 0.85 + 0.45;
        const targetZ = this.avatar.pos[2] - Math.cos(this.avatar.rotY) * 0.85 + 0.35;
        const dx = targetX - this.pet.pos[0];
        const dz = targetZ - this.pet.pos[2];
        const d = Math.hypot(dx, dz);
        if (d > 0.12) {
          this.pet.pos[0] += dx * 0.05;
          this.pet.pos[2] += dz * 0.05;
          this.pet.rotY = Math.atan2(dx, dz);
        }
        const inside = Math.abs(this.pet.pos[0]) <= 4.35 && Math.abs(this.pet.pos[2]) <= 4.35;
        this.pet.pos[1] += ((inside ? 0.0 : -0.32) - this.pet.pos[1]) * 0.12;
        const hop = d > 0.2 ? Math.abs(Math.sin(time * 11)) * 0.07 : Math.sin(time * 3) * 0.02;
        const [fx, fy, fz] = this.pet.pos;
        const ry = this.pet.rotY;
        const fp = (lx, ly, lz) => {
          const c = Math.cos(ry), s = Math.sin(ry);
          return [fx + lx * c + lz * s, fy + ly + hop, fz - lx * s + lz * c];
        };
        this.engine.drawMesh({ geo: "box", pos: fp(0, 0.22, 0), rot: [0, ry, 0], scale: [0.24, 0.2, 0.44], color: "#f97316" });
        this.engine.drawMesh({ geo: "sphere", pos: fp(0, 0.34, 0.22), scale: [0.24, 0.22, 0.24], color: "#fb923c" });
        this.engine.drawMesh({ geo: "cone", pos: fp(-0.08, 0.47, 0.2), scale: [0.07, 0.12, 0.07], color: "#ea580c" });
        this.engine.drawMesh({ geo: "cone", pos: fp(0.08, 0.47, 0.2), scale: [0.07, 0.12, 0.07], color: "#ea580c" });
        this.engine.drawMesh({
          geo: "sphere",
          pos: fp(Math.sin(time * 6) * 0.05, 0.28, -0.28),
          scale: [0.16, 0.14, 0.26],
          color: "#fff7ed",
          emissive: [0.35, 0.25, 0.15],
        });
      }
      if (owned.has("cloud_owl")) {
        const ox = this.avatar.pos[0] + Math.cos(time * 0.8) * 1.25;
        const oz = this.avatar.pos[2] + Math.sin(time * 0.8) * 1.25;
        const oy = (Math.abs(this.avatar.pos[0]) <= 4.35 && Math.abs(this.avatar.pos[2]) <= 4.35 ? 0 : -0.32) + 1.25 + Math.sin(time * 2) * 0.12;
        this.engine.drawMesh({ geo: "sphere", pos: [ox, oy, oz], scale: [0.34, 0.48, 0.28], color: "#dbeafe", emissive: [0.25, 0.35, 0.55] });
        this.engine.drawMesh({ geo: "sphere", pos: [ox, oy + 0.32, oz], scale: [0.28, 0.24, 0.24], color: "#93c5fd", emissive: [0.2, 0.3, 0.5] });
      }
      if (owned.has("lantern_wisp")) {
        const wx = this.avatar.pos[0] + Math.cos(time * 1.4) * 0.9;
        const wz = this.avatar.pos[2] + Math.sin(time * 1.4) * 0.9;
        const wy = this.avatar.pos[1] + 1.1 + Math.sin(time * 3) * 0.18;
        this.engine.drawMesh({ geo: "sphere", pos: [wx, wy, wz], scale: [0.18, 0.24, 0.18], color: "#ffd166", emissive: [1.0, 0.7, 0.2] });
      }
    }
  }

  global.SanctuaryWorld = SanctuaryWorld;
})(window);
