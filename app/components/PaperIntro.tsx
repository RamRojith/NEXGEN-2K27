'use client';

// Opening sequence for the home page. The real hero (.home-hero-wrap) is captured as an image and
// printed on a WebGL sheet: the sheet starts crumpled into a ball on a black stage, unfolds, and
// lands exactly on the hero's place on screen, where the live hero takes over. The nav and the
// sections below then animate in. The <head> script in app/layout.tsx starts it on every load of
// the home page (not with reduced motion or a deep link) by setting html[data-intro="play"].

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { toCanvas } from 'html-to-image';

type YearIntro = 'none' | 'assemble';

// The sheet is a grid in [-1,1]². Crumpled, it is wrapped round a ball and pushed out by ridged
// noise (the creases); open, it lies flat over the hero's rectangle. Each region opens at its own time.
const VERT = `#version 300 es
precision highp float;
in vec2 aPos;
uniform float uView;    // viewport width / height; world units: y spans -1..1, x spans -uView..uView
uniform vec2 uHalf;     // half size of the hero rectangle in world units
uniform vec2 uOffset;   // where the sheet's centre sits
uniform float uUnfold;  // 0 crumpled, 1 open
uniform float uCrease;  // wrinkles left on the open sheet
uniform float uScale;
uniform vec3 uRot;
uniform float uSeed;
out vec3 vWorld;
out vec2 vUv;

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Each octave is rotated so the creases run at all angles instead of along the noise grid.
const mat3 TURN = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
float ridged(vec3 p) {
  float s = 0.0, a = 0.5;
  p = TURN * p;
  for (int k = 0; k < 4; k++) { s += a * (1.0 - abs(noise(p) * 2.0 - 1.0)); p = TURN * p * 2.03 + 7.1; a *= 0.5; }
  return s;
}
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }

void main() {
  vec2 q = aPos;
  vec3 dir = vec3(cos(q.y * 1.5708) * sin(q.x * 3.14159), sin(q.y * 1.5708), cos(q.y * 1.5708) * cos(q.x * 3.14159)); // edges meet: no seam
  vec3 ball = dir * 0.36 * (0.72 + 0.62 * ridged(dir * 2.4 + uSeed));
  vec2 flat2 = q * uHalf;
  vec3 sheet = vec3(flat2, (ridged(vec3(flat2 * 2.6, uSeed)) - 0.45) * 0.11 * uCrease);

  float lag = noise(vec3(q * 1.7, uSeed + 3.0));
  float t = smoothstep(0.0, 1.0, clamp(uUnfold * 1.6 - lag * 0.6, 0.0, 1.0));
  vec3 p = mix(ball, sheet, t);
  p.z += sin(3.14159 * t) * (lag - 0.5) * 0.5;   // half-open panels billow before they settle

  p = rotZ(uRot.z) * rotY(uRot.y) * rotX(uRot.x) * p * uScale + vec3(uOffset, 0.0);
  vWorld = p;
  vUv = q * 0.5 + 0.5;
  float d = 3.0;   // camera distance: the z = 0 plane maps 1:1 onto the viewport
  float w = d - p.z;
  gl_Position = vec4(p.x * d / uView, p.y * d, -p.z * 0.3 * w, w);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec2 vUv;
uniform sampler2D uTex;  // the captured hero
uniform float uVisible;  // share of the hero's height that is on screen (the rest is cropped)
uniform float uFlat;     // 1 = the sheet is exactly the hero: no shading, no paper grain
out vec4 outColor;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (n.z < 0.0) n = -n;
  float diff = max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  float shade = 0.6 + 0.53 * diff;
  float fibre = h(floor(vUv * 700.0)) * 0.035 + h(floor(vUv * vec2(90.0, 1400.0))) * 0.02;
  vec3 hero = texture(uTex, vec2(vUv.x, 1.0 - (1.0 - vUv.y) * uVisible)).rgb;
  vec3 face = gl_FrontFacing ? hero : vec3(0.992, 0.988, 0.978);   // the back of the sheet is blank paper
  outColor = vec4(mix(face * shade - fibre * 0.6, hero, uFlat), 1.0);
}`;

// The black stage behind the paper: a spotlight that flickers on, dust in its beam, violet and
// amber data streaks flowing in towards the centre, a pool of light under the ball, two shockwave
// rings when the paper starts to open, and a fade to white as the sheet becomes the page.
const BG_VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const BG_FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uLight, uFlow, uPool, uOpen, uRing, uWhite;
out vec4 outColor;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
const vec3 VIOLET = vec3(0.55, 0.42, 1.0);
const vec3 AMBER = vec3(1.0, 0.71, 0.15);

// Streaks on a log-polar grid: every cell keeps its place while the grid itself sinks inward.
vec3 stream(vec2 p, float density, float speed, float seed) {
  float r = length(p);
  vec2 lp = vec2(atan(p.y, p.x) / 6.28318 * density, log(r) * density / 6.28318 + uTime * speed);
  vec2 id = floor(lp);
  vec2 f = fract(lp) - 0.5;
  float rnd = h(id + seed);
  if (rnd < 0.82) return vec3(0.0);
  float d = abs(f.x - (h(id + seed + 7.0) - 0.5) * 0.6);
  float tail = pow(clamp(0.5 - f.y, 0.0, 1.0), 2.5);
  float line = smoothstep(0.1, 0.0, d) * tail;
  vec3 col = rnd > 0.97 ? AMBER : (rnd > 0.9 ? vec3(0.75, 0.8, 1.0) : VIOLET);
  return col * line * smoothstep(0.06, 0.32, r);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float r = length(p);
  vec3 col = vec3(0.0);

  col += (stream(p, 64.0, 0.55, 1.0) * 0.9 + stream(p * 1.7, 40.0, 0.35, 9.0) * 0.5) * uFlow * (1.0 - 0.6 * uOpen);

  float down = 0.5 - p.y;
  float width = 0.05 + down * 0.3;
  float beam = smoothstep(width, width * 0.15, abs(p.x)) * smoothstep(1.05, 0.1, down);
  vec2 dc = floor(gl_FragCoord.xy / 3.0 + vec2(0.0, uTime * 6.0));
  float dust = step(0.996, h(dc)) * 0.8;
  col += vec3(0.92, 0.9, 1.0) * beam * (0.13 + dust) * uLight;

  vec2 pc = vec2(p.x, (p.y + 0.15) * 3.4);
  col += vec3(0.85, 0.82, 1.0) * exp(-dot(pc, pc) * 26.0) * 0.32 * uLight * uPool * (1.0 - uOpen);
  col *= 1.0 - 0.85 * exp(-dot(pc, pc) * 110.0) * uPool * (1.0 - uOpen);

  for (int k = 0; k < 2; k++) {
    float rt = uRing - float(k) * 0.2;
    if (rt > 0.0) {
      float ring = exp(-pow((r - rt * 0.8) * 55.0, 2.0)) * exp(-rt * 1.6);
      col += (k == 0 ? VIOLET : AMBER) * ring * 1.3;
    }
  }

  col *= smoothstep(1.1, 0.25, length(p * vec2(0.85, 1.25)));
  outColor = vec4(mix(col, vec3(1.0), uWhite), 1.0);
}`;

const LEAD = 0.9;   // seconds of black stage before the paper drops in (longer if the capture is slow)
const OPEN_AT = 0.95; // timeline second at which the paper starts to unfold

export default function PaperIntro({ onYear }: { onYear: (intro: YearIntro) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<() => void>(() => {});

  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.intro !== 'play') return;
    (window as Window & { __nxIntro?: boolean }).__nxIntro = true; // stops the failsafe in layout.tsx
    const heroEl = document.querySelector<HTMLElement>('.home-hero-wrap');
    const canvas = canvasRef.current!;
    const gl = canvas.getContext('webgl2', { antialias: true });
    const compile = (type: number, src: string) => {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const link = (vert: string, frag: string) => {
      const pr = gl!.createProgram()!;
      gl!.attachShader(pr, compile(gl!.VERTEX_SHADER, vert));
      gl!.attachShader(pr, compile(gl!.FRAGMENT_SHADER, frag));
      gl!.linkProgram(pr);
      if (!gl!.getProgramParameter(pr, gl!.LINK_STATUS)) throw new Error(gl!.getProgramInfoLog(pr) ?? 'link');
      return pr;
    };
    let prog: WebGLProgram, bgProg: WebGLProgram;
    try {
      if (!gl || !heroEl) throw new Error('no webgl2');
      prog = link(VERT, FRAG);
      bgProg = link(BG_VERT, BG_FRAG);
    } catch {
      // WebGL2 or shader compilation can fail on older or constrained devices. Keep the paper
      // intro through a lightweight CSS fallback, then reveal the fully live page.
      html.dataset.intro = 'fallback';
      onYear('assemble');
      let active = true;
      let fallbackTimer = 0;
      const finishFallback = () => {
        if (!active) return;
        active = false;
        window.clearTimeout(fallbackTimer);
        window.removeEventListener('keydown', onFallbackKey);
        html.dataset.intro = 'done';
        skipRef.current = () => {};
      };
      const onFallbackKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') finishFallback();
      };
      skipRef.current = finishFallback;
      window.addEventListener('keydown', onFallbackKey);
      fallbackTimer = window.setTimeout(finishFallback, 2800);
      return () => {
        active = false;
        window.clearTimeout(fallbackTimer);
        window.removeEventListener('keydown', onFallbackKey);
        if (html.dataset.intro === 'fallback') delete html.dataset.intro;
        skipRef.current = () => {};
      };
    }
    onYear('none'); // the captured hero must show 2K27 complete, as the live hero will after the handoff

    // Stage: one triangle that covers the screen.
    const bgVao = gl.createVertexArray();
    gl.bindVertexArray(bgVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const bgPos = gl.getAttribLocation(bgProg, 'aPos');
    gl.enableVertexAttribArray(bgPos);
    gl.vertexAttribPointer(bgPos, 2, gl.FLOAT, false, 0, 0);
    const b = (name: string) => gl.getUniformLocation(bgProg, name);
    const bRes = b('uRes'), bTime = b('uTime'), bLight = b('uLight'), bFlow = b('uFlow'), bPool = b('uPool');
    const bOpen = b('uOpen'), bRing = b('uRing'), bWhite = b('uWhite');

    // Paper: 161² vertices, fine enough that the flat-shaded facets read as paper, still Uint16-indexable.
    const N = 160;
    const grid = new Float32Array((N + 1) * (N + 1) * 2);
    for (let y = 0, k = 0; y <= N; y++) for (let x = 0; x <= N; x++) { grid[k++] = (x / N) * 2 - 1; grid[k++] = (y / N) * 2 - 1; }
    const index = new Uint16Array(N * N * 6);
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = y * (N + 1) + x, bb = a + 1, c = a + N + 1, d = c + 1;
      index.set([a, bb, c, bb, d, c], k); k += 6;
    }
    gl.useProgram(prog);
    const paperVao = gl.createVertexArray();
    gl.bindVertexArray(paperVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const u = (name: string) => gl.getUniformLocation(prog, name);
    const uView = u('uView'), uHalf = u('uHalf'), uOffset = u('uOffset'), uUnfold = u('uUnfold'), uCrease = u('uCrease');
    const uScale = u('uScale'), uRot = u('uRot'), uFlat = u('uFlat'), uVisible = u('uVisible');
    gl.uniform1f(u('uSeed'), Math.random() * 20);
    gl.uniform1i(u('uTex'), 0);
    gl.clearColor(0, 0, 0, 1);

    // Everything the timeline animates; the render loop just reads it.
    const s = { light: 0, flow: 0, appear: 0, open: 0, grow: 0, flat: 0, white: 0 };
    const hero = { cx: 0, cy: 0, hx: 1, hy: 1, visible: 1 };
    let ready = false;
    let revealed = false;
    let raf = 0;
    let start = 0;
    let tl: gsap.core.Timeline | null = null;
    let revealTl: gsap.core.Timeline | null = null;
    const stage = gsap.timeline()
      .to(s, { flow: 1, duration: 1, ease: 'power1.out' }, 0.2)
      .to(s, { light: 1, duration: 0.45, ease: 'steps(6)' }, 0.1); // stutters on like a stage light

    // The hero's on-screen rectangle (the part inside the viewport), in world units.
    const measure = () => {
      const r = heroEl.getBoundingClientRect();
      const W = canvas.clientWidth, H = canvas.clientHeight;
      const bottom = Math.min(r.bottom, H);
      hero.hx = r.width / H;
      hero.hy = (bottom - r.top) / H;
      hero.cx = ((r.left + r.width / 2) / W * 2 - 1) * (W / H);
      hero.cy = 1 - (r.top + bottom) / H;
      hero.visible = (bottom - r.top) / r.height;
    };

    // Stage 4: the live hero is in place under the sheet; bring in the nav and the rest of the page.
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      tl?.kill();
      stage.kill();
      cancelAnimationFrame(raf);
      html.dataset.intro = 'reveal';
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      const below = '#top > :not(.home-hero-wrap)';
      revealTl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          gsap.set(['.nx-nav', '.hero-aurora', below], { clearProps: 'opacity,transform' });
          gsap.set(html, { clearProps: 'backgroundColor' });
          html.dataset.intro = 'done';
        },
      })
        .fromTo('.nx-nav', { opacity: 0, yPercent: -100 }, { opacity: 1, yPercent: 0, duration: 0.7 })
        .fromTo('.hero-aurora', { opacity: 0 }, { opacity: 1, duration: 1.2, ease: 'power1.inOut' }, 0.15)
        .fromTo(below, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12 }, 0.25);
    };
    skipRef.current = reveal;

    // Stages 1–3 once the hero is captured; the stage keeps playing until then.
    const play = () => {
      if (revealed) return;
      const elapsed = (performance.now() - start) / 1000;
      tl = gsap.timeline({ delay: Math.max(0, LEAD - elapsed), onComplete: reveal })
        .to(s, { appear: 1, duration: 0.75, ease: 'back.out(1.7)' }, 0)
        .to(s, { open: 1, duration: 1.75, ease: 'power3.inOut' }, OPEN_AT)
        .to(s, { grow: 1, duration: 1.2, ease: 'power3.inOut' }, 2.4)
        .to(s, { flat: 1, duration: 0.5, ease: 'power1.in' }, 3.1)
        .to(s, { white: 1, duration: 0.8, ease: 'power2.inOut' }, 2.8)
        .to(html, { backgroundColor: '#ffffff', duration: 0.8 }, 2.8); // the scrollbar gutter, outside the canvas
    };

    const draw = (now: number) => {
      if (!start) start = now;
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; measure(); }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(bgProg);
      gl.bindVertexArray(bgVao);
      gl.disable(gl.DEPTH_TEST);
      gl.uniform2f(bRes, w, h);
      gl.uniform1f(bTime, t);
      gl.uniform1f(bLight, s.light);
      gl.uniform1f(bFlow, s.flow);
      gl.uniform1f(bPool, Math.min(1, s.appear * 1.4));
      gl.uniform1f(bOpen, s.open);
      gl.uniform1f(bRing, tl ? tl.time() - OPEN_AT : -1);
      gl.uniform1f(bWhite, s.white);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (ready) {
        const keep = 1 - s.grow;
        gl.useProgram(prog);
        gl.bindVertexArray(paperVao);
        gl.enable(gl.DEPTH_TEST);
        gl.uniform1f(uView, w / h);
        gl.uniform2f(uHalf, hero.hx, hero.hy);
        gl.uniform2f(uOffset, hero.cx * s.grow, hero.cy * s.grow);
        gl.uniform1f(uVisible, hero.visible);
        gl.uniform1f(uUnfold, s.open);
        gl.uniform1f(uCrease, keep);
        gl.uniform1f(uScale, 0.5 * s.appear + 0.1 * s.open + (1 - 0.5 * s.appear - 0.1 * s.open) * s.grow);
        gl.uniform3f(uRot,
          (0.55 + Math.sin(t * 1.4) * 0.12 + (0.24 - 0.55) * s.open) * keep,
          (2.2 + t * 0.7 + (-0.32 - 2.2 - t * 0.7) * s.open) * keep,
          (0.4 + (0.07 - 0.4) * s.open) * keep);
        gl.uniform1f(uFlat, s.flat);
        gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    // Print the live hero onto the sheet. The aurora and pointer trail are live canvases that do
    // not copy; they are left out here and the aurora fades in after the handoff.
    let cancelled = false;
    const giveUp = window.setTimeout(reveal, 6000);
    // Print only once 2K27 (a canvas that draws after its fonts load) has pixels; give up waiting after 2s.
    const yearDrawn = () => {
      const c = heroEl.querySelector<HTMLCanvasElement>('.tech-text-canvas');
      if (!c || (c.width === 300 && c.height === 150)) return false; // still the default size: not laid out yet
      const px = c.getContext('2d')?.getImageData(0, 0, c.width, c.height).data;
      for (let i = 3; px && i < px.length; i += 64) if (px[i]) return true;
      return false;
    };
    const settle = (since: number) => new Promise<void>((done) => {
      const check = () => (yearDrawn() || performance.now() - since > 2000 ? done() : setTimeout(check, 150));
      check();
    });
    document.fonts.ready
      .then(() => settle(performance.now()))
      .then(() => new Promise((r) => requestAnimationFrame(r)))
      .then(() => {
        const rect = heroEl.getBoundingClientRect();
        const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2, max / rect.height, max / rect.width);
        return toCanvas(heroEl, {
          pixelRatio,
          backgroundColor: '#ffffff',
          filter: (node) => !(node instanceof HTMLElement && (node.classList.contains('hero-aurora') || node.classList.contains('hero-cursor'))),
        });
      })
      .then((shot) => {
        if (cancelled || revealed) return;
        clearTimeout(giveUp);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, shot);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        measure();
        ready = true;
        play();
      })
      .catch(reveal); // capture failed: skip straight to the page

    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') reveal(); };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(giveUp);
      window.removeEventListener('keydown', onKey);
      stage.kill();
      tl?.kill();
      revealTl?.progress(1); // never leave the page half-revealed
    };
  }, [onYear]);

  return (
    <div className="paper-intro">
      <canvas ref={canvasRef} className="paper-intro-canvas" aria-hidden="true" />
      <div className="paper-intro-fallback-sheet" aria-hidden="true" />
      <button type="button" className="paper-intro-skip" onClick={() => skipRef.current()}>
        Skip intro
      </button>
    </div>
  );
}
