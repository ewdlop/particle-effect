(function (global) {
  const MAX_PARTICLES = 24000;
  const SHAPES = { circle: 0, spark: 1, smoke: 2, star: 3, ring: 4 };

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error(log || "Shader compile failed");
    }
    return sh;
  }

  function program(gl, vsSrc, fsSrc) {
    const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || "Program link failed");
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    const uniforms = {};
    const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(prog, i);
      uniforms[info.name] = gl.getUniformLocation(prog, info.name);
    }
    return { prog, uniforms };
  }

  function createTex(gl, w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  function createFbo(gl, w, h) {
    const tex = createTex(gl, w, h);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, w, h };
  }

  function hexToRgb(hex) {
    const n = hex.replace("#", "");
    const v = parseInt(n.length === 3 ? n.split("").map((c) => c + c).join("") : n, 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function noise2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  class ParticleLayer {
    constructor(cfg) {
      this.max = Math.min(cfg.maxParticles || 4000, 8000);
      this.count = 0;
      this.acc = 0;
      this.x = new Float32Array(this.max);
      this.y = new Float32Array(this.max);
      this.vx = new Float32Array(this.max);
      this.vy = new Float32Array(this.max);
      this.life = new Float32Array(this.max);
      this.maxLife = new Float32Array(this.max);
      this.size0 = new Float32Array(this.max);
      this.size1 = new Float32Array(this.max);
      this.rot = new Float32Array(this.max);
      this.rotSpeed = new Float32Array(this.max);
      this.r0 = new Float32Array(this.max);
      this.g0 = new Float32Array(this.max);
      this.b0 = new Float32Array(this.max);
      this.a0 = new Float32Array(this.max);
      this.r1 = new Float32Array(this.max);
      this.g1 = new Float32Array(this.max);
      this.b1 = new Float32Array(this.max);
      this.a1 = new Float32Array(this.max);
      this.cfg = cfg;
    }

    emitOne(w, h, burst, origin) {
      if (this.count >= this.max) return;
      const c = this.cfg;
      const i = this.count++;
      const cx = origin ? origin.x : (c.x ?? 0.5) * w;
      const cy = origin ? origin.y : (c.y ?? 0.5) * h;
      const spread = (c.emitterSize ?? 0.04) * Math.min(w, h);
      let px = cx;
      let py = cy;
      if (c.emitter === "circle") {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * spread;
        px += Math.cos(a) * r;
        py += Math.sin(a) * r;
      } else if (c.emitter === "box") {
        px += rand(-spread, spread);
        py += rand(-spread * 0.4, spread * 0.4);
      } else if (c.emitter === "line") {
        px += rand(-spread * 3.2, spread * 3.2);
      } else if (c.emitter === "top") {
        px = Math.random() * w;
        py = -10;
      } else if (c.emitter === "bottom") {
        px = cx + rand(-spread * 2, spread * 2);
        py = h + 8;
      }

      const dir = ((c.direction ?? -90) * Math.PI) / 180;
      const cone = ((c.spread ?? 25) * Math.PI) / 180;
      const ang = dir + rand(-cone, cone);
      const motion = Math.max(0.75, Math.min(w, h) / 720);
      const spd = (c.speed ?? 80) * motion * rand(1 - (c.speedVar ?? 0.3), 1 + (c.speedVar ?? 0.3)) * (burst ? 1.8 : 1);
      this.x[i] = px;
      this.y[i] = py;
      this.vx[i] = Math.cos(ang) * spd;
      this.vy[i] = Math.sin(ang) * spd;
      const life = (c.lifetime ?? 1.6) * rand(1 - (c.lifeVar ?? 0.25), 1 + (c.lifeVar ?? 0.25));
      this.life[i] = life;
      this.maxLife[i] = life;
      this.size0[i] = (c.sizeStart ?? 10) * rand(0.75, 1.2);
      this.size1[i] = c.sizeEnd ?? 2;
      this.rot[i] = Math.random() * Math.PI * 2;
      this.rotSpeed[i] = rand(-2.4, 2.4);
      const c0 = hexToRgb(c.colorStart || "#ffffff");
      const c1 = hexToRgb(c.colorEnd || "#4488ff");
      this.r0[i] = c0[0]; this.g0[i] = c0[1]; this.b0[i] = c0[2]; this.a0[i] = c.alphaStart ?? 1;
      this.r1[i] = c1[0]; this.g1[i] = c1[1]; this.b1[i] = c1[2]; this.a1[i] = c.alphaEnd ?? 0;
    }

    kill(i) {
      const last = --this.count;
      if (i === last) return;
      const keys = ["x","y","vx","vy","life","maxLife","size0","size1","rot","rotSpeed","r0","g0","b0","a0","r1","g1","b1","a1"];
      for (const k of keys) this[k][i] = this[k][last];
    }

    burst(n, w, h, origin) {
      for (let i = 0; i < n; i++) this.emitOne(w, h, true, origin);
    }

    update(dt, w, h, mouse, time) {
      const c = this.cfg;
      if (c.emit !== false) {
        this.acc += (c.rate ?? 80) * dt;
        while (this.acc >= 1) {
          this.acc -= 1;
          this.emitOne(w, h, false);
        }
      }
      const motion = Math.max(0.75, Math.min(w, h) / 720);
      const gx = (c.gravityX ?? 0) * motion;
      const gy = (c.gravityY ?? 40) * motion;
      const drag = Math.max(0, 1 - (c.drag ?? 0.4) * dt);
      const turb = c.turbulence ?? 0;
      const attract = c.attract ?? 0;
      for (let i = this.count - 1; i >= 0; i--) {
        this.life[i] -= dt;
        if (this.life[i] <= 0) {
          this.kill(i);
          continue;
        }
        if (turb) {
          const n = noise2(this.x[i] * 0.01 + time, this.y[i] * 0.01);
          const m = noise2(this.y[i] * 0.012 - time, this.x[i] * 0.008);
          this.vx[i] += (n - 0.5) * turb * 80 * dt;
          this.vy[i] += (m - 0.5) * turb * 80 * dt;
        }
        if (attract && mouse.inside) {
          const dx = mouse.x - this.x[i];
          const dy = mouse.y - this.y[i];
          const d2 = dx * dx + dy * dy + 80;
          const f = (attract * 18000) / d2;
          this.vx[i] += dx * f * dt;
          this.vy[i] += dy * f * dt;
        }
        this.vx[i] = (this.vx[i] + gx * dt) * drag;
        this.vy[i] = (this.vy[i] + gy * dt) * drag;
        this.x[i] += this.vx[i] * dt;
        this.y[i] += this.vy[i] * dt;
        this.rot[i] += this.rotSpeed[i] * dt;
      }
    }

    write(buffer, offset, opacity, scale) {
      const shape = SHAPES[this.cfg.shape] ?? 0;
      const s = scale || 1;
      let o = offset;
      for (let i = 0; i < this.count; i++) {
        const t = 1 - this.life[i] / this.maxLife[i];
        const size = (this.size0[i] + (this.size1[i] - this.size0[i]) * t) * s;
        buffer[o++] = this.x[i];
        buffer[o++] = this.y[i];
        buffer[o++] = size;
        buffer[o++] = this.rot[i];
        buffer[o++] = this.r0[i] + (this.r1[i] - this.r0[i]) * t;
        buffer[o++] = this.g0[i] + (this.g1[i] - this.g0[i]) * t;
        buffer[o++] = this.b0[i] + (this.b1[i] - this.b0[i]) * t;
        buffer[o++] = (this.a0[i] + (this.a1[i] - this.a0[i]) * t) * opacity;
        buffer[o++] = shape;
        buffer[o++] = t;
      }
      return o;
    }
  }

  class VFXEngine {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext("webgl2", {
        antialias: false,
        alpha: true,
        preserveDrawingBuffer: true,
        premultipliedAlpha: false
      });
      if (!gl) throw new Error("此瀏覽器不支援 WebGL2");
      this.gl = gl;
      this.S = global.VFXShaders;
      this.progs = {
        bg: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_BG),
        particle: program(gl, this.S.VERT_PARTICLE, this.S.FRAG_PARTICLE),
        aurora: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_AURORA),
        portal: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_PORTAL),
        lightning: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_LIGHTNING),
        nebula: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_NEBULA),
        shockwave: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_SHOCKWAVE),
        beam: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_BEAM),
        sigil: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_SIGIL),
        bright: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_BRIGHT),
        blur: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_BLUR),
        composite: program(gl, this.S.VERT_FULLSCREEN, this.S.FRAG_COMPOSITE)
      };
      this.instanceStride = 10;
      this.instanceData = new Float32Array(MAX_PARTICLES * this.instanceStride);
      this.particleLayers = new Map();
      this.mouse = { x: 0, y: 0, inside: false, down: false };
      this.time = 0;
      this.fps = 0;
      this.particleCount = 0;
      this._frames = 0;
      this._fpsTime = 0;
      this._initParticleBuffers();
      this.resize();
    }

    _initParticleBuffers() {
      const gl = this.gl;
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      this.instBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.instanceData.byteLength, gl.DYNAMIC_DRAW);
      const stride = this.instanceStride * 4;
      const attrs = [
        [1, 2, 0],
        [2, 1, 8],
        [3, 1, 12],
        [4, 4, 16],
        [5, 1, 32],
        [6, 1, 36]
      ];
      for (const [loc, size, offset] of attrs) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
        gl.vertexAttribDivisor(loc, 1);
      }
      gl.bindVertexArray(null);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(1, rect.width || this.canvas.clientWidth || 1);
      const cssH = Math.max(1, rect.height || this.canvas.clientHeight || 1);
      const w = Math.max(1, Math.min(4096, Math.floor(cssW * dpr)));
      const h = Math.max(1, Math.min(4096, Math.floor(cssH * dpr)));
      if (this.canvas.width === w && this.canvas.height === h && this.scene) return;
      this.canvas.width = w;
      this.canvas.height = h;
      this.width = w;
      this.height = h;
      const gl = this.gl;
      this.scene = createFbo(gl, w, h);
      const bw = Math.max(1, w >> 1);
      const bh = Math.max(1, h >> 1);
      this.bloomA = createFbo(gl, bw, bh);
      this.bloomB = createFbo(gl, bw, bh);
    }

    syncLayers(layers) {
      const keep = new Set();
      for (const layer of layers) {
        if (layer.kind !== "particles") continue;
        keep.add(layer.id);
        let sim = this.particleLayers.get(layer.id);
        if (!sim || sim.max !== Math.min(layer.params.maxParticles || 4000, 8000)) {
          sim = new ParticleLayer(layer.params);
          this.particleLayers.set(layer.id, sim);
        } else {
          sim.cfg = layer.params;
        }
      }
      for (const id of [...this.particleLayers.keys()]) {
        if (!keep.has(id)) this.particleLayers.delete(id);
      }
    }

    resetParticles() {
      for (const sim of this.particleLayers.values()) {
        sim.count = 0;
        sim.acc = 0;
      }
    }

    burstAt(x, y, layers) {
      for (const layer of layers) {
        if (!layer.visible || layer.kind !== "particles") continue;
        if (layer.params.clickBurst === false) continue;
        const sim = this.particleLayers.get(layer.id);
        if (!sim) continue;
        sim.burst(layer.params.burst ?? 36, this.width, this.height, { x, y });
      }
    }

    seek(time, layers, scene) {
      this.resetParticles();
      this.time = 0;
      const dt = 1 / 30;
      const steps = Math.max(0, Math.round(time / dt));
      for (let i = 0; i < steps; i++) this.update(dt, layers, true);
      this.time = time;
      this.render(layers, scene);
    }

    _drawFullscreen(progObj, setup) {
      const gl = this.gl;
      gl.useProgram(progObj.prog);
      setup(progObj.uniforms);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    _bindTex(unit, tex, loc) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc, unit);
    }

    update(dt, layers, playing) {
      this.resize();
      if (playing) this.time += dt;
      const w = this.width;
      const h = this.height;
      let total = 0;
      for (const layer of layers) {
        if (playing && layer.visible && layer.params && layer.params.followMouse && this.mouse.inside && layer.params.x != null) {
          layer.params.x = this.mouse.x / Math.max(1, w);
          layer.params.y = this.mouse.y / Math.max(1, h);
        }
        if (layer.kind !== "particles") continue;
        const sim = this.particleLayers.get(layer.id);
        if (!sim) continue;
        if (playing && layer.visible) {
          sim.update(dt, w, h, this.mouse, this.time);
        }
        total += sim.count;
      }
      this.particleCount = total;
    }

    render(layers, scene) {
      const gl = this.gl;
      const w = this.width;
      const h = this.height;
      gl.viewport(0, 0, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fb);
      gl.disable(gl.BLEND);
      const bg = hexToRgb(scene.transparent ? "#000000" : (scene.bg || "#05060c"));
      this._drawFullscreen(this.progs.bg, (u) => {
        gl.uniform3f(u.uBg, bg[0], bg[1], bg[2]);
        gl.uniform1f(u.uGrid, !scene.transparent && scene.grid ? 1 : 0);
        gl.uniform2f(u.uRes, w, h);
      });

      gl.enable(gl.BLEND);
      const solo = layers.find((l) => l.solo);
      for (const layer of layers) {
        if (!layer.visible) continue;
        if (solo && layer.id !== solo.id) continue;
        const opacity = layer.opacity ?? 1;
        if (layer.kind === "particles") {
          this._drawParticles(layer, opacity);
        } else {
          this._drawShaderLayer(layer, opacity);
        }
      }

      this._post(scene.post || {}, !!scene.transparent);
    }

    _drawParticles(layer, opacity) {
      const gl = this.gl;
      const sim = this.particleLayers.get(layer.id);
      if (!sim || sim.count === 0) return;
      const scale = Math.max(0.75, Math.min(this.width, this.height) / 720);
      const written = sim.write(this.instanceData, 0, opacity, scale);
      const count = sim.count;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.instanceData.subarray(0, written));
      const additive = (layer.params.blend || "additive") === "additive";
      if (additive) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const p = this.progs.particle;
      gl.useProgram(p.prog);
      gl.uniform2f(p.uniforms.uRes, this.width, this.height);
      gl.bindVertexArray(this.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.bindVertexArray(null);
    }

    _drawShaderLayer(layer, opacity) {
      const gl = this.gl;
      const p = layer.params;
      const additive = (p.blend || "additive") === "additive";
      if (additive) gl.blendFunc(gl.ONE, gl.ONE);
      else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const res = [this.width, this.height];
      const t = this.time;
      if (layer.type === "aurora") {
        const a = hexToRgb(p.colorA || "#39ffd0");
        const b = hexToRgb(p.colorB || "#6a5cff");
        this._drawFullscreen(this.progs.aurora, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uSpeed, p.speed ?? 0.6);
          gl.uniform1f(u.uScale, p.scale ?? 2.4);
          gl.uniform3f(u.uColorA, a[0], a[1], a[2]);
          gl.uniform3f(u.uColorB, b[0], b[1], b[2]);
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      } else if (layer.type === "portal") {
        const a = hexToRgb(p.colorA || "#7af0ff");
        const b = hexToRgb(p.colorB || "#b48cff");
        this._drawFullscreen(this.progs.portal, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uRadius, p.radius ?? 0.28);
          gl.uniform1f(u.uSpin, p.spin ?? 0.8);
          gl.uniform3f(u.uColorA, a[0], a[1], a[2]);
          gl.uniform3f(u.uColorB, b[0], b[1], b[2]);
          gl.uniform2f(u.uCenter, p.x ?? 0.5, 1 - (p.y ?? 0.5));
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      } else if (layer.type === "lightning") {
        const c = hexToRgb(p.color || "#b9e7ff");
        this._drawFullscreen(this.progs.lightning, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uIntensity, p.intensity ?? 1.2);
          gl.uniform1f(u.uBranches, p.branches ?? 2);
          gl.uniform3f(u.uColor, c[0], c[1], c[2]);
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      } else if (layer.type === "nebula") {
        const a = hexToRgb(p.colorA || "#3a1d6e");
        const b = hexToRgb(p.colorB || "#ff6ad5");
        this._drawFullscreen(this.progs.nebula, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uScale, p.scale ?? 3.2);
          gl.uniform1f(u.uSpeed, p.speed ?? 0.35);
          gl.uniform3f(u.uColorA, a[0], a[1], a[2]);
          gl.uniform3f(u.uColorB, b[0], b[1], b[2]);
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      } else if (layer.type === "shockwave") {
        const c = hexToRgb(p.color || "#9be7ff");
        this._drawFullscreen(this.progs.shockwave, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uSpeed, p.speed ?? 0.45);
          gl.uniform1f(u.uWidth, p.width ?? 0.035);
          gl.uniform3f(u.uColor, c[0], c[1], c[2]);
          gl.uniform2f(u.uCenter, p.x ?? 0.5, 1 - (p.y ?? 0.5));
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      } else if (layer.type === "beam") {
        const c = hexToRgb(p.color || "#9be7ff");
        this._drawFullscreen(this.progs.beam, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uWidth, p.width ?? 0.035);
          gl.uniform1f(u.uAngle, ((p.angle ?? 0) * Math.PI) / 180);
          gl.uniform1f(u.uSpeed, p.speed ?? 1);
          gl.uniform3f(u.uColor, c[0], c[1], c[2]);
          gl.uniform2f(u.uCenter, p.x ?? 0.5, 1 - (p.y ?? 0.5));
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      } else if (layer.type === "sigil") {
        const a = hexToRgb(p.colorA || "#9af6ff");
        const b = hexToRgb(p.colorB || "#c9a6ff");
        this._drawFullscreen(this.progs.sigil, (u) => {
          gl.uniform1f(u.uTime, t);
          gl.uniform1f(u.uOpacity, opacity);
          gl.uniform1f(u.uRadius, p.radius ?? 0.28);
          gl.uniform1f(u.uSpin, p.spin ?? 0.6);
          gl.uniform3f(u.uColorA, a[0], a[1], a[2]);
          gl.uniform3f(u.uColorB, b[0], b[1], b[2]);
          gl.uniform2f(u.uCenter, p.x ?? 0.5, 1 - (p.y ?? 0.5));
          gl.uniform2f(u.uRes, res[0], res[1]);
        });
      }
    }

    _post(post, sceneTransparent) {
      const gl = this.gl;
      gl.disable(gl.BLEND);
      const bw = this.bloomA.w;
      const bh = this.bloomA.h;

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fb);
      gl.viewport(0, 0, bw, bh);
      this._drawFullscreen(this.progs.bright, (u) => {
        this._bindTex(0, this.scene.tex, u.uTex);
        gl.uniform1f(u.uThreshold, post.threshold ?? 0.42);
      });

      for (let i = 0; i < 2; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fb);
        this._drawFullscreen(this.progs.blur, (u) => {
          this._bindTex(0, this.bloomA.tex, u.uTex);
          gl.uniform2f(u.uDir, 1.2 / bw, 0);
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fb);
        this._drawFullscreen(this.progs.blur, (u) => {
          this._bindTex(0, this.bloomB.tex, u.uTex);
          gl.uniform2f(u.uDir, 0, 1.2 / bh);
        });
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.width, this.height);
      this._drawFullscreen(this.progs.composite, (u) => {
        this._bindTex(0, this.scene.tex, u.uScene);
        this._bindTex(1, this.bloomA.tex, u.uBloom);
        gl.uniform1f(u.uBloomAmt, post.bloom ?? 1.15);
        gl.uniform1f(u.uExposure, post.exposure ?? 1.05);
        gl.uniform1f(u.uVignette, post.vignette ?? 0.45);
        gl.uniform1f(u.uChroma, post.chroma ?? 0.003);
        gl.uniform1f(u.uGrain, post.grain ?? 0.035);
        gl.uniform1f(u.uSat, post.saturation ?? 1);
        gl.uniform1f(u.uTransparent, sceneTransparent ? 1 : 0);
        gl.uniform1f(u.uTime, this.time);
      });
    }

    tickFps(now) {
      this._frames++;
      if (now - this._fpsTime >= 500) {
        this.fps = Math.round((this._frames * 1000) / (now - this._fpsTime));
        this._frames = 0;
        this._fpsTime = now;
      }
    }

    exportPng() {
      return this.canvas.toDataURL("image/png");
    }
  }

  global.VFXEngine = VFXEngine;
  global.VFXUtil = { hexToRgb };
})(window);
