(function (global) {
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function u16(n) {
    return new Uint8Array([n & 255, (n >>> 8) & 255]);
  }

  function u32(n) {
    return new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);
  }

  function concat(parts) {
    let len = 0;
    for (const p of parts) len += p.length;
    const out = new Uint8Array(len);
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }

  function zipStore(files) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    const encoder = new TextEncoder();
    for (const file of files) {
      const name = encoder.encode(file.name);
      const data = file.data;
      const crc = crc32(data);
      const local = concat([
        u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
        u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0),
        name, data
      ]);
      const central = concat([
        u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
        u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0),
        u16(0), u16(0), u16(0), u32(0), u32(offset), name
      ]);
      locals.push(local);
      centrals.push(central);
      offset += local.length;
    }
    const centralDir = concat(centrals);
    const end = concat([
      u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length),
      u32(centralDir.length), u32(offset), u16(0)
    ]);
    return new Blob([concat([...locals, centralDir, end])], { type: "application/zip" });
  }

  function canvasToBlob(canvas, type) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("無法輸出影像"))), type || "image/png");
    });
  }

  async function blobBytes(blob) {
    return new Uint8Array(await blob.arrayBuffer());
  }

  function makeScaledCanvas(src, scale) {
    const w = Math.max(1, Math.round(src.width * scale));
    const h = Math.max(1, Math.round(src.height * scale));
    if (w === src.width && h === src.height) return src;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(src, 0, 0, w, h);
    return c;
  }

  function yieldFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  }

  async function captureFrames(opts) {
    const { engine, state, fps, duration, scale, warmup, onProgress, cancelled } = opts;
    const dt = 1 / fps;
    const total = Math.max(1, Math.round(duration * fps));
    const warm = Math.max(0, Math.round((warmup ?? 0.8) * fps));
    engine.resetParticles();
    engine.time = 0;
    const frames = [];
    for (let i = 0; i < warm; i++) {
      if (cancelled()) throw new Error("已取消匯出");
      engine.syncLayers(state.layers);
      engine.update(dt, state.layers, true);
      engine.render(state.layers, state);
    }
    for (let i = 0; i < total; i++) {
      if (cancelled()) throw new Error("已取消匯出");
      engine.syncLayers(state.layers);
      engine.update(dt, state.layers, true);
      engine.render(state.layers, state);
      const shot = makeScaledCanvas(engine.canvas, scale);
      frames.push(shot);
      if (onProgress) onProgress(i + 1, total, "擷取影格");
      await yieldFrame();
    }
    return frames;
  }

  function nearestColor(r, g, b, palette) {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < palette.length; i++) {
      const p = palette[i];
      const d = (r - p[0]) ** 2 + (g - p[1]) ** 2 + (b - p[2]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  function medianCut(samples, maxColors) {
    const buckets = [samples];
    while (buckets.length < maxColors) {
      let bi = -1;
      let range = -1;
      let channel = 0;
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        if (b.length < 2) continue;
        let min = [255, 255, 255];
        let max = [0, 0, 0];
        for (const p of b) {
          for (let c = 0; c < 3; c++) {
            if (p[c] < min[c]) min[c] = p[c];
            if (p[c] > max[c]) max[c] = p[c];
          }
        }
        for (let c = 0; c < 3; c++) {
          const r = max[c] - min[c];
          if (r > range) {
            range = r;
            bi = i;
            channel = c;
          }
        }
      }
      if (bi < 0 || range <= 0) break;
      const bucket = buckets[bi];
      bucket.sort((a, b) => a[channel] - b[channel]);
      const mid = bucket.length >> 1;
      buckets.splice(bi, 1, bucket.slice(0, mid), bucket.slice(mid));
    }
    return buckets.map((b) => {
      let r = 0, g = 0, bl = 0;
      for (const p of b) {
        r += p[0]; g += p[1]; bl += p[2];
      }
      const n = Math.max(1, b.length);
      return [Math.round(r / n), Math.round(g / n), Math.round(bl / n)];
    });
  }

  function buildPalette(frames) {
    const samples = [];
    for (const canvas of frames) {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const step = Math.max(1, Math.floor((width * height) / 1800));
      for (let i = 0; i < width * height; i += step) {
        const o = i * 4;
        samples.push([data[o], data[o + 1], data[o + 2]]);
      }
    }
    const palette = medianCut(samples, 256);
    while (palette.length < 256) palette.push([0, 0, 0]);
    return palette;
  }

  function indexFrame(canvas, palette) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const idx = new Uint8Array(width * height);
    const err = new Float32Array(width * height * 3);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const o = i * 4;
        const r = Math.max(0, Math.min(255, data[o] + err[i * 3]));
        const g = Math.max(0, Math.min(255, data[o + 1] + err[i * 3 + 1]));
        const b = Math.max(0, Math.min(255, data[o + 2] + err[i * 3 + 2]));
        const pi = nearestColor(r, g, b, palette);
        idx[i] = pi;
        const p = palette[pi];
        const er = r - p[0];
        const eg = g - p[1];
        const eb = b - p[2];
        const spread = (nx, ny, f) => {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
          const j = (ny * width + nx) * 3;
          err[j] += er * f;
          err[j + 1] += eg * f;
          err[j + 2] += eb * f;
        };
        spread(x + 1, y, 7 / 16);
        spread(x - 1, y + 1, 3 / 16);
        spread(x, y + 1, 5 / 16);
        spread(x + 1, y + 1, 1 / 16);
      }
    }
    return idx;
  }

  function lzwEncode(indices, minCodeSize) {
    const clear = 1 << minCodeSize;
    const end = clear + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = end + 1;
    let dict = new Map();
    const out = [];
    let buf = 0;
    let bits = 0;
    const write = (code) => {
      buf |= code << bits;
      bits += codeSize;
      while (bits >= 8) {
        out.push(buf & 255);
        buf >>= 8;
        bits -= 8;
      }
    };
    const resetDict = () => {
      dict = new Map();
      codeSize = minCodeSize + 1;
      nextCode = end + 1;
    };
    write(clear);
    let w = String.fromCharCode(indices[0]);
    for (let i = 1; i < indices.length; i++) {
      const k = String.fromCharCode(indices[i]);
      const wk = w + k;
      if (dict.has(wk)) {
        w = wk;
      } else {
        write(w.length === 1 ? w.charCodeAt(0) : dict.get(w));
        if (nextCode < 4096) {
          dict.set(wk, nextCode++);
          if (nextCode === (1 << codeSize) && codeSize < 12) codeSize++;
        } else {
          write(clear);
          resetDict();
        }
        w = k;
      }
    }
    write(w.length === 1 ? w.charCodeAt(0) : dict.get(w));
    write(end);
    if (bits > 0) out.push(buf & 255);
    return out;
  }

  function encodeGif(frames, fps) {
    const w = frames[0].width;
    const h = frames[0].height;
    const palette = buildPalette(frames);
    const delay = Math.max(2, Math.round(100 / fps));
    const parts = [];
    const header = new Uint8Array(13);
    header.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
    header[6] = w & 255; header[7] = w >> 8;
    header[8] = h & 255; header[9] = h >> 8;
    header[10] = 0xf7;
    header[11] = 0;
    header[12] = 0;
    parts.push(header);
    const gct = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      gct[i * 3] = palette[i][0];
      gct[i * 3 + 1] = palette[i][1];
      gct[i * 3 + 2] = palette[i][2];
    }
    parts.push(gct);
    parts.push(new Uint8Array([
      0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00
    ]));
    for (const frame of frames) {
      const indexed = indexFrame(frame, palette);
      parts.push(new Uint8Array([
        0x21, 0xf9, 0x04, 0x04, delay & 255, delay >> 8, 0x00, 0x00
      ]));
      const img = new Uint8Array(10);
      img[0] = 0x2c;
      img[5] = w & 255; img[6] = w >> 8;
      img[7] = h & 255; img[8] = h >> 8;
      parts.push(img);
      const lzw = lzwEncode(indexed, 8);
      parts.push(new Uint8Array([8]));
      for (let i = 0; i < lzw.length; i += 255) {
        const chunk = lzw.slice(i, i + 255);
        parts.push(new Uint8Array([chunk.length]));
        parts.push(Uint8Array.from(chunk));
      }
      parts.push(new Uint8Array([0]));
    }
    parts.push(new Uint8Array([0x3b]));
    return new Blob([concat(parts)], { type: "image/gif" });
  }

  function pickVideoMime() {
    const types = [
      "video/mp4;codecs=avc1.42E01E",
      "video/mp4",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];
    if (!window.MediaRecorder) return null;
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || "";
  }

  async function recordVideo(opts) {
    const { canvas, duration, fps, onProgress, cancelled } = opts;
    const mime = pickVideoMime();
    if (mime === null) throw new Error("此瀏覽器不支援影片錄製");
    const stream = canvas.captureStream(fps);
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 })
      : new MediaRecorder(stream, { videoBitsPerSecond: 6_000_000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise((resolve, reject) => {
      rec.onstop = () => resolve();
      rec.onerror = () => reject(new Error("影片錄製失敗"));
    });
    rec.start(100);
    const start = performance.now();
    while (performance.now() - start < duration * 1000) {
      if (cancelled()) {
        if (rec.state !== "inactive") rec.stop();
        stream.getTracks().forEach((t) => t.stop());
        throw new Error("已取消匯出");
      }
      if (onProgress) onProgress(Math.min(duration, (performance.now() - start) / 1000), duration, "錄製預覽");
      await yieldFrame();
    }
    if (rec.state === "recording") rec.requestData();
    rec.stop();
    await done;
    await new Promise((r) => setTimeout(r, 80));
    stream.getTracks().forEach((t) => t.stop());
    const type = rec.mimeType || mime || "video/webm";
    const ext = type.includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(chunks, { type });
    if (!blob.size) throw new Error("影片錄製沒有產生資料");
    return { blob, ext, mime: type };
  }

  async function exportPngSequence(frames, onProgress) {
    const files = [];
    for (let i = 0; i < frames.length; i++) {
      const blob = await canvasToBlob(frames[i], "image/png");
      files.push({
        name: `frame_${String(i + 1).padStart(4, "0")}.png`,
        data: await blobBytes(blob)
      });
      if (onProgress) onProgress(i + 1, frames.length, "打包 PNG");
    }
    return zipStore(files);
  }

  async function exportSpriteSheet(frames, fps) {
    const fw = frames[0].width;
    const fh = frames[0].height;
    const count = frames.length;
    let cols = Math.ceil(Math.sqrt(count));
    let rows = Math.ceil(count / cols);
    while ((cols * fw > 4096 || rows * fh > 4096) && cols < count) {
      cols++;
      rows = Math.ceil(count / cols);
    }
    if (cols * fw > 8192 || rows * fh > 8192) {
      throw new Error("Sprite sheet 尺寸過大，請降低解析度或時長");
    }
    const sheet = document.createElement("canvas");
    sheet.width = cols * fw;
    sheet.height = rows * fh;
    const ctx = sheet.getContext("2d");
    ctx.clearRect(0, 0, sheet.width, sheet.height);
    frames.forEach((frame, i) => {
      const x = (i % cols) * fw;
      const y = Math.floor(i / cols) * fh;
      ctx.drawImage(frame, x, y);
    });
    const png = await canvasToBlob(sheet, "image/png");
    const meta = {
      image: "aether-vfx-sheet.png",
      fps,
      frameWidth: fw,
      frameHeight: fh,
      columns: cols,
      rows,
      frameCount: count,
      duration: count / fps
    };
    return { png, meta };
  }

  global.VFXExport = {
    captureFrames,
    encodeGif,
    recordVideo,
    exportPngSequence,
    exportSpriteSheet,
    pickVideoMime,
    canvasToBlob
  };
})(window);
