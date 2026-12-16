// MKAI hero — raw WebGL "voice aurora" (no library).
// createAurora(canvas) -> { resize(w, h, dpr, budget), render(u), destroy() } or null when WebGL is unavailable.

const VERT = `attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2  uRes;
uniform float uTime;
uniform vec2  uCenter;   // orb centre, height-normalised space
uniform float uRadius;
uniform vec2  uPointer;  // lerped pointer, same space
uniform float uVoice;    // 0..1 speaking amplitude
uniform float uIntro;    // 0..1 entrance bloom
uniform float uScroll;   // 0..1 scrolled past

const vec3 INK    = vec3(0.027, 0.039, 0.078);
const vec3 AURORA = vec3(0.361, 0.949, 0.710);
const vec3 VIOLET = vec3(0.561, 0.486, 1.000);
const vec3 ICE    = vec3(0.498, 0.847, 1.000);

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
float fbm3(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v / 0.875;
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime;
  float v = uVoice;
  float intro = smoothstep(0.0, 1.0, uIntro);

  // pointer: the orb leans toward it and space is gently pulled
  vec2 c = uCenter + (uPointer - uCenter) * 0.08 + vec2(-0.05, 0.14) * uScroll;
  vec2 toP = uPointer - p;
  float pull = exp(-dot(toP, toP) * 4.0);
  vec2 sp = p + toP * pull * 0.07;

  vec2 d = sp - c;
  float r = length(d);
  vec2 dir = d / max(r, 1e-4);
  float R = uRadius * (0.6 + 0.4 * intro);
  float breath = sin(t * 0.55) * 0.5 + 0.5;

  // domain-warped fbm (the aurora "fluid")
  vec2 q = vec2(fbm(sp * 1.7 + vec2(0.0, t * 0.06)),
                fbm(sp * 1.7 + vec2(5.2, 1.3) - vec2(t * 0.05, 0.0)));
  vec2 w = vec2(fbm(sp * 2.1 + q * 3.2 + vec2(1.7, 9.2) + t * 0.035),
                fbm(sp * 2.1 + q * 3.2 + vec2(8.3, 2.8) - t * 0.03));
  float f = fbm(sp * 2.4 + w * 2.4);

  // living rim of the voice orb
  float edgeN = fbm3(dir * 1.15 + q * 0.6 + vec2(t * 0.16, -t * 0.12));
  float edgeM = fbm3(dir * 1.35 - q * 0.5 + vec2(-t * 0.13, t * 0.19) + 7.1);
  float Rr = R * (0.93 + 0.05 * breath + 0.08 * v) + R * (edgeN - 0.5) * (0.30 + 0.55 * v);
  float ed = r - Rr;
  float Rr2 = R * (0.95 + 0.04 * breath + 0.12 * v) + R * (edgeM - 0.5) * (0.36 + 0.7 * v);
  float ed2 = r - Rr2;

  float rimW = R * (0.008 + 0.012 * v);
  float rim = pow(rimW / (abs(ed) + rimW), 1.6);
  float rim2W = R * (0.014 + 0.016 * v);
  float rim2 = pow(rim2W / (abs(ed2) + rim2W), 1.8);
  float inside = smoothstep(R * 0.04, -R * 0.10, ed);
  float fres = pow(clamp(r / max(Rr, 1e-3), 0.0, 1.0), 2.6);
  float outer = exp(-max(ed, 0.0) / (R * (0.22 + 0.12 * v)));
  float halo = exp(-(r * r) / (R * R * 4.0));

  // aurora curtains flowing inside the orb
  float curtain = fbm(vec2(sp.x * 4.2 + w.x * 1.8, sp.y * 0.8 - t * 0.07));
  curtain = smoothstep(0.38, 0.85, curtain);
  float interior = inside * ((0.02 + 0.8 * fres) * (0.25 + 1.6 * f * f) + curtain * 0.4 * (1.0 - 0.5 * fres));

  float tone = clamp(f * 1.25 + d.y / R * 0.38 + 0.12 * sin(t * 0.21) - 0.18, 0.0, 1.0);
  vec3 body = mix(VIOLET, AURORA, smoothstep(0.2, 0.8, tone));
  body = mix(body, ICE, smoothstep(0.55, 0.95, w.y) * 0.55);

  // voice ribbon: a sound wave threading the orb
  float dx = sp.x - c.x;
  float env = exp(-dx * dx / (R * R * 5.5));
  float ribbon = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float amp = R * (0.07 + 0.42 * v) * (0.75 + 0.25 * breath) * (1.0 - fi * 0.2);
    float y = c.y
      + env * amp * (0.62 * sin(dx / R * 4.2 - t * 1.5 + fi * 1.9)
                   + 0.38 * sin(dx / R * 7.7 + t * 2.2 + fi * 0.8))
      + (f - 0.5) * R * 0.16;
    float lw = R * (0.006 + 0.01 * v) * (1.0 + fi * 0.6);
    ribbon += pow(lw / (abs(sp.y - y) + lw), 1.35) * (1.0 - fi * 0.28);
  }
  float renv = exp(-dx * dx / (R * R * 1.9));
  ribbon *= renv;
  vec3 ribCol = mix(ICE, AURORA, smoothstep(-R * 1.2, R * 0.6, dx));
  ribCol = mix(VIOLET, ribCol, smoothstep(-R * 2.6, -R * 0.8, dx) * smoothstep(R * 2.8, R * 1.0, dx) * 0.6 + 0.4);

  // faint polar sky curtains (night context)
  float band = exp(-pow((sp.y - (0.34 + 0.06 * sin(sp.x * 1.7 + t * 0.08))) * 3.2, 2.0));
  float streak = fbm(vec2(sp.x * 7.0 + q.x * 2.5 + t * 0.02, sp.y * 0.55 - t * 0.04));
  float sky = band * smoothstep(0.42, 0.9, streak);
  vec3 skyCol = mix(AURORA, VIOLET, smoothstep(0.2, 0.55, sp.y));

  vec3 col = vec3(0.0);
  col += body * interior;
  col += mix(AURORA, ICE, edgeN) * rim * (0.75 + 0.9 * v);
  col += mix(VIOLET, ICE, edgeM) * rim2 * (0.32 + 0.5 * v);
  col += mix(VIOLET, AURORA, 0.3 + 0.4 * edgeN) * outer * (0.32 + 0.3 * v) * (1.0 - inside * 0.6);
  col += VIOLET * halo * 0.16;
  col += ribCol * ribbon * (0.65 + 0.7 * v);
  col += skyCol * sky * 0.16;

  float bright = intro * (1.0 - 0.7 * uScroll);
  col *= bright;
  col = 1.0 - exp(-col * 1.3);
  col = INK + col * (1.0 - INK);

  // soft vignette and dithering against banding
  vec2 vp = (gl_FragCoord.xy / uRes) - 0.5;
  col *= 1.0 - 0.35 * smoothstep(0.35, 0.95, length(vp * vec2(1.1, 1.3)));
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
  return s;
}

export function createAurora(canvas) {
  let gl = null;
  const attrs = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'default' };
  try { gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs); } catch (e) { gl = null; }
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  // one fullscreen triangle
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ['uRes', 'uTime', 'uCenter', 'uRadius', 'uPointer', 'uVoice', 'uIntro', 'uScroll'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });

  let W = 1, H = 1;
  return {
    // cssW/cssH in CSS px; dpr already capped by caller; budget = max drawn pixels
    resize(cssW, cssH, dpr, budget) {
      let s = dpr;
      const px = cssW * cssH * s * s;
      if (px > budget) s *= Math.sqrt(budget / px);
      W = Math.max(1, Math.round(cssW * s));
      H = Math.max(1, Math.round(cssH * s));
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
    },
    // u: { time, center:[x,y], radius, pointer:[x,y], voice, intro, scroll }
    render(u) {
      if (gl.isContextLost()) return;
      gl.uniform2f(U.uRes, W, H);
      gl.uniform1f(U.uTime, u.time % 1000);
      gl.uniform2f(U.uCenter, u.center[0], u.center[1]);
      gl.uniform1f(U.uRadius, u.radius);
      gl.uniform2f(U.uPointer, u.pointer[0], u.pointer[1]);
      gl.uniform1f(U.uVoice, u.voice);
      gl.uniform1f(U.uIntro, u.intro);
      gl.uniform1f(U.uScroll, u.scroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      try {
        gl.deleteBuffer(buf); gl.deleteProgram(prog); gl.deleteShader(vs); gl.deleteShader(fs);
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (e) { /* already gone */ }
    },
  };
}
