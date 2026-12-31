(function (global) {
  const VERT_FULLSCREEN = `#version 300 es
  precision highp float;
  const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  out vec2 vUv;
  void main() {
    vec2 p = POS[gl_VertexID];
    vUv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const FRAG_BG = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform vec3 uBg;
  uniform float uGrid;
  uniform vec2 uRes;
  void main() {
    vec3 col = uBg;
    if (uGrid > 0.5) {
      vec2 g = abs(fract(vUv * uRes / 48.0) - 0.5);
      float line = 1.0 - smoothstep(0.0, 0.04, min(g.x, g.y));
      col += vec3(0.08, 0.12, 0.18) * line;
    }
    float vig = smoothstep(1.15, 0.25, length(vUv - 0.5));
    col *= mix(0.72, 1.0, vig);
    fragColor = vec4(col, 1.0);
  }`;

  const VERT_PARTICLE = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aCorner;
  layout(location=1) in vec2 aPos;
  layout(location=2) in float aSize;
  layout(location=3) in float aRot;
  layout(location=4) in vec4 aColor;
  layout(location=5) in float aShape;
  layout(location=6) in float aLife;
  uniform vec2 uRes;
  out vec2 vUv;
  out vec4 vColor;
  out float vShape;
  out float vLife;
  void main() {
    float c = cos(aRot);
    float s = sin(aRot);
    vec2 r = vec2(aCorner.x * c - aCorner.y * s, aCorner.x * s + aCorner.y * c);
    vec2 px = aPos + r * aSize;
    vec2 clip = (px / uRes) * 2.0 - 1.0;
    clip.y *= -1.0;
    gl_Position = vec4(clip, 0.0, 1.0);
    vUv = aCorner * 0.5 + 0.5;
    vColor = aColor;
    vShape = aShape;
    vLife = aLife;
  }`;

  const FRAG_PARTICLE = `#version 300 es
  precision highp float;
  in vec2 vUv;
  in vec4 vColor;
  in float vShape;
  in float vLife;
  out vec4 fragColor;
  float star(vec2 p) {
    float a = atan(p.y, p.x);
    float r = length(p);
    float m = abs(cos(a * 2.5)) * 0.35 + 0.18;
    return smoothstep(m, m - 0.08, r);
  }
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float alpha = 0.0;
    if (vShape < 0.5) {
      alpha = smoothstep(1.0, 0.0, d);
      alpha *= alpha;
    } else if (vShape < 1.5) {
      float body = smoothstep(0.18, 0.0, abs(p.y)) * smoothstep(1.0, 0.15, abs(p.x));
      float core = smoothstep(0.55, 0.0, length(vec2(p.x * 0.45, p.y)));
      alpha = max(body, core);
    } else if (vShape < 2.5) {
      alpha = smoothstep(1.0, 0.15, d) * 0.55;
      alpha += 0.25 * smoothstep(0.7, 0.0, d);
    } else if (vShape < 3.5) {
      alpha = star(p);
    } else {
      alpha = smoothstep(0.08, 0.0, abs(d - 0.62));
      alpha += 0.25 * smoothstep(0.35, 0.0, d);
    }
    alpha *= vColor.a * smoothstep(0.0, 0.08, vLife) * smoothstep(0.0, 0.18, 1.0 - vLife * 0.15);
    if (alpha < 0.01) discard;
    vec3 rgb = vColor.rgb * (0.85 + 0.7 * (1.0 - d));
    fragColor = vec4(rgb * alpha, alpha);
  }`;

  const FRAG_AURORA = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uScale;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uRes;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec2 uv = vUv;
    uv.x *= uRes.x / uRes.y;
    float t = uTime * uSpeed;
    float n = fbm(vec2(uv.x * uScale, uv.y * 1.6 - t * 0.15));
    float band = fbm(vec2(uv.x * uScale * 0.6 + t * 0.08, n * 2.0));
    float curtain = smoothstep(0.15, 0.85, uv.y) * smoothstep(1.05, 0.45, uv.y);
    float glow = pow(band, 1.6) * curtain;
    vec3 col = mix(uColorA, uColorB, n);
    col += vec3(0.2, 0.5, 0.8) * pow(glow, 2.0);
    float alpha = glow * uOpacity;
    fragColor = vec4(col * alpha, alpha);
  }`;

  const FRAG_PORTAL = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRadius;
  uniform float uSpin;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uCenter;
  uniform vec2 uRes;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  void main() {
    vec2 uv = (vUv - uCenter) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    float a = atan(uv.y, uv.x);
    float t = uTime * uSpin;
    float ring = abs(r - uRadius);
    float edge = smoothstep(0.08, 0.0, ring);
    float swirl = noise(vec2(a * 2.4 + t, r * 8.0 - t * 1.4));
    float inner = smoothstep(uRadius, uRadius * 0.15, r);
    float core = pow(inner, 1.6) * (0.35 + 0.65 * swirl);
    vec3 col = mix(uColorB, uColorA, swirl);
    col += uColorA * edge * 1.8;
    col += vec3(1.0) * pow(edge, 3.0);
    float alpha = (edge * 1.15 + core * 0.7) * uOpacity;
    fragColor = vec4(col * alpha, alpha);
  }`;

  const FRAG_LIGHTNING = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uIntensity;
  uniform float uBranches;
  uniform vec3 uColor;
  uniform vec2 uRes;

  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise(float x) {
    float i = floor(x);
    float f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), f);
  }
  float bolt(vec2 uv, float seed, float t) {
    float x = uv.x;
    float y = uv.y;
    float n = 0.0;
    float amp = 0.18;
    float freq = 3.0;
    for (int i = 0; i < 6; i++) {
      n += (noise(y * freq + seed + t) - 0.5) * amp;
      amp *= 0.55;
      freq *= 2.1;
    }
    float dist = abs(x - 0.5 - n);
    float flick = 0.55 + 0.45 * step(0.35, hash(floor(t * 12.0) + seed));
    return flick * smoothstep(0.035, 0.0, dist) + 0.25 * flick * smoothstep(0.12, 0.0, dist);
  }
  void main() {
    vec2 uv = vUv;
    uv.x = (uv.x - 0.5) * (uRes.x / max(uRes.y, 1.0)) + 0.5;
    float t = uTime;
    float acc = bolt(uv, 1.7, t);
    if (uBranches > 0.5) acc += 0.55 * bolt(uv + vec2(0.12, 0.0), 4.2, t * 1.1);
    if (uBranches > 1.5) acc += 0.4 * bolt(uv - vec2(0.16, 0.0), 8.8, t * 0.9);
    acc *= uIntensity * smoothstep(0.0, 0.12, uv.y) * smoothstep(1.0, 0.78, uv.y);
    vec3 col = uColor * acc + vec3(1.0) * pow(acc, 3.0);
    float alpha = clamp(acc, 0.0, 1.0) * uOpacity;
    fragColor = vec4(col, alpha);
  }`;

  const FRAG_NEBULA = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uScale;
  uniform float uSpeed;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uRes;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 6; i++) { v += a * noise(p); p = p * 2.07 + 13.1; a *= 0.5; }
    return v;
  }
  void main() {
    vec2 uv = vUv;
    uv.x *= uRes.x / uRes.y;
    float t = uTime * uSpeed;
    vec2 p = uv * uScale;
    float n = fbm(p + vec2(t * 0.07, -t * 0.04));
    float m = fbm(p * 1.7 - vec2(t * 0.05, t * 0.03) + n);
    float cloud = smoothstep(0.28, 0.85, n * 0.65 + m * 0.5);
    vec3 col = mix(uColorA, uColorB, m);
    col += vec3(0.4, 0.2, 0.7) * pow(cloud, 3.0);
    float alpha = cloud * uOpacity;
    fragColor = vec4(col * alpha * 1.15, alpha);
  }`;

  const FRAG_BEAM = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uWidth;
  uniform float uAngle;
  uniform float uSpeed;
  uniform vec3 uColor;
  uniform vec2 uCenter;
  uniform vec2 uRes;
  void main() {
    vec2 uv = (vUv - uCenter) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float c = cos(uAngle);
    float s = sin(uAngle);
    vec2 p = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
    float core = smoothstep(uWidth, 0.0, abs(p.x));
    float glow = smoothstep(uWidth * 4.5, 0.0, abs(p.x));
    float pulse = 0.75 + 0.25 * sin(p.y * 18.0 - uTime * uSpeed * 8.0);
    float a = (core * 1.2 + glow * 0.45) * pulse * uOpacity;
    vec3 col = uColor * a + vec3(1.0) * pow(core, 3.0);
    fragColor = vec4(col, a);
  }`;

  const FRAG_SIGIL = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uRadius;
  uniform float uSpin;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec2 uCenter;
  uniform vec2 uRes;
  void main() {
    vec2 uv = (vUv - uCenter) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float r = length(uv);
    float a = atan(uv.y, uv.x) + uTime * uSpin;
    float ring1 = smoothstep(0.018, 0.0, abs(r - uRadius));
    float ring2 = smoothstep(0.012, 0.0, abs(r - uRadius * 0.72));
    float ring3 = smoothstep(0.01, 0.0, abs(r - uRadius * 0.38));
    float ticks = smoothstep(0.08, 0.0, abs(fract(a * 3.183) - 0.5) - 0.42) * smoothstep(0.03, 0.0, abs(r - uRadius * 0.86));
    float spokes = smoothstep(0.04, 0.0, abs(sin(a * 6.0))) * smoothstep(uRadius, uRadius * 0.2, r) * 0.35;
    float glow = ring1 + ring2 * 0.8 + ring3 * 0.7 + ticks + spokes;
    vec3 col = mix(uColorB, uColorA, 0.5 + 0.5 * sin(a * 2.0 + uTime));
    float alpha = clamp(glow, 0.0, 1.4) * uOpacity;
    fragColor = vec4(col * alpha + vec3(1.0) * pow(ring1, 2.0), alpha);
  }`;

  const FRAG_SHOCKWAVE = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSpeed;
  uniform float uWidth;
  uniform vec3 uColor;
  uniform vec2 uCenter;
  uniform vec2 uRes;
  void main() {
    vec2 uv = (vUv - uCenter) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    float wave = fract(uTime * uSpeed);
    float ring = abs(r - wave * 0.85);
    float a = smoothstep(uWidth, 0.0, ring) * (1.0 - wave);
    a += 0.35 * smoothstep(uWidth * 2.4, 0.0, ring) * (1.0 - wave);
    vec3 col = uColor * a + vec3(1.0) * pow(a, 3.0);
    float alpha = a * uOpacity;
    fragColor = vec4(col, alpha);
  }`;

  const FRAG_BRIGHT = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uTex;
  uniform float uThreshold;
  void main() {
    vec3 c = texture(uTex, vUv).rgb;
    float b = max(c.r, max(c.g, c.b));
    float k = smoothstep(uThreshold, uThreshold + 0.25, b);
    fragColor = vec4(c * k, 1.0);
  }`;

  const FRAG_BLUR = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uTex;
  uniform vec2 uDir;
  void main() {
    vec3 c = texture(uTex, vUv).rgb * 0.227027;
    c += texture(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
    c += texture(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
    c += texture(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
    c += texture(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
    fragColor = vec4(c, 1.0);
  }`;

  const FRAG_COMPOSITE = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uScene;
  uniform sampler2D uBloom;
  uniform float uBloomAmt;
  uniform float uExposure;
  uniform float uVignette;
  uniform float uChroma;
  uniform float uGrain;
  uniform float uSat;
  uniform float uTransparent;
  uniform float uTime;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)) + uTime) * 43758.5453); }
  void main() {
    vec2 uv = vUv;
    vec2 dir = uv - 0.5;
    float r = texture(uScene, uv + dir * uChroma).r;
    float g = texture(uScene, uv).g;
    float b = texture(uScene, uv - dir * uChroma).b;
    vec3 scene = vec3(r, g, b);
    vec3 bloom = texture(uBloom, uv).rgb;
    vec3 col = scene + bloom * uBloomAmt;
    col *= uExposure;
    col = col / (col + vec3(1.0));
    col = pow(col, vec3(0.92));
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(luma), col, uSat);
    float vig = smoothstep(1.2, 0.25, length(dir) * (0.7 + uVignette));
    col *= mix(1.0, vig, uVignette);
    col += (hash(uv * 920.0) - 0.5) * uGrain;
    float alpha = uTransparent > 0.5 ? clamp(max(col.r, max(col.g, col.b)) * 1.15, 0.0, 1.0) : 1.0;
    fragColor = vec4(col, alpha);
  }`;

  global.VFXShaders = {
    VERT_FULLSCREEN,
    FRAG_BG,
    VERT_PARTICLE,
    FRAG_PARTICLE,
    FRAG_AURORA,
    FRAG_PORTAL,
    FRAG_LIGHTNING,
    FRAG_NEBULA,
    FRAG_SHOCKWAVE,
    FRAG_BEAM,
    FRAG_SIGIL,
    FRAG_BRIGHT,
    FRAG_BLUR,
    FRAG_COMPOSITE
  };
})(window);
