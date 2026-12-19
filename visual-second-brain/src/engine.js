(function (global) {
  const Vec3 = {
    create(x = 0, y = 0, z = 0) {
      return new Float32Array([x, y, z]);
    },
    sub(a, b, out = new Float32Array(3)) {
      out[0] = a[0] - b[0];
      out[1] = a[1] - b[1];
      out[2] = a[2] - b[2];
      return out;
    },
    cross(a, b, out = new Float32Array(3)) {
      const ax = a[0], ay = a[1], az = a[2];
      const bx = b[0], by = b[1], bz = b[2];
      out[0] = ay * bz - az * by;
      out[1] = az * bx - ax * bz;
      out[2] = ax * by - ay * bx;
      return out;
    },
    dot(a, b) {
      return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    },
    normalize(a, out = new Float32Array(3)) {
      const len = Math.hypot(a[0], a[1], a[2]) || 1;
      out[0] = a[0] / len;
      out[1] = a[1] / len;
      out[2] = a[2] / len;
      return out;
    },
  };

  const Mat4 = {
    identity(out = new Float32Array(16)) {
      out.fill(0);
      out[0] = out[5] = out[10] = out[15] = 1;
      return out;
    },
    multiply(a, b, out = new Float32Array(16)) {
      const r = out === a || out === b ? new Float32Array(16) : out;
      for (let c = 0; c < 4; c++) {
        for (let row = 0; row < 4; row++) {
          r[c * 4 + row] =
            a[0 * 4 + row] * b[c * 4 + 0] +
            a[1 * 4 + row] * b[c * 4 + 1] +
            a[2 * 4 + row] * b[c * 4 + 2] +
            a[3 * 4 + row] * b[c * 4 + 3];
        }
      }
      if (r !== out) out.set(r);
      return out;
    },
    perspective(fovRad, aspect, near, far, out = new Float32Array(16)) {
      const f = 1 / Math.tan(fovRad / 2);
      const nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) * nf;
      out[11] = -1;
      out[14] = 2 * far * near * nf;
      return out;
    },
    lookAt(eye, target, up, out = new Float32Array(16)) {
      const z = Vec3.normalize(Vec3.sub(eye, target));
      const x = Vec3.normalize(Vec3.cross(up, z));
      const y = Vec3.cross(z, x);
      out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
      out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
      out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
      out[12] = -Vec3.dot(x, eye);
      out[13] = -Vec3.dot(y, eye);
      out[14] = -Vec3.dot(z, eye);
      out[15] = 1;
      return out;
    },
    compose(pos, rotEuler, scale, out = new Float32Array(16)) {
      const [rx, ry, rz] = rotEuler;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const cz = Math.cos(rz), sz = Math.sin(rz);

      const m00 = cy * cz;
      const m01 = cy * sz;
      const m02 = -sy;

      const m10 = sx * sy * cz - cx * sz;
      const m11 = sx * sy * sz + cx * cz;
      const m12 = sx * cy;

      const m20 = cx * sy * cz + sx * sz;
      const m21 = cx * sy * sz - sx * cz;
      const m22 = cx * cy;

      out[0] = m00 * scale[0]; out[1] = m01 * scale[0]; out[2] = m02 * scale[0]; out[3] = 0;
      out[4] = m10 * scale[1]; out[5] = m11 * scale[1]; out[6] = m12 * scale[1]; out[7] = 0;
      out[8] = m20 * scale[2]; out[9] = m21 * scale[2]; out[10] = m22 * scale[2]; out[11] = 0;
      out[12] = pos[0]; out[13] = pos[1]; out[14] = pos[2]; out[15] = 1;
      return out;
    },
    invert(a, out = new Float32Array(16)) {
      const b = new Float32Array(16);
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

      const b00 = a00 * a11 - a01 * a10;
      const b01 = a00 * a12 - a02 * a10;
      const b02 = a00 * a13 - a03 * a10;
      const b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11;
      const b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30;
      const b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30;
      const b09 = a21 * a32 - a22 * a31;
      const b10 = a21 * a33 - a23 * a31;
      const b11 = a22 * a33 - a23 * a32;

      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return null;
      det = 1.0 / det;

      b[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
      b[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      b[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
      b[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      b[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
      b[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      b[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
      b[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      b[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
      b[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      b[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
      b[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      b[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
      b[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      b[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
      b[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      out.set(b);
      return out;
    },
  };

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255,
    ];
  }

  function compileShader(gl, type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("Shader compile error: " + info);
    }
    return shader;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(prog));
    }
    return prog;
  }

  // Geometry builders (pos3 + normal3 + uv2)
  function createBoxGeometry() {
    const faces = [
      // +Z
      { n: [0, 0, 1], v: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
      // -Z
      { n: [0, 0, -1], v: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
      // +X
      { n: [1, 0, 0], v: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
      // -X
      { n: [-1, 0, 0], v: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
      // +Y
      { n: [0, 1, 0], v: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
      // -Y
      { n: [0, -1, 0], v: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] },
    ];
    const verts = [];
    const idx = [];
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      f.v.forEach((p, vi) => {
        verts.push(p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], uvs[vi][0], uvs[vi][1]);
      });
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  function createSphereGeometry(latBands = 16, lonBands = 24) {
    const verts = [];
    const idx = [];
    for (let lat = 0; lat <= latBands; lat++) {
      const theta = (lat * Math.PI) / latBands;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let lon = 0; lon <= lonBands; lon++) {
        const phi = (lon * 2 * Math.PI) / lonBands;
        const x = Math.cos(phi) * sinT;
        const y = cosT;
        const z = Math.sin(phi) * sinT;
        verts.push(x * 0.5, y * 0.5, z * 0.5, x, y, z, lon / lonBands, lat / latBands);
      }
    }
    for (let lat = 0; lat < latBands; lat++) {
      for (let lon = 0; lon < lonBands; lon++) {
        const a = lat * (lonBands + 1) + lon;
        const b = a + lonBands + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  function createCylinderGeometry(segments = 20, topRadius = 0.5, bottomRadius = 0.5) {
    const verts = [];
    const idx = [];
    // Side
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      verts.push(c * topRadius, 0.5, s * topRadius, c, 0, s, i / segments, 1);
      verts.push(c * bottomRadius, -0.5, s * bottomRadius, c, 0, s, i / segments, 0);
    }
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    // Top cap
    const topCenter = verts.length / 8;
    verts.push(0, 0.5, 0, 0, 1, 0, 0.5, 0.5);
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      verts.push(c * topRadius, 0.5, s * topRadius, 0, 1, 0, 0.5 + c * 0.5, 0.5 + s * 0.5);
    }
    for (let i = 0; i < segments; i++) {
      idx.push(topCenter, topCenter + 1 + i, topCenter + 2 + i);
    }
    // Bottom cap
    const botCenter = verts.length / 8;
    verts.push(0, -0.5, 0, 0, -1, 0, 0.5, 0.5);
    for (let i = 0; i <= segments; i++) {
      const t = (i / segments) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      verts.push(c * bottomRadius, -0.5, s * bottomRadius, 0, -1, 0, 0.5 + c * 0.5, 0.5 + s * 0.5);
    }
    for (let i = 0; i < segments; i++) {
      idx.push(botCenter, botCenter + 2 + i, botCenter + 1 + i);
    }
    return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
  }

  function createPlaneGeometry() {
    const verts = new Float32Array([
      -0.5, 0, 0.5, 0, 1, 0, 0, 0,
       0.5, 0, 0.5, 0, 1, 0, 1, 0,
       0.5, 0, -0.5, 0, 1, 0, 1, 1,
      -0.5, 0, -0.5, 0, 1, 0, 0, 1,
    ]);
    const idx = new Uint16Array([0, 1, 2, 0, 2, 3]);
    return { vertices: verts, indices: idx };
  }

  // Procedural Canvas Textures
  function makeTextureFromCanvas(gl, canvas, repeat = true) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return tex;
  }

  function createChevronWoodTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#8a562c";
    ctx.fillRect(0, 0, 512, 512);

    const cols = 8;
    const colW = 512 / cols;
    const stepH = 32;
    const tones = ["#965e31", "#7e4b24", "#a36939", "#724320", "#8e582c"];

    for (let col = 0; col < cols; col++) {
      const x = col * colW;
      const dir = col % 2 === 0 ? 1 : -1;
      for (let row = -2; row < 20; row++) {
        const y = row * stepH;
        ctx.fillStyle = tones[(col * 3 + row + 10) % tones.length];
        ctx.beginPath();
        if (dir === 1) {
          ctx.moveTo(x, y);
          ctx.lineTo(x + colW, y + stepH);
          ctx.lineTo(x + colW, y + stepH * 2);
          ctx.lineTo(x, y + stepH);
        } else {
          ctx.moveTo(x, y + stepH);
          ctx.lineTo(x + colW, y);
          ctx.lineTo(x + colW, y + stepH);
          ctx.lineTo(x, y + stepH * 2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(38, 20, 8, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    return makeTextureFromCanvas(gl, c, true);
  }

  function createKilimRugTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6e1b20";
    ctx.fillRect(0, 0, 256, 256);

    // Cream border
    ctx.strokeStyle = "#e8dcc8";
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 228, 228);

    // Navy inner border
    ctx.strokeStyle = "#1b2e4b";
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, 200, 200);

    // Geometric diamonds
    ctx.fillStyle = "#d99b38";
    for (let y = 64; y <= 192; y += 64) {
      for (let x = 64; x <= 192; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y - 22);
        ctx.lineTo(x + 22, y);
        ctx.lineTo(x, y + 22);
        ctx.lineTo(x - 22, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#2b6b78";
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#d99b38";
      }
    }
    return makeTextureFromCanvas(gl, c, false);
  }

  function createCircleArtTexture(gl, bg, outer, inner) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(64, 80, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(64, 80, 18, 0, Math.PI * 2);
    ctx.fill();
    return makeTextureFromCanvas(gl, c, false);
  }

  function createMonitorTexture(gl) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 256, 160);
    grad.addColorStop(0, "#0b2238");
    grad.addColorStop(1, "#0d4a6b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 160);

    ctx.strokeStyle = "rgba(87, 230, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(80, 75, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#57e6ff";
    ctx.beginPath();
    ctx.arc(80, 75, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(130, 46 + i * 20, 90 - i * 12, 6);
    }
    return makeTextureFromCanvas(gl, c, false);
  }

  const SCENE_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNormal;
    layout(location = 2) in vec2 aUv;

    uniform mat4 uModel;
    uniform mat4 uViewProj;
    uniform mat3 uNormalMat;
    uniform vec2 uUvScale;

    out vec3 vWorldPos;
    out vec3 vNormal;
    out vec2 vUv;

    void main() {
      vec4 world = uModel * vec4(aPos, 1.0);
      vWorldPos = world.xyz;
      vNormal = normalize(uNormalMat * aNormal);
      vUv = aUv * uUvScale;
      gl_Position = uViewProj * world;
    }
  `;

  const SCENE_FS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNormal;
    in vec2 vUv;

    uniform vec3 uColor;
    uniform vec3 uEmissive;
    uniform float uAlpha;
    uniform float uSpecular;
    uniform vec3 uCamPos;
    uniform int uUseTex;
    uniform sampler2D uTex;

    uniform vec3 uPointPos[3];
    uniform vec3 uPointColor[3];
    uniform float uPointRadius[3];

    out vec4 outColor;

    void main() {
      vec3 base = uColor;
      if (uUseTex == 1) {
        base *= texture(uTex, vUv).rgb;
      }

      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorldPos);

      // Soft ambient + cool overhead rim
      vec3 ambient = base * vec3(0.24, 0.25, 0.30);
      vec3 sunDir = normalize(vec3(-0.35, 0.85, 0.42));
      float ndl = max(dot(N, sunDir), 0.0);
      vec3 lit = ambient + base * ndl * vec3(0.45, 0.46, 0.52);

      // Warm/cyan sanctuary point lights
      for (int i = 0; i < 3; i++) {
        vec3 Lvec = uPointPos[i] - vWorldPos;
        float dist = length(Lvec);
        vec3 L = Lvec / max(dist, 0.001);
        float atten = clamp(1.0 - dist / uPointRadius[i], 0.0, 1.0);
        atten = atten * atten;
        float diff = max(dot(N, L), 0.0);
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 28.0) * uSpecular;
        lit += (base * diff + vec3(spec)) * uPointColor[i] * atten;
      }

      lit += uEmissive;

      // Subtle void depth fade
      float camDist = length(uCamPos - vWorldPos);
      float fog = smoothstep(32.0, 68.0, camDist);
      vec3 voidCol = vec3(0.02, 0.027, 0.047);
      vec3 finalCol = mix(lit, voidCol, fog);

      outColor = vec4(finalCol, uAlpha);
    }
  `;

  const LINE_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec4 aColor;
    uniform mat4 uViewProj;
    out vec4 vColor;
    void main() {
      vColor = aColor;
      gl_Position = uViewProj * vec4(aPos, 1.0);
    }
  `;

  const LINE_FS = `#version 300 es
    precision highp float;
    in vec4 vColor;
    out vec4 outColor;
    void main() {
      outColor = vColor;
    }
  `;

  class WorldEngine {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
      if (!gl) throw new Error("WebGL2 is required to render the 3D world.");
      this.gl = gl;

      this.sceneProg = createProgram(gl, SCENE_VS, SCENE_FS);
      this.lineProg = createProgram(gl, LINE_VS, LINE_FS);

      this.geometries = {
        box: this._uploadGeometry(createBoxGeometry()),
        sphere: this._uploadGeometry(createSphereGeometry(16, 24)),
        cylinder: this._uploadGeometry(createCylinderGeometry(20, 0.5, 0.5)),
        cone: this._uploadGeometry(createCylinderGeometry(16, 0.04, 0.5)),
        plane: this._uploadGeometry(createPlaneGeometry()),
      };

      this.textures = {
        chevronWood: createChevronWoodTexture(gl),
        kilimRug: createKilimRugTexture(gl),
        artWarm: createCircleArtTexture(gl, "#f4f2ee", "#e63946", "#f7c948"),
        artCool: createCircleArtTexture(gl, "#f4f2ee", "#72d6ff", "#4aa9e8"),
        monitor: createMonitorTexture(gl),
      };

      // Dynamic line buffer
      this.lineVao = gl.createVertexArray();
      this.lineVbo = gl.createBuffer();
      gl.bindVertexArray(this.lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVbo);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);

      // Uniform cache
      this.uScene = {
        uModel: gl.getUniformLocation(this.sceneProg, "uModel"),
        uViewProj: gl.getUniformLocation(this.sceneProg, "uViewProj"),
        uNormalMat: gl.getUniformLocation(this.sceneProg, "uNormalMat"),
        uUvScale: gl.getUniformLocation(this.sceneProg, "uUvScale"),
        uColor: gl.getUniformLocation(this.sceneProg, "uColor"),
        uEmissive: gl.getUniformLocation(this.sceneProg, "uEmissive"),
        uAlpha: gl.getUniformLocation(this.sceneProg, "uAlpha"),
        uSpecular: gl.getUniformLocation(this.sceneProg, "uSpecular"),
        uCamPos: gl.getUniformLocation(this.sceneProg, "uCamPos"),
        uUseTex: gl.getUniformLocation(this.sceneProg, "uUseTex"),
        uTex: gl.getUniformLocation(this.sceneProg, "uTex"),
        pointPos: [0, 1, 2].map((i) => gl.getUniformLocation(this.sceneProg, `uPointPos[${i}]`)),
        pointCol: [0, 1, 2].map((i) => gl.getUniformLocation(this.sceneProg, `uPointColor[${i}]`)),
        pointRad: [0, 1, 2].map((i) => gl.getUniformLocation(this.sceneProg, `uPointRadius[${i}]`)),
      };
      this.uLineViewProj = gl.getUniformLocation(this.lineProg, "uViewProj");

      this.viewProj = Mat4.identity();
      this.invViewProj = Mat4.identity();
      this.camPos = [0, 5, 10];
    }

    _uploadGeometry(geo) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      const vbo = gl.createBuffer();
      const ibo = gl.createBuffer();

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, geo.vertices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

      const stride = 8 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 24);
      gl.bindVertexArray(null);

      return { vao, count: geo.indices.length };
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(this.canvas.clientWidth * dpr);
      const h = Math.floor(this.canvas.clientHeight * dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    beginFrame(camPos, target, lights) {
      const gl = this.gl;
      this.resize();
      gl.clearColor(0.02, 0.027, 0.047, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      const aspect = this.canvas.width / Math.max(1, this.canvas.height);
      const proj = Mat4.perspective((48 * Math.PI) / 180, aspect, 0.1, 140);
      const view = Mat4.lookAt(camPos, target, [0, 1, 0]);
      Mat4.multiply(proj, view, this.viewProj);
      Mat4.invert(this.viewProj, this.invViewProj);
      this.camPos = camPos;

      gl.useProgram(this.sceneProg);
      gl.uniformMatrix4fv(this.uScene.uViewProj, false, this.viewProj);
      gl.uniform3fv(this.uScene.uCamPos, camPos);
      gl.uniform1i(this.uScene.uTex, 0);

      for (let i = 0; i < 3; i++) {
        const L = lights[i];
        gl.uniform3fv(this.uScene.pointPos[i], L.pos);
        gl.uniform3fv(this.uScene.pointCol[i], L.color);
        gl.uniform1f(this.uScene.pointRad[i], L.radius);
      }
    }

    drawMesh(item) {
      const gl = this.gl;
      const geo = this.geometries[item.geo || "box"];
      const model = Mat4.compose(
        item.pos || [0, 0, 0],
        item.rot || [0, 0, 0],
        item.scale || [1, 1, 1]
      );

      // Normal matrix (top-left 3x3 inverse transpose; uniform-friendly approximation via Mat4.invert)
      const inv = Mat4.invert(model) || Mat4.identity();
      const normalMat = new Float32Array([
        inv[0], inv[4], inv[8],
        inv[1], inv[5], inv[9],
        inv[2], inv[6], inv[10],
      ]);

      gl.uniformMatrix4fv(this.uScene.uModel, false, model);
      gl.uniformMatrix3fv(this.uScene.uNormalMat, false, normalMat);
      gl.uniform2fv(this.uScene.uUvScale, item.uvScale || [1, 1]);

      const col = typeof item.color === "string" ? hexToRgb(item.color) : item.color || [1, 1, 1];
      const em = typeof item.emissive === "string" ? hexToRgb(item.emissive) : item.emissive || [0, 0, 0];
      gl.uniform3fv(this.uScene.uColor, col);
      gl.uniform3fv(this.uScene.uEmissive, em);
      gl.uniform1f(this.uScene.uAlpha, item.alpha !== undefined ? item.alpha : 1.0);
      gl.uniform1f(this.uScene.uSpecular, item.specular !== undefined ? item.specular : 0.18);

      if (item.tex && this.textures[item.tex]) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.textures[item.tex]);
        gl.uniform1i(this.uScene.uUseTex, 1);
      } else {
        gl.uniform1i(this.uScene.uUseTex, 0);
      }

      gl.bindVertexArray(geo.vao);
      gl.drawElements(gl.TRIANGLES, geo.count, gl.UNSIGNED_SHORT, 0);
    }

    drawLines(lineData, depthWrite = false) {
      if (!lineData.length) return;
      const gl = this.gl;
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(this.uLineViewProj, false, this.viewProj);
      if (!depthWrite) gl.depthMask(false);

      gl.bindVertexArray(this.lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineVbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineData), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.LINES, 0, lineData.length / 7);

      if (!depthWrite) gl.depthMask(true);
      gl.useProgram(this.sceneProg);
    }

    projectToScreen(pos) {
      const m = this.viewProj;
      const x = pos[0], y = pos[1], z = pos[2];
      const cx = m[0] * x + m[4] * y + m[8] * z + m[12];
      const cy = m[1] * x + m[5] * y + m[9] * z + m[13];
      const cz = m[2] * x + m[6] * y + m[10] * z + m[14];
      const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw <= 0.05) return null;
      const ndcX = cx / cw;
      const ndcY = cy / cw;
      const ndcZ = cz / cw;
      if (ndcZ < -1 || ndcZ > 1) return null;
      return {
        x: (ndcX * 0.5 + 0.5) * this.canvas.clientWidth,
        y: (-ndcY * 0.5 + 0.5) * this.canvas.clientHeight,
        depth: cw,
      };
    }

    pickSphere(clientX, clientY, spheres) {
      const rect = this.canvas.getBoundingClientRect();
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);

      const unproject = (nx, ny, nz) => {
        const m = this.invViewProj;
        const x = m[0] * nx + m[4] * ny + m[8] * nz + m[12];
        const y = m[1] * nx + m[5] * ny + m[9] * nz + m[13];
        const z = m[2] * nx + m[6] * ny + m[10] * nz + m[14];
        const w = m[3] * nx + m[7] * ny + m[11] * nz + m[15];
        return [x / w, y / w, z / w];
      };

      const pNear = unproject(ndcX, ndcY, -1);
      const pFar = unproject(ndcX, ndcY, 1);
      const dir = Vec3.normalize(Vec3.sub(pFar, pNear));

      let best = null;
      let bestT = Infinity;
      for (const s of spheres) {
        const oc = Vec3.sub(pNear, s.pos);
        const b = Vec3.dot(oc, dir);
        const c = Vec3.dot(oc, oc) - s.pickRadius * s.pickRadius;
        const disc = b * b - c;
        if (disc >= 0) {
          const t = -b - Math.sqrt(disc);
          if (t > 0 && t < bestT) {
            bestT = t;
            best = s;
          }
        }
      }
      return best;
    }
  }

  global.WorldEngine = {
    Engine: WorldEngine,
    hexToRgb,
  };
})(window);
