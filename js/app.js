(function () {
  const canvas = document.getElementById("glCanvas");
  const layerList = document.getElementById("layerList");
  const inspector = document.getElementById("inspector");
  const addMenu = document.getElementById("addMenu");
  const presetSelect = document.getElementById("presetSelect");

  let engine;
  try {
    engine = new window.VFXEngine(canvas);
  } catch (err) {
    document.body.innerHTML = `<p style="padding:24px;color:#fff">${err.message}</p>`;
    return;
  }

  const TYPE_LABEL = {
    particles: "粒子",
    fire: "火焰",
    smoke: "煙霧",
    sparks: "火花",
    stardust: "星塵",
    rain: "雨絲",
    aurora: "極光",
    portal: "傳送門",
    lightning: "閃電",
    nebula: "星雲",
    shockwave: "衝擊波",
    snow: "雪花",
    fireflies: "螢火",
    beam: "光束",
    sigil: "法陣"
  };

  const uid = () => Math.random().toString(36).slice(2, 9);

  function particleDefaults(extra) {
    return Object.assign({
      rate: 90,
      maxParticles: 3500,
      lifetime: 1.6,
      lifeVar: 0.25,
      speed: 90,
      speedVar: 0.35,
      direction: -90,
      spread: 28,
      gravityX: 0,
      gravityY: 30,
      drag: 0.35,
      turbulence: 0.4,
      sizeStart: 12,
      sizeEnd: 2,
      colorStart: "#ffffff",
      colorEnd: "#66ccff",
      alphaStart: 1,
      alphaEnd: 0,
      shape: "circle",
      emitter: "circle",
      emitterSize: 0.05,
      x: 0.5,
      y: 0.55,
      attract: 0.15,
      burst: 40,
      blend: "additive",
      emit: true
    }, extra || {});
  }

  function makeLayer(type) {
    const id = uid();
    if (type === "particles") {
      return { id, type, kind: "particles", name: "粒子", visible: true, opacity: 1, params: particleDefaults() };
    }
    if (type === "fire") {
      return {
        id, type, kind: "particles", name: "火焰", visible: true, opacity: 1,
        params: particleDefaults({
          rate: 280, lifetime: 1.35, speed: 90, direction: -90, spread: 22,
          gravityY: -55, drag: 0.5, turbulence: 1.2, sizeStart: 46, sizeEnd: 10,
          colorStart: "#ffe2a0", colorEnd: "#ff4a1a", shape: "smoke", emitter: "line",
          emitterSize: 0.09, y: 0.84, attract: 0.05, blend: "additive"
        })
      };
    }
    if (type === "smoke") {
      return {
        id, type, kind: "particles", name: "煙霧", visible: true, opacity: 0.85,
        params: particleDefaults({
          rate: 70, lifetime: 3.4, speed: 36, direction: -90, spread: 24,
          gravityY: -22, drag: 0.65, turbulence: 0.9, sizeStart: 28, sizeEnd: 78,
          colorStart: "#b7b1a8", colorEnd: "#3a342e", alphaStart: 0.5, shape: "smoke",
          emitter: "line", y: 0.8, attract: 0, blend: "alpha"
        })
      };
    }
    if (type === "sparks") {
      return {
        id, type, kind: "particles", name: "火花", visible: true, opacity: 1,
        params: particleDefaults({
          rate: 70, lifetime: 0.9, speed: 220, direction: -90, spread: 70,
          gravityY: 180, drag: 0.15, turbulence: 0.2, sizeStart: 10, sizeEnd: 2,
          colorStart: "#fff1b0", colorEnd: "#ff6a2a", shape: "spark", emitter: "circle",
          y: 0.7, burst: 80
        })
      };
    }
    if (type === "stardust") {
      return {
        id, type, kind: "particles", name: "星塵", visible: true, opacity: 1,
        params: particleDefaults({
          rate: 80, lifetime: 3.6, speed: 28, direction: -90, spread: 180,
          gravityY: -6, drag: 0.2, turbulence: 0.7, sizeStart: 11, sizeEnd: 2,
          colorStart: "#e8fbff", colorEnd: "#8d7cff", shape: "star", emitter: "box",
          emitterSize: 0.42, y: 0.5, attract: 0.35
        })
      };
    }
    if (type === "rain") {
      return {
        id, type, kind: "particles", name: "雨絲", visible: true, opacity: 0.9,
        params: particleDefaults({
          rate: 280, maxParticles: 5000, lifetime: 1.1, speed: 520, direction: 100, spread: 4,
          gravityY: 80, drag: 0.02, turbulence: 0, sizeStart: 14, sizeEnd: 10,
          colorStart: "#9ecbff", colorEnd: "#4d78aa", shape: "spark", emitter: "top",
          attract: 0, blend: "alpha", burst: 0
        })
      };
    }
    if (type === "aurora") {
      return {
        id, type, kind: "shader", name: "極光", visible: true, opacity: 0.9,
        params: { speed: 0.55, scale: 2.6, colorA: "#39ffd0", colorB: "#6a5cff", blend: "additive" }
      };
    }
    if (type === "portal") {
      return {
        id, type, kind: "shader", name: "傳送門", visible: true, opacity: 1,
        params: { radius: 0.3, spin: 0.9, x: 0.5, y: 0.5, colorA: "#9af6ff", colorB: "#c9a6ff", blend: "additive" }
      };
    }
    if (type === "lightning") {
      return {
        id, type, kind: "shader", name: "閃電", visible: true, opacity: 1,
        params: { intensity: 1.25, branches: 2, color: "#c9f1ff", blend: "additive" }
      };
    }
    if (type === "nebula") {
      return {
        id, type, kind: "shader", name: "星雲", visible: true, opacity: 0.8,
        params: { scale: 3.1, speed: 0.28, colorA: "#4a2288", colorB: "#ff7ae0", blend: "additive" }
      };
    }
    if (type === "shockwave") {
      return {
        id, type: "shockwave", kind: "shader", name: "衝擊波", visible: true, opacity: 1,
        params: { speed: 0.5, width: 0.03, x: 0.5, y: 0.5, color: "#9be7ff", blend: "additive" }
      };
    }
    if (type === "snow") {
      return {
        id, type, kind: "particles", name: "雪花", visible: true, opacity: 0.95,
        params: particleDefaults({
          rate: 90, lifetime: 4.2, speed: 55, direction: 95, spread: 18,
          gravityY: 18, drag: 0.08, turbulence: 0.55, sizeStart: 7, sizeEnd: 4,
          colorStart: "#f4fbff", colorEnd: "#b9d7ff", shape: "circle", emitter: "top",
          attract: 0.05, blend: "alpha", burst: 12
        })
      };
    }
    if (type === "fireflies") {
      return {
        id, type, kind: "particles", name: "螢火", visible: true, opacity: 1,
        params: particleDefaults({
          rate: 28, lifetime: 3.8, speed: 22, direction: -90, spread: 180,
          gravityY: -4, drag: 0.25, turbulence: 1.4, sizeStart: 8, sizeEnd: 3,
          colorStart: "#eaff9a", colorEnd: "#7dff6a", shape: "circle", emitter: "box",
          emitterSize: 0.4, y: 0.55, attract: 0.2
        })
      };
    }
    if (type === "beam") {
      return {
        id, type, kind: "shader", name: "光束", visible: true, opacity: 1,
        params: { width: 0.03, angle: 0, speed: 1.1, x: 0.5, y: 0.5, color: "#9be7ff", blend: "additive" }
      };
    }
    if (type === "sigil") {
      return {
        id, type, kind: "shader", name: "法陣", visible: true, opacity: 1,
        params: { radius: 0.3, spin: 0.55, x: 0.5, y: 0.55, colorA: "#9af6ff", colorB: "#c9a6ff", blend: "additive" }
      };
    }
    return {
      id, type: "particles", kind: "particles", name: "粒子", visible: true, opacity: 1,
      params: particleDefaults()
    };
  }

  const PRESETS = {
    stargate() {
      return {
        bg: "#05060c",
        grid: false,
        post: { exposure: 1.08, bloom: 1.35, vignette: 0.5, chroma: 0.0035, threshold: 0.38, grain: 0.03 },
        layers: [makeLayer("nebula"), makeLayer("portal"), makeLayer("stardust"), makeLayer("sparks")]
      };
    },
    campfire() {
      const fire = makeLayer("fire");
      const smoke = makeLayer("smoke");
      const sparks = makeLayer("sparks");
      sparks.params.rate = 42;
      sparks.params.y = 0.8;
      sparks.params.sizeStart = 16;
      return {
        bg: "#090705",
        grid: false,
        post: { exposure: 1.12, bloom: 1.2, vignette: 0.55, chroma: 0.002, threshold: 0.4, grain: 0.04 },
        layers: [smoke, fire, sparks]
      };
    },
    magic() {
      const burst = makeLayer("sparks");
      burst.params.rate = 40;
      burst.params.y = 0.52;
      burst.name = "魔焰火花";
      const dust = makeLayer("stardust");
      dust.params.colorStart = "#ffd6ff";
      dust.params.colorEnd = "#7af0ff";
      return {
        bg: "#070612",
        grid: false,
        post: { exposure: 1.1, bloom: 1.5, vignette: 0.48, chroma: 0.004, threshold: 0.34, grain: 0.03 },
        layers: [makeLayer("shockwave"), dust, burst, makeLayer("portal")]
      };
    },
    galaxy() {
      const dust = makeLayer("stardust");
      dust.params.rate = 90;
      dust.params.emitterSize = 0.48;
      return {
        bg: "#03040a",
        grid: false,
        post: { exposure: 1.05, bloom: 1.25, vignette: 0.58, chroma: 0.003, threshold: 0.36, grain: 0.025 },
        layers: [makeLayer("nebula"), dust]
      };
    },
    storm() {
      const rain = makeLayer("rain");
      return {
        bg: "#070b12",
        grid: false,
        post: { exposure: 1.0, bloom: 0.9, vignette: 0.5, chroma: 0.002, threshold: 0.5, grain: 0.04 },
        layers: [rain, makeLayer("lightning")]
      };
    },
    aurora() {
      const dust = makeLayer("stardust");
      dust.params.rate = 24;
      dust.opacity = 0.7;
      return {
        bg: "#040814",
        grid: false,
        post: { exposure: 1.06, bloom: 1.1, vignette: 0.42, chroma: 0.0025, threshold: 0.4, grain: 0.03 },
        layers: [makeLayer("aurora"), dust]
      };
    },
    fireworks() {
      const sparks = makeLayer("sparks");
      sparks.params.rate = 8;
      sparks.params.burst = 140;
      sparks.params.y = 0.62;
      sparks.params.spread = 180;
      sparks.params.speed = 260;
      const dust = makeLayer("stardust");
      dust.params.rate = 18;
      return {
        bg: "#05060d",
        grid: false,
        post: { exposure: 1.15, bloom: 1.55, vignette: 0.46, chroma: 0.004, threshold: 0.32, grain: 0.03 },
        layers: [dust, sparks, makeLayer("shockwave")]
      };
    },
    rain() {
      return {
        bg: "#080c14",
        grid: false,
        post: { exposure: 0.98, bloom: 0.55, vignette: 0.5, chroma: 0.0015, threshold: 0.55, grain: 0.045 },
        layers: [makeLayer("rain")]
      };
    },
    shield() {
      const ring = makeLayer("particles");
      ring.name = "護盾粒子";
      ring.params = particleDefaults({
        rate: 120, lifetime: 1.4, speed: 18, spread: 180, gravityY: 0, sizeStart: 8, sizeEnd: 2,
        colorStart: "#9be7ff", colorEnd: "#3d7dff", shape: "ring", emitter: "circle",
        emitterSize: 0.22, attract: 0.05
      });
      const portal = makeLayer("portal");
      portal.params.radius = 0.32;
      portal.opacity = 0.7;
      return {
        bg: "#05070f",
        grid: true,
        post: { exposure: 1.08, bloom: 1.3, vignette: 0.4, chroma: 0.003, threshold: 0.38, grain: 0.02 },
        layers: [portal, ring, makeLayer("shockwave")]
      };
    },
    portal() {
      const dust = makeLayer("stardust");
      dust.params.attract = 0.55;
      return {
        bg: "#060510",
        grid: false,
        post: { exposure: 1.1, bloom: 1.4, vignette: 0.5, chroma: 0.004, threshold: 0.35, grain: 0.03 },
        layers: [makeLayer("nebula"), makeLayer("portal"), dust]
      };
    },
    blizzard() {
      return {
        bg: "#0a1220",
        grid: false,
        post: { exposure: 1.02, bloom: 0.7, vignette: 0.48, chroma: 0.0015, threshold: 0.5, grain: 0.04, saturation: 0.9 },
        layers: [makeLayer("snow")]
      };
    },
    laser() {
      const sparks = makeLayer("sparks");
      sparks.params.rate = 36;
      sparks.params.y = 0.5;
      sparks.params.spread = 18;
      return {
        bg: "#05070d",
        grid: true,
        post: { exposure: 1.12, bloom: 1.45, vignette: 0.42, chroma: 0.004, threshold: 0.32, grain: 0.025, saturation: 1.15 },
        layers: [makeLayer("beam"), sparks]
      };
    },
    ritual() {
      const dust = makeLayer("stardust");
      dust.params.colorStart = "#ffe9a8";
      dust.params.colorEnd = "#ff8ad4";
      return {
        bg: "#080612",
        grid: false,
        post: { exposure: 1.1, bloom: 1.4, vignette: 0.5, chroma: 0.0035, threshold: 0.34, grain: 0.03, saturation: 1.1 },
        layers: [makeLayer("sigil"), dust, makeLayer("shockwave")]
      };
    },
    fireflies() {
      return {
        bg: "#07110c",
        grid: false,
        post: { exposure: 1.08, bloom: 1.35, vignette: 0.52, chroma: 0.002, threshold: 0.3, grain: 0.03, saturation: 1.2 },
        layers: [makeLayer("fireflies")]
      };
    }
  };

  const state = {
    playing: true,
    capturing: false,
    recording: false,
    selectedId: null,
    layers: [],
    bg: "#05060c",
    grid: false,
    post: { exposure: 1.05, bloom: 1.15, vignette: 0.45, chroma: 0.003, threshold: 0.42, grain: 0.035, saturation: 1 },
    speed: 1,
    transparent: false,
    dragEmitter: false
  };

  const history = [];
  const future = [];
  let historyLock = false;
  const SAVE_KEY = "aether-vfx-scene";

  function snapshot() {
    return JSON.stringify({
      bg: state.bg,
      grid: state.grid,
      post: state.post,
      layers: state.layers,
      selectedId: state.selectedId,
      transparent: state.transparent,
      speed: state.speed
    });
  }

  function pushHistory() {
    if (historyLock) return;
    history.push(snapshot());
    if (history.length > 60) history.shift();
    future.length = 0;
  }

  function restoreSnapshot(raw) {
    const data = JSON.parse(raw);
    historyLock = true;
    applyScene(data, true);
    state.selectedId = data.selectedId || state.selectedId;
    state.transparent = !!data.transparent;
    state.speed = data.speed || 1;
    document.getElementById("bgTransparent").checked = state.transparent;
    document.getElementById("playSpeed").value = state.speed;
    renderLayers();
    renderInspector();
    historyLock = false;
  }

  function undo() {
    if (!history.length) return;
    future.push(snapshot());
    restoreSnapshot(history.pop());
  }

  function redo() {
    if (!future.length) return;
    history.push(snapshot());
    restoreSnapshot(future.pop());
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, snapshot()); } catch (err) { /* ignore quota */ }
  }

  function selected() {
    return state.layers.find((l) => l.id === state.selectedId) || null;
  }

  function applyScene(scene, keepHistory) {
    if (!keepHistory) pushHistory();
    state.bg = scene.bg;
    state.grid = !!scene.grid;
    state.transparent = !!scene.transparent;
    state.post = Object.assign({
      exposure: 1.05, bloom: 1.15, vignette: 0.45, chroma: 0.003,
      threshold: 0.42, grain: 0.035, saturation: 1
    }, scene.post || {});
    state.layers = scene.layers;
    state.selectedId = state.layers[state.layers.length - 1]?.id || null;
    document.getElementById("bgColor").value = state.bg;
    document.getElementById("bgGrid").checked = state.grid;
    document.getElementById("bgTransparent").checked = state.transparent;
    document.getElementById("postExposure").value = state.post.exposure;
    document.getElementById("postBloom").value = state.post.bloom;
    document.getElementById("postVignette").value = state.post.vignette;
    document.getElementById("postChroma").value = state.post.chroma;
    document.getElementById("postSat").value = state.post.saturation ?? 1;
    document.getElementById("postGrain").value = state.post.grain ?? 0.035;
    document.getElementById("postThreshold").value = state.post.threshold ?? 0.42;
    document.querySelector("#postSat").parentElement.querySelector(".val").textContent = Number(state.post.saturation ?? 1).toFixed(2);
    document.querySelector("#postGrain").parentElement.querySelector(".val").textContent = Number(state.post.grain ?? 0.035).toFixed(3);
    document.querySelector("#postThreshold").parentElement.querySelector(".val").textContent = Number(state.post.threshold ?? 0.42).toFixed(2);
    engine.syncLayers(state.layers);
    engine.resetParticles();
    engine.time = 0;
    document.querySelector(".stage").classList.toggle("transparent", state.transparent);
    renderLayers();
    renderInspector();
    persist();
  }

  function loadPreset(name) {
    const factory = PRESETS[name] || PRESETS.stargate;
    applyScene(factory());
  }

  function renderLayers() {
    layerList.innerHTML = "";
    if (!state.layers.length) {
      layerList.innerHTML = `<li class="empty">尚未加入圖層</li>`;
      return;
    }
    [...state.layers].reverse().forEach((layer) => {
      const li = document.createElement("li");
      li.className = "layer-item" + (layer.id === state.selectedId ? " active" : "") + (layer.solo ? " solo" : "");
      li.dataset.id = layer.id;
      li.innerHTML = `
        <input type="checkbox" ${layer.visible ? "checked" : ""} aria-label="顯示圖層" />
        <div>
          <span class="name">${layer.name}</span>
          <span class="kind">${TYPE_LABEL[layer.type] || layer.type}</span>
        </div>
        <div class="layer-tools">
          <button class="icon-btn" data-act="up" title="上移">↑</button>
          <button class="icon-btn" data-act="down" title="下移">↓</button>
          <button class="icon-btn" data-act="del" title="刪除">×</button>
        </div>`;
      layerList.appendChild(li);
    });
  }

  function fieldRange(label, key, min, max, step, value, obj) {
    return `<label class="field"><span>${label}</span>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-obj="${obj}" data-key="${key}" />
      <span class="val">${Number(value).toFixed(step < 0.01 ? 3 : 2)}</span></label>`;
  }

  function fieldColor(label, key, value, obj) {
    return `<label class="field wide"><span>${label}</span>
      <input type="color" value="${value}" data-obj="${obj}" data-key="${key}" /></label>`;
  }

  function fieldSelect(label, key, value, options, obj) {
    const opts = options.map(([v, t]) => `<option value="${v}" ${v === value ? "selected" : ""}>${t}</option>`).join("");
    return `<label class="field wide"><span>${label}</span>
      <select data-obj="${obj}" data-key="${key}">${opts}</select></label>`;
  }

  function renderInspector() {
    const layer = selected();
    if (!layer) {
      inspector.innerHTML = `<p class="empty">選取一個圖層以編輯屬性。</p>`;
      return;
    }
    const p = layer.params;
    let html = `<div class="group"><h3>${layer.name}</h3>
      ${fieldRange("不透明度", "opacity", 0, 1, 0.01, layer.opacity, "layer")}
      <label class="field wide"><span>名稱</span><input type="text" value="${layer.name}" data-obj="layer" data-key="name" /></label>
    </div>`;

    if (layer.kind === "particles") {
      html += `<div class="group"><h3>發射</h3>
        ${fieldRange("速率", "rate", 0, 400, 1, p.rate, "params")}
        ${fieldRange("上限", "maxParticles", 200, 8000, 50, p.maxParticles, "params")}
        ${fieldRange("壽命", "lifetime", 0.2, 6, 0.05, p.lifetime, "params")}
        ${fieldRange("位置 X", "x", 0, 1, 0.01, p.x, "params")}
        ${fieldRange("位置 Y", "y", 0, 1, 0.01, p.y, "params")}
        ${fieldRange("範圍", "emitterSize", 0, 0.5, 0.005, p.emitterSize, "params")}
        ${fieldSelect("發射器", "emitter", p.emitter, [["point","點"],["circle","圓"],["box","矩形"],["line","線"],["top","頂部"],["bottom","底部"]], "params")}
      </div>
      <div class="group"><h3>運動</h3>
        ${fieldRange("速度", "speed", 0, 600, 1, p.speed, "params")}
        ${fieldRange("方向", "direction", -180, 180, 1, p.direction, "params")}
        ${fieldRange("擴散", "spread", 0, 180, 1, p.spread, "params")}
        ${fieldRange("重力 X", "gravityX", -200, 200, 1, p.gravityX, "params")}
        ${fieldRange("重力 Y", "gravityY", -200, 300, 1, p.gravityY, "params")}
        ${fieldRange("阻力", "drag", 0, 2, 0.01, p.drag, "params")}
        ${fieldRange("亂流", "turbulence", 0, 3, 0.01, p.turbulence, "params")}
        ${fieldRange("吸引", "attract", -1, 1, 0.01, p.attract, "params")}
      </div>
      <div class="group"><h3>外觀</h3>
        ${fieldRange("起始尺寸", "sizeStart", 1, 80, 0.5, p.sizeStart, "params")}
        ${fieldRange("結束尺寸", "sizeEnd", 0, 80, 0.5, p.sizeEnd, "params")}
        ${fieldColor("起始顏色", "colorStart", p.colorStart, "params")}
        ${fieldColor("結束顏色", "colorEnd", p.colorEnd, "params")}
        ${fieldSelect("形狀", "shape", p.shape, [["circle","光點"],["spark","火花"],["smoke","煙霧"],["star","星芒"],["ring","光環"]], "params")}
        ${fieldSelect("混合", "blend", p.blend, [["additive","加法"],["alpha","透明"]], "params")}
        <label class="check"><input type="checkbox" data-obj="params" data-key="followMouse" ${p.followMouse ? "checked" : ""} /> 跟隨滑鼠</label>
        <label class="check"><input type="checkbox" data-obj="params" data-key="clickBurst" ${p.clickBurst === false ? "" : "checked"} /> 點擊爆發</label>
      </div>`;
    } else if (layer.type === "aurora") {
      html += `<div class="group"><h3>極光</h3>
        ${fieldRange("速度", "speed", 0, 2, 0.01, p.speed, "params")}
        ${fieldRange("尺度", "scale", 0.5, 8, 0.05, p.scale, "params")}
        ${fieldColor("顏色 A", "colorA", p.colorA, "params")}
        ${fieldColor("顏色 B", "colorB", p.colorB, "params")}
      </div>`;
    } else if (layer.type === "portal") {
      html += `<div class="group"><h3>傳送門</h3>
        ${fieldRange("半徑", "radius", 0.05, 0.6, 0.005, p.radius, "params")}
        ${fieldRange("旋轉", "spin", 0, 3, 0.01, p.spin, "params")}
        ${fieldRange("位置 X", "x", 0, 1, 0.01, p.x, "params")}
        ${fieldRange("位置 Y", "y", 0, 1, 0.01, p.y, "params")}
        ${fieldColor("顏色 A", "colorA", p.colorA, "params")}
        ${fieldColor("顏色 B", "colorB", p.colorB, "params")}
        <label class="check"><input type="checkbox" data-obj="params" data-key="followMouse" ${p.followMouse ? "checked" : ""} /> 跟隨滑鼠</label>
      </div>`;
    } else if (layer.type === "lightning") {
      html += `<div class="group"><h3>閃電</h3>
        ${fieldRange("強度", "intensity", 0.1, 3, 0.01, p.intensity, "params")}
        ${fieldRange("分支", "branches", 0, 2, 1, p.branches, "params")}
        ${fieldColor("顏色", "color", p.color, "params")}
      </div>`;
    } else if (layer.type === "nebula") {
      html += `<div class="group"><h3>星雲</h3>
        ${fieldRange("尺度", "scale", 0.5, 8, 0.05, p.scale, "params")}
        ${fieldRange("速度", "speed", 0, 2, 0.01, p.speed, "params")}
        ${fieldColor("顏色 A", "colorA", p.colorA, "params")}
        ${fieldColor("顏色 B", "colorB", p.colorB, "params")}
      </div>`;
    } else if (layer.type === "shockwave") {
      html += `<div class="group"><h3>衝擊波</h3>
        ${fieldRange("速度", "speed", 0.05, 2, 0.01, p.speed, "params")}
        ${fieldRange("寬度", "width", 0.005, 0.12, 0.001, p.width, "params")}
        ${fieldRange("位置 X", "x", 0, 1, 0.01, p.x, "params")}
        ${fieldRange("位置 Y", "y", 0, 1, 0.01, p.y, "params")}
        ${fieldColor("顏色", "color", p.color, "params")}
        <label class="check"><input type="checkbox" data-obj="params" data-key="followMouse" ${p.followMouse ? "checked" : ""} /> 跟隨滑鼠</label>
      </div>`;
    } else if (layer.type === "beam") {
      html += `<div class="group"><h3>光束</h3>
        ${fieldRange("寬度", "width", 0.005, 0.12, 0.001, p.width, "params")}
        ${fieldRange("角度", "angle", -180, 180, 1, p.angle, "params")}
        ${fieldRange("速度", "speed", 0, 3, 0.01, p.speed, "params")}
        ${fieldRange("位置 X", "x", 0, 1, 0.01, p.x, "params")}
        ${fieldRange("位置 Y", "y", 0, 1, 0.01, p.y, "params")}
        ${fieldColor("顏色", "color", p.color, "params")}
        <label class="check"><input type="checkbox" data-obj="params" data-key="followMouse" ${p.followMouse ? "checked" : ""} /> 跟隨滑鼠</label>
      </div>`;
    } else if (layer.type === "sigil") {
      html += `<div class="group"><h3>法陣</h3>
        ${fieldRange("半徑", "radius", 0.08, 0.55, 0.005, p.radius, "params")}
        ${fieldRange("旋轉", "spin", -2, 2, 0.01, p.spin, "params")}
        ${fieldRange("位置 X", "x", 0, 1, 0.01, p.x, "params")}
        ${fieldRange("位置 Y", "y", 0, 1, 0.01, p.y, "params")}
        ${fieldColor("顏色 A", "colorA", p.colorA, "params")}
        ${fieldColor("顏色 B", "colorB", p.colorB, "params")}
        <label class="check"><input type="checkbox" data-obj="params" data-key="followMouse" ${p.followMouse ? "checked" : ""} /> 跟隨滑鼠</label>
      </div>`;
    }
    inspector.innerHTML = html;
  }

  function moveLayer(id, dir) {
    const i = state.layers.findIndex((l) => l.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= state.layers.length) return;
    const tmp = state.layers[i];
    state.layers[i] = state.layers[j];
    state.layers[j] = tmp;
    renderLayers();
  }

  layerList.addEventListener("click", (e) => {
    const item = e.target.closest(".layer-item");
    if (!item) return;
    const id = item.dataset.id;
    const layer = state.layers.find((l) => l.id === id);
    if (!layer) return;
    if (e.target.matches("input[type=checkbox]")) {
      pushHistory();
      layer.visible = e.target.checked;
      persist();
      return;
    }
    const act = e.target.dataset.act;
    if (act === "del") {
      pushHistory();
      state.layers = state.layers.filter((l) => l.id !== id);
      if (state.selectedId === id) state.selectedId = state.layers.at(-1)?.id || null;
      engine.syncLayers(state.layers);
      renderLayers();
      renderInspector();
      persist();
      return;
    }
    if (act === "up") { pushHistory(); moveLayer(id, 1); persist(); return; }
    if (act === "down") { pushHistory(); moveLayer(id, -1); persist(); return; }
    state.selectedId = id;
    renderLayers();
    renderInspector();
  });

  let inspectorEditing = false;
  inspector.addEventListener("pointerdown", () => {
    if (!inspectorEditing) {
      pushHistory();
      inspectorEditing = true;
    }
  });
  inspector.addEventListener("pointerup", () => {
    inspectorEditing = false;
    persist();
  });
  inspector.addEventListener("input", (e) => {
    const el = e.target;
    const key = el.dataset.key;
    const obj = el.dataset.obj;
    const layer = selected();
    if (!layer || !key) return;
    let value = el.value;
    if (el.type === "range") value = Number(value);
    if (el.type === "checkbox") value = el.checked;
    if (obj === "layer") layer[key] = value;
    if (obj === "params") {
      layer.params[key] = value;
      if (key === "maxParticles") engine.syncLayers(state.layers);
    }
    const val = el.parentElement.querySelector(".val");
    if (val && el.type === "range") val.textContent = Number(value).toFixed(el.step < 0.01 ? 3 : 2);
    if (key === "name") renderLayers();
  });

  document.getElementById("btnAddLayer").addEventListener("click", (e) => {
    e.stopPropagation();
    addMenu.classList.toggle("hidden");
  });
  addMenu.addEventListener("click", (e) => {
    const type = e.target.dataset.add;
    if (!type) return;
    pushHistory();
    const layer = makeLayer(type);
    state.layers.push(layer);
    state.selectedId = layer.id;
    engine.syncLayers(state.layers);
    addMenu.classList.add("hidden");
    renderLayers();
    renderInspector();
    persist();
  });
  document.addEventListener("click", () => addMenu.classList.add("hidden"));

  document.getElementById("btnPlay").addEventListener("click", togglePlay);
  document.getElementById("btnReset").addEventListener("click", () => {
    engine.resetParticles();
    engine.time = 0;
  });
  presetSelect.addEventListener("change", () => loadPreset(presetSelect.value));

  function bindPostSlider(id, key, digits) {
    const el = document.getElementById(id);
    el.addEventListener("pointerdown", () => pushHistory());
    el.addEventListener("input", (e) => {
      state.post[key] = Number(e.target.value);
      const val = e.target.parentElement.querySelector(".val");
      if (val) val.textContent = Number(e.target.value).toFixed(digits);
      persist();
    });
  }

  document.getElementById("bgColor").addEventListener("input", (e) => { state.bg = e.target.value; persist(); });
  document.getElementById("bgGrid").addEventListener("change", (e) => { pushHistory(); state.grid = e.target.checked; persist(); });
  document.getElementById("bgTransparent").addEventListener("change", (e) => {
    pushHistory();
    state.transparent = e.target.checked;
    document.querySelector(".stage").classList.toggle("transparent", state.transparent);
    persist();
  });
  bindPostSlider("postExposure", "exposure", 2);
  bindPostSlider("postBloom", "bloom", 2);
  bindPostSlider("postVignette", "vignette", 2);
  bindPostSlider("postChroma", "chroma", 4);
  bindPostSlider("postSat", "saturation", 2);
  bindPostSlider("postGrain", "grain", 3);
  bindPostSlider("postThreshold", "threshold", 2);
  document.getElementById("playSpeed").addEventListener("input", (e) => {
    state.speed = Number(e.target.value);
    persist();
  });

  function duplicateLayer() {
    const src = selected();
    if (!src) return;
    pushHistory();
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = uid();
    copy.name = `${src.name} 複本`;
    copy.solo = false;
    state.layers.push(copy);
    state.selectedId = copy.id;
    engine.syncLayers(state.layers);
    renderLayers();
    renderInspector();
    persist();
  }

  function toggleSolo() {
    const layer = selected();
    if (!layer) return;
    pushHistory();
    const on = !layer.solo;
    state.layers.forEach((l) => { l.solo = false; });
    layer.solo = on;
    renderLayers();
    persist();
  }

  function randomHex() {
    return `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0")}`;
  }

  function randomize() {
    pushHistory();
    const layer = selected();
    if (layer) {
      const p = layer.params;
      if (layer.kind === "particles") {
        p.rate = Math.round(20 + Math.random() * 240);
        p.speed = Math.round(18 + Math.random() * 260);
        p.spread = Math.round(8 + Math.random() * 170);
        p.turbulence = Number((Math.random() * 2.2).toFixed(2));
        p.sizeStart = Number((4 + Math.random() * 36).toFixed(1));
        p.colorStart = randomHex();
        p.colorEnd = randomHex();
      } else {
        if (p.color) p.color = randomHex();
        if (p.colorA) p.colorA = randomHex();
        if (p.colorB) p.colorB = randomHex();
        if (p.spin != null) p.spin = Number((-1.4 + Math.random() * 3).toFixed(2));
        if (p.speed != null) p.speed = Number((0.2 + Math.random() * 1.8).toFixed(2));
      }
    } else {
      state.post.bloom = Number((0.4 + Math.random() * 1.4).toFixed(2));
      state.post.saturation = Number((0.6 + Math.random() * 0.9).toFixed(2));
      document.getElementById("postBloom").value = state.post.bloom;
      document.getElementById("postSat").value = state.post.saturation;
      document.querySelector("#postSat").parentElement.querySelector(".val").textContent = state.post.saturation.toFixed(2);
    }
    renderInspector();
    persist();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  document.getElementById("btnUndo").addEventListener("click", undo);
  document.getElementById("btnRedo").addEventListener("click", redo);
  document.getElementById("btnRandom").addEventListener("click", randomize);
  document.getElementById("btnFullscreen").addEventListener("click", toggleFullscreen);
  document.getElementById("btnDupLayer").addEventListener("click", duplicateLayer);
  document.getElementById("btnSoloLayer").addEventListener("click", toggleSolo);

  function download(name, url) {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  }

  function downloadBlob(name, blob) {
    const url = URL.createObjectURL(blob);
    download(name, url);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  const exportModal = document.getElementById("exportModal");
  const exportFormat = document.getElementById("exportFormat");
  const exportDuration = document.getElementById("exportDuration");
  const exportFps = document.getElementById("exportFps");
  const exportScale = document.getElementById("exportScale");
  const exportNote = document.getElementById("exportNote");
  const exportStatus = document.getElementById("exportStatus");
  const exportProgress = document.getElementById("exportProgress");
  let exportCancel = false;
  let exportBusy = false;

  const EXPORT_DEFAULTS = {
    pngseq: { duration: 2, fps: 12, scale: "1", note: "會輸出 frame_0001.png 這類連續影格，並打包成 ZIP。" },
    sheet: { duration: 2, fps: 12, scale: "0.5", note: "會輸出一張 sprite sheet PNG，以及記錄格寬、FPS 的 JSON。" },
    mp4: { duration: 3, fps: 30, scale: "1", note: "會即時錄製畫布預覽。若瀏覽器不支援 MP4，會改存 WebM。" },
    gif: { duration: 2, fps: 12, scale: "0.5", note: "GIF 適合快速預覽，色彩會量化成 256 色。" }
  };

  function applyExportDefaults() {
    const d = EXPORT_DEFAULTS[exportFormat.value];
    exportDuration.value = d.duration;
    exportFps.value = d.fps;
    exportScale.value = d.scale;
    exportNote.textContent = d.note;
    exportScale.disabled = exportFormat.value === "mp4";
  }

  function setExportUi(busy) {
    exportBusy = busy;
    document.getElementById("btnExportStart").disabled = busy;
    exportFormat.disabled = busy;
    exportDuration.disabled = busy;
    exportFps.disabled = busy;
    exportScale.disabled = busy || exportFormat.value === "mp4";
  }

  function setExportProgress(current, total, label) {
    exportProgress.max = total;
    exportProgress.value = current;
    exportStatus.textContent = `${label} ${Math.round(current)} / ${Math.round(total)}`;
  }

  document.getElementById("btnExportAnim").addEventListener("click", () => {
    exportModal.classList.remove("hidden");
    applyExportDefaults();
    exportStatus.textContent = "尚未開始";
    exportProgress.value = 0;
  });
  document.getElementById("btnExportClose").addEventListener("click", () => {
    if (!exportBusy) exportModal.classList.add("hidden");
  });
  document.getElementById("btnExportCancel").addEventListener("click", () => {
    exportCancel = true;
  });
  exportFormat.addEventListener("change", applyExportDefaults);

  document.getElementById("btnExportStart").addEventListener("click", async () => {
    if (exportBusy) return;
    const format = exportFormat.value;
    const duration = Math.max(0.5, Math.min(8, Number(exportDuration.value) || 2));
    const fps = Math.max(6, Math.min(30, Number(exportFps.value) || 12));
    const scale = Number(exportScale.value) || 0.5;
    exportCancel = false;
    setExportUi(true);
    const wasPlaying = state.playing;
    try {
      if (format === "mp4") {
        state.recording = true;
        state.playing = true;
        document.getElementById("btnPlay").textContent = "暫停";
        engine.resetParticles();
        engine.time = 0;
        for (let i = 0; i < 24; i++) {
          engine.syncLayers(state.layers);
          engine.update(1 / 30, state.layers, true);
          engine.render(state.layers, state);
        }
        const result = await window.VFXExport.recordVideo({
          canvas,
          duration,
          fps,
          cancelled: () => exportCancel,
          onProgress: setExportProgress
        });
        downloadBlob(`aether-vfx-preview.${result.ext}`, result.blob);
        exportStatus.textContent = result.ext === "mp4" ? "已匯出 MP4 預覽" : "瀏覽器改以 WebM 匯出預覽";
      } else {
        state.capturing = true;
        const frames = await window.VFXExport.captureFrames({
          engine,
          state,
          fps,
          duration,
          scale,
          warmup: 0.8,
          cancelled: () => exportCancel,
          onProgress: setExportProgress
        });
        if (format === "pngseq") {
          const zip = await window.VFXExport.exportPngSequence(frames, setExportProgress);
          downloadBlob("aether-vfx-frames.zip", zip);
          exportStatus.textContent = `已匯出 ${frames.length} 張 PNG`;
        } else if (format === "sheet") {
          const sheet = await window.VFXExport.exportSpriteSheet(frames, fps);
          downloadBlob("aether-vfx-sheet.png", sheet.png);
          downloadBlob("aether-vfx-sheet.json", new Blob([JSON.stringify(sheet.meta, null, 2)], { type: "application/json" }));
          exportStatus.textContent = `已匯出 ${sheet.meta.columns}×${sheet.meta.rows} Sprite Sheet`;
        } else if (format === "gif") {
          setExportProgress(0, 1, "編碼 GIF");
          await new Promise((r) => requestAnimationFrame(r));
          const gif = window.VFXExport.encodeGif(frames, fps);
          downloadBlob("aether-vfx-preview.gif", gif);
          exportStatus.textContent = "已匯出 GIF 預覽";
        }
      }
      exportProgress.value = exportProgress.max || 1;
    } catch (err) {
      exportStatus.textContent = err.message || "匯出失敗";
    } finally {
      state.capturing = false;
      state.recording = false;
      state.playing = wasPlaying;
      document.getElementById("btnPlay").textContent = state.playing ? "暫停" : "播放";
      setExportUi(false);
    }
  });

  document.getElementById("btnExportPng").addEventListener("click", exportPng);
  function exportPng() {
    download("aether-vfx.png", engine.exportPng());
  }

  document.getElementById("btnExportJson").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({
      bg: state.bg, grid: state.grid, post: state.post, layers: state.layers,
      transparent: state.transparent, speed: state.speed
    }, null, 2)], { type: "application/json" });
    download("aether-vfx.json", URL.createObjectURL(blob));
  });

  document.getElementById("importJson").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const data = JSON.parse(await file.text());
    applyScene({
      bg: data.bg || "#05060c",
      grid: !!data.grid,
      post: data.post || {},
      layers: data.layers || [],
      transparent: !!data.transparent
    });
    if (data.speed) {
      state.speed = data.speed;
      document.getElementById("playSpeed").value = state.speed;
    }
    e.target.value = "";
  });

  function togglePlay() {
    state.playing = !state.playing;
    document.getElementById("btnPlay").textContent = state.playing ? "暫停" : "播放";
  }

  function canvasPoint(ev) {
    const r = canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * engine.width;
    const y = ((ev.clientY - r.top) / r.height) * engine.height;
    return { x, y };
  }

  let draggingEmitter = false;
  canvas.addEventListener("pointerenter", () => { engine.mouse.inside = true; });
  canvas.addEventListener("pointerleave", () => {
    engine.mouse.inside = false;
    engine.mouse.down = false;
    draggingEmitter = false;
  });
  canvas.addEventListener("pointermove", (ev) => {
    const p = canvasPoint(ev);
    engine.mouse.x = p.x;
    engine.mouse.y = p.y;
    if (!draggingEmitter) return;
    const layer = selected();
    if (layer && layer.params && layer.params.x != null) {
      layer.params.x = p.x / Math.max(1, engine.width);
      layer.params.y = p.y / Math.max(1, engine.height);
    }
  });
  canvas.addEventListener("pointerdown", (ev) => {
    const p = canvasPoint(ev);
    engine.mouse.down = true;
    engine.mouse.x = p.x;
    engine.mouse.y = p.y;
    if (ev.altKey) {
      draggingEmitter = true;
      canvas.setPointerCapture(ev.pointerId);
      const layer = selected();
      if (layer && layer.params && layer.params.x != null) {
        pushHistory();
        layer.params.x = p.x / Math.max(1, engine.width);
        layer.params.y = p.y / Math.max(1, engine.height);
        renderInspector();
      }
      return;
    }
    engine.burstAt(p.x, p.y, state.layers);
  });
  canvas.addEventListener("pointerup", () => {
    engine.mouse.down = false;
    if (draggingEmitter) {
      draggingEmitter = false;
      persist();
      renderInspector();
    }
  });

  let scrubbing = false;
  let playBeforeScrub = true;
  const timeline = document.getElementById("timeline");
  timeline.addEventListener("pointerdown", () => {
    scrubbing = true;
    playBeforeScrub = state.playing;
    state.playing = false;
  });
  timeline.addEventListener("input", () => {
    engine.seek(Number(timeline.value), state.layers, state);
  });
  window.addEventListener("pointerup", () => {
    if (!scrubbing) return;
    scrubbing = false;
    state.playing = playBeforeScrub;
    document.getElementById("btnPlay").textContent = state.playing ? "暫停" : "播放";
  });

  window.addEventListener("keydown", (e) => {
    const typing = e.target.matches("input, select, textarea");
    if ((e.ctrlKey || e.metaKey) && (e.key === "z" || e.key === "Z")) {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === "y" || e.key === "Y")) {
      e.preventDefault();
      redo();
      return;
    }
    if (typing) return;
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    if (e.key === "r" || e.key === "R") { engine.resetParticles(); engine.time = 0; }
    if (e.key === "s" || e.key === "S") exportPng();
    if (e.key === "f" || e.key === "F") toggleFullscreen();
    if (e.key === "d" || e.key === "D") duplicateLayer();
  });

  function formatTime(t) {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return `${String(m).padStart(2, "0")}:${s.toFixed(1).padStart(4, "0")}`;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (!state.capturing) {
      engine.syncLayers(state.layers);
      engine.update(dt * (state.speed || 1), state.layers, state.playing);
      engine.render(state.layers, state);
    }
    engine.tickFps(now);
    document.getElementById("statFps").textContent = `FPS ${engine.fps}`;
    document.getElementById("statParticles").textContent = `粒子 ${engine.particleCount}`;
    document.getElementById("statTime").textContent = formatTime(engine.time);
    if (!scrubbing) timeline.value = String(Math.min(12, engine.time));
    requestAnimationFrame(frame);
  }

  function boot() {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.layers && data.layers.length) {
          historyLock = true;
          restoreSnapshot(saved);
          historyLock = false;
          return;
        }
      }
    } catch (err) { /* fall through to default preset */ }
    historyLock = true;
    loadPreset("stargate");
    historyLock = false;
  }

  boot();
  requestAnimationFrame(frame);
})();
