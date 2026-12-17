try { localStorage.removeItem('poems-marks'); } catch {}
'use strict';
/* Your song: put the file next to this one and write its name here, e.g. 'song.mp3'. Empty means no button. */
const SONG = '';

document.documentElement.classList.add('js');
const $ = i => document.getElementById(i), one = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const move = (e, frames, o) => calm ? null : e.animate(frames, o);

/* ---------- the opening: hair. It falls, the two messages land on it, it greys, and it parts when you scroll. ---------- */
(() => {
  const root = document.documentElement, sec = $('open'), stage = one('.stage'), cv = $('hair'), g = calm ? null : cv.getContext('webgl', { alpha: true, antialias: true }), nav = one('#open nav'), hint = one('.hint'), ms = all('.msg', sec);
  if (!g) return; root.classList.add('epic');
  const N = 15, SUB = 3, M = (N - 1) * SUB + 1, rnd = (a, b) => a + Math.random() * (b - a), clamp = v => Math.min(1, Math.max(0, v)), ease = t => t * t * (3 - 2 * t);
  /* layers: the mass of hair, dark hairs, single hairs, the hairs that catch the light */
  const kinds = [{ w: [6, 10], gap: 2.6 }, { w: [.8, 1.8], gap: 4 }, { w: [1, 2.4], gap: 2.6 }, { w: [.6, 1.3], gap: 5.5 }];
  const sh = (t, q) => { const x = g.createShader(t); g.shaderSource(x, q); g.compileShader(x); return x; }, pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec3 a;attribute vec3 b;uniform vec2 s;varying vec4 v;varying float h;void main(){gl_Position=vec4(a.x/s.x*2.-1.,1.-a.y/s.y*2.,0.,1.);v=vec4(a.y/s.y+b.z,a.z,b.x,b.y);h=b.z;}'));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, `precision mediump float;varying vec4 v;varying float h;
float bump(float y,float c,float w){float d=(y-c)/w;return exp(-d*d);}
void main(){float k=v.z,t=v.y;vec3 a,b;
if(k<.5){a=vec3(.056,.052,.058);b=vec3(.60,.60,.615);}else if(k<1.5){a=vec3(0.);b=vec3(.38,.38,.4);}else if(k<2.5){a=vec3(.19,.175,.18);b=vec3(.84,.84,.855);}else{a=vec3(.41,.38,.385);b=vec3(1.);}
float shine=.74+1.15*bump(v.x,.27,.1)+.75*bump(v.x,.76,.09)+.1*bump(v.x,.5,.1);shine=mix(shine,1.+(shine-1.)*.4,t);
vec3 c=mix(a,b,t)*shine;if(k<.5)c*=1.-.45*v.w*v.w;gl_FragColor=vec4(min(c,1.),1.);}`));
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) { root.classList.remove('epic'); return; } g.useProgram(pr);
  const A = g.getAttribLocation(pr, 'a'), B = g.getAttribLocation(pr, 'b'), U = g.getUniformLocation(pr, 's'), bufA = g.createBuffer(), bufB = g.createBuffer(), bufI = g.createBuffer(); let dyn, count = 0;
  let W = 0, H = 0, dpr = 1, hairs = [], on = false, last = 0, born = 0, grey = -1, gx = 0, gy = 0, home = [], q = 0, pts = new Map();
  function build() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || (w === W && Math.abs(h - H) < 130 && H)) return;
    W = w; H = h; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
    const wide = W > 700, per = wide ? Math.max(1.5, W / 560) : 1; hairs = [];
    kinds.forEach((k, c) => { for (let x = -40; x < W + 40; x += k.gap * per * rnd(.6, 1.4)) hairs.push({ c, x, w: rnd(...k.w) * (wide ? per * .85 : 1), ph: x * .011 + rnd(-.35, .35), amp: rnd(5, 13) + W * .006, fq: rnd(.62, .8), late: rnd(0, .45), g: rnd(0, 1), t: 0, o: new Float32Array(N), v: new Float32Array(N), side: x < W / 2 ? -1 : 1, edge: rnd(50, 110) }); });
    hairs.length = Math.min(hairs.length, Math.floor(65535 / (M * 2)));
    const n = hairs.length, st = new Float32Array(n * M * 6), ix = new Uint16Array(n * (M - 1) * 6); dyn = new Float32Array(n * M * 6); count = ix.length;
    hairs.forEach((s, i) => { const sh = rnd(-.035, .035); for (let j = 0; j < M; j++) { const q = (i * M + j) * 6, a = (i * M + j) * 2; st.set([s.c, -1, sh, s.c, 1, sh], q); if (j < M - 1) ix.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], (i * (M - 1) + j) * 6); } });
    g.viewport(0, 0, cv.width, cv.height); g.uniform2f(U, W, H); g.bindBuffer(g.ARRAY_BUFFER, bufB); g.bufferData(g.ARRAY_BUFFER, st, g.STATIC_DRAW); g.enableVertexAttribArray(B); g.vertexAttribPointer(B, 3, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ARRAY_BUFFER, bufA); g.bufferData(g.ARRAY_BUFFER, dyn, g.DYNAMIC_DRAW); g.enableVertexAttribArray(A); g.vertexAttribPointer(A, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, bufI); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
    if (grey > 0 && performance.now() - grey > 4000) hairs.forEach(s => { if (s.g < .93) s.t = 1; });
    /* where each message rests once the hair has opened, and how big it lands first */
    ms.forEach(m => { m.style.transform = 'none'; }); const sr = stage.getBoundingClientRect();
    home = ms.map((m, i) => { const r = m.getBoundingClientRect(), s = Math.min(W > 700 ? 2.1 : 1.6, (W - 24) / r.width * (W > 700 ? .62 : 1)), cx = r.left - sr.left + r.width / 2, cy = r.top - sr.top + r.height / 2; const tx = i ? 14 + r.width * s / 2 : W - 14 - r.width * s / 2; return { s, dx: tx - cx, dy: H * (i ? .6 : .36) - cy }; });
  }
  const curve = (s, y, t) => Math.sin(y * 5.2 * s.fq + s.ph + t * .35) * s.amp * (.25 + y) + Math.sin(y * 11 + s.ph * 2.3 + t * .6) * s.amp * .22;
  function frame(now) {
    if (!on) return; const dt = Math.min(.033, (now - last) / 1000 || .016), t = now / 1000, age = (now - born) / 1000; last = now;
    const open = ease(clamp((q - .12) / .6)), dy = H * 1.12 / (N - 1);
    if (grey < 0 && age > 3.1) { grey = now; gx = W * .2; gy = H * .6; }
    const gs = grey < 0 ? -1 : (now - grey) / 1000;
    let d = 0;
    for (const s of hairs) {
      if (gs >= 0 && s.t < 1 && s.g < .93) { const far = Math.abs(s.x - gx) / Math.max(W, 500); if (gs > far * 1.5 + s.g * 1.5) s.t = Math.min(1, s.t + dt * 1.1); }
      const { o, v } = s, gone = open * (s.side < 0 ? -(s.x + s.edge) : W - s.x + s.edge), len = ease(clamp((age - s.late) / 1.15)) * (N - 1);
      for (let j = 0; j < N; j++) {
        const f = j / (N - 1), up = j ? o[j - 1] : gone, dn = j < N - 1 ? o[j + 1] : o[j]; let ac = (gone - o[j]) * (26 - 17 * f) + ((up + dn) / 2 - o[j]) * 130 - v[j] * 5.2;
        for (const p of pts.values()) { const X = s.x + o[j] - p.x, Y = j * dy - p.y, r = (X * X + Y * Y * .22) / p.r; if (r < 4) { const k = Math.exp(-r * 1.6); ac += k * (p.vx * 22 + Math.sign(X || 1) * 3600 * Math.exp(-r * 1.5)); } }
        v[j] += ac * dt; o[j] += v[j] * dt;
      }
      for (let j = 0; j < M; j++) {
        const f = Math.min(j / SUB, len), i = Math.min(N - 2, Math.floor(f)), k = f - i, a = o[i], b = o[i + 1], z = o[i > 0 ? i - 1 : 0], e = o[i < N - 2 ? i + 2 : N - 1], y = f / (N - 1);
        const x = s.x + curve(s, y, t) + .5 * (2 * a + (b - z) * k + (2 * z - 5 * a + 4 * b - e) * k * k + (3 * a - z - 3 * b + e) * k * k * k), w = s.w / 2 * (len < N - 1 ? Math.min(1, (len - f) / 1.5) : 1);
        dyn[d++] = x - w; dyn[d++] = f * dy - 4; dyn[d++] = s.t; dyn[d++] = x + w; dyn[d++] = f * dy - 4; dyn[d++] = s.t;
      }
    }
    g.clear(g.COLOR_BUFFER_BIT); g.bufferSubData(g.ARRAY_BUFFER, 0, dyn); g.drawElements(g.TRIANGLES, count, g.UNSIGNED_SHORT, 0);
    for (const p of pts.values()) p.vx *= .82;
    /* the messages land large, then settle into place as the hair opens */
    ms.forEach((m, i) => { const k = clamp((age - (i ? 2.9 : 1.15)) / .55), b = 1 - Math.pow(1 - k, 3) * Math.cos(k * 5), h = home[i], e = 1 - open; m.style.opacity = Math.max(clamp(k * 4), open); m.style.transform = `translate(${h.dx * e}px,${h.dy * e}px) scale(${(1 + (h.s - 1) * e) * (open > .5 ? 1 : .6 + .4 * b)})`; });
    hint.style.opacity = clamp((age - 4.4) * 2) * (1 - clamp(q * 8)); nav.style.opacity = clamp(open * 5); nav.style.pointerEvents = open > .6 ? '' : 'none';
    requestAnimationFrame(frame);
  }
  const read = () => { const r = sec.getBoundingClientRect(); q = clamp(-r.top / (r.height - H || 1)); };
  const push = (id, x, y) => { const r = stage.getBoundingClientRect(), p = pts.get(id), X = x - r.left, Y = y - r.top; if (p) { p.vx = Math.max(-260, Math.min(260, p.vx + (X - p.x) * 5)); p.x = X; p.y = Y; } else pts.set(id, { x: X, y: Y, vx: 0, r: W > 700 ? 5200 : 2600 }); };
  stage.addEventListener('touchstart', e => { for (const k of e.changedTouches) push(k.identifier, k.clientX, k.clientY); }, { passive: true });
  stage.addEventListener('touchmove', e => { for (const k of e.changedTouches) push(k.identifier, k.clientX, k.clientY); }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) stage.addEventListener(n, e => { for (const k of e.changedTouches) pts.delete(k.identifier); }, { passive: true });
  stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') push('m', e.clientX, e.clientY); }); stage.addEventListener('pointerleave', () => pts.delete('m'));
  nav.addEventListener('focusin', () => { if (q < .7) scrollTo(0, sec.offsetTop + (sec.offsetHeight - H) * .85); });
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', () => { build(); read(); }); document.fonts?.ready.then(() => { W = 0; build(); });
  cv.addEventListener('webglcontextlost', () => { on = false; root.classList.remove('epic'); [...ms, nav, hint].forEach(e => e.removeAttribute('style')); });
  build(); read(); if (q > .1) { born = -1e5; }
  new IntersectionObserver(es => { const was = on; on = es[es.length - 1].isIntersecting; if (on && !was) { last = performance.now(); if (!born) born = last; requestAnimationFrame(frame); } }).observe(stage);
})();

/* ---------- words that do what they say ---------- */
const press = (b, v) => b.setAttribute('aria-pressed', v);
const swap = (img, name, alt) => { img.src = `img/${name}.webp`; if (alt) img.alt = alt; };
const toggle = (sec, cls) => b => press(b, $(sec).classList.toggle(cls));

/* booba: the pictures change month */
const months = { october: [['mask', .75], ['toys', .75], ['zohar', .75], ['board', 1.333]], november: [['donuts', .75], ['candles', .75], ['gingy', .75], ['pool', 1.333]] };
const alts = { mask: 'Selfie in a face mask and sunglasses', toys: 'Plush toys in a white bed', zohar: 'Coffee, candles and a book', board: 'A dog looking at a drawing', donuts: 'Sugared doughnuts', candles: 'Lit candles', gingy: 'Ink drawing taped to a wall', pool: 'Hands racking pool balls' };
const month = m => () => all('#booba img').forEach((im, i) => setTimeout(() => swap(im, months[m][i][0], alts[months[m][i][0]]), calm ? 0 : i * 110));

/* ---------- the doll: a paper doll made of rubber. Pull it, comb it, swirl it, dress it. ---------- */
const GX = 45, GY = 60;
class Dolly {
  constructor(box) {
    this.img = one('img', box); this.asp = 4 / 3; const c = this.c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    const gl = this.gl = c.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true }); if (!gl) return;
    const n = this.n = (GX + 1) * (GY + 1); this.p = new Float32Array(n * 2); this.u = new Float32Array(n * 2); this.v = new Float32Array(n * 2); this.h = new Float32Array(n * 2); this.o = new Float32Array(n * 2); this.m = new Float32Array(n); this.w = new Float32Array(n);
    for (let y = 0, i = 0; y <= GY; y++) for (let x = 0; x <= GX; x++, i++) { const X = this.p[i * 2] = x / GX, Y = this.p[i * 2 + 1] = y / GY, e = Math.min(X, 1 - X, Y, 1 - Y); this.m[i] = Math.min(1, e / .07) ** 2 * (3 - 2 * Math.min(1, e / .07)); }
    const ix = new Uint16Array(GX * GY * 6); for (let y = 0, k = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y * (GX + 1) + x; ix.set([i, i + 1, i + GX + 1, i + 1, i + GX + 2, i + GX + 1], k); k += 6; } this.ni = ix.length;
    const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a,b;varying vec2 t;void main(){t=a;gl_Position=vec4(b.x*2.-1.,1.-b.y*2.,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 t;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,t);}'));
    gl.linkProgram(pr); gl.useProgram(pr); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const buf = (name, d, use) => { const B = gl.createBuffer(), l = gl.getAttribLocation(pr, name); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, d, use); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return B; };
    buf('a', this.p, gl.STATIC_DRAW); this.B = buf('b', this.o, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    /* keep the photo's own wide colours */
    if (matchMedia('(color-gamut: p3)').matches) try { gl.drawingBufferColorSpace = 'display-p3'; gl.unpackColorSpace = 'display-p3'; } catch {}
    this.tw = { x: .5, y: .4, a: 0, v: 0 }; this.grab = null; this.on = false;
    const load = () => { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.img); this.read(); if (!c.isConnected) { box.append(c); box.classList.add('live'); } this.size(); this.wake(); } catch { c.remove(); box.classList.remove('live'); } };
    this.img.loading = 'eager'; this.img.addEventListener('load', load); if (this.img.complete && this.img.naturalWidth) load();
    new ResizeObserver(() => { this.size(); this.wake(); }).observe(box);
  }
  at(e) { const r = this.c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  /* is the finger on her, or on the white around her? */
  hit(e) { const [x, y] = this.at(e); return !!this.map && x >= 0 && x < 1 && y >= 0 && y < 1 && this.map[(Math.floor(y * 40) * 30 + Math.floor(x * 30)) * 4 + 3] > 12; }
  read() { const k = document.createElement('canvas'); k.width = 30; k.height = 40; const q = k.getContext('2d'); q.drawImage(this.img, 0, 0, 30, 40); this.map = q.getImageData(0, 0, 30, 40).data; }
  size() { const r = this.img.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return; this.asp = r.height / r.width; const w = Math.round(r.width * d), h = Math.round(r.height * d); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.gl.viewport(0, 0, w, h); } }
  hold(x, y, id) {
    this.grab = { id, x, y, dx: 0, dy: 0, far: 0, tool }; const { p, w, n, asp } = this;
    for (let i = 0; i < n; i++) { const a = p[i * 2] - x, b = (p[i * 2 + 1] - y) * asp; w[i] = Math.exp(-(a * a + b * b) / .035); }
    if (tool === 'swirl') Object.assign(this.tw, { x, y }); this.wake();
  }
  drag(x, y) {
    const g = this.grab, mx = x - g.x - g.dx, my = y - g.y - g.dy, { p, h, m, n, asp } = this; g.dx += mx; g.dy += my; g.lx = g.dx; g.ly = g.dy; { const L = Math.hypot(g.dx, g.dy), q = .3 * Math.tanh(L / .3) / (L || 1); g.lx *= q; g.ly *= q; } g.far += Math.hypot(mx, my);
    if (g.tool === 'swirl') { this.tw.x = x; this.tw.y = y; }
    if (g.tool === 'comb') { const len = Math.hypot(mx, my * asp) || 1e-6, nx = -my * asp / len, ny = mx / len; for (let i = 0; i < n; i++) { const a = p[i * 2] + h[i * 2] - x, b = (p[i * 2 + 1] + h[i * 2 + 1] - y) * asp, q = a * nx + b * ny, f = Math.exp(-(a * a + b * b) / .02) * (.35 + .65 * (.5 + .5 * Math.cos(q * 44))) * m[i] * .6; const X = i * 2; h[X] += mx * f; h[X + 1] += my * f; const L = Math.hypot(h[X], h[X + 1]); if (L > .11) { h[X] *= .11 / L; h[X + 1] *= .11 / L; } } }
    this.wake();
  }
  drop() { const g = this.grab; this.grab = null; if (g.tool === 'pull' && g.far < .02) this.poke(g.x, g.y, 1.5); this.wake(); }
  poke(x, y, k) { const { p, v, n, asp } = this; for (let i = 0; i < n; i++) { const a = p[i * 2] - x, b = (p[i * 2 + 1] - y) * asp, f = Math.exp(-(a * a + b * b) / .02) * k * 5; v[i * 2] += a * f * 3; v[i * 2 + 1] += b / asp * f * 3; } this.wake(); }
  /* the doll moves by herself, to show how a tool works */
  show(path, t = tool) { if (calm || !this.gl || this.grab || !this.c.isConnected) return; const was = tool; tool = t; this.hold(path[0][0], path[0][1], 'self'); tool = was; let i = 0; const go = () => { if (this.grab?.id !== 'self') return; const f = ++i / 34; if (f > 1) return this.drop(); const k = f * (path.length - 1), a = path[Math.floor(k)], b = path[Math.min(path.length - 1, Math.floor(k) + 1)], r = k % 1; this.drag(a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r); requestAnimationFrame(go); }; go(); }
  wake() { if (!this.on && this.gl && this.c.isConnected) { this.on = true; this.last = 0; requestAnimationFrame(t => this.frame(t)); } }
  frame(t) {
    const dt = Math.min(.033, this.last ? (t - this.last) / 1000 : .016); this.last = t; const { u, v, h, o, p, m, w, n, tw, asp } = this, g = this.grab, pull = g && g.tool === 'pull'; let e = 0;
    for (let s = 0; s < 2; s++) { const q = dt / 2; for (let i = 0; i < n * 2; i++) { const tx = pull ? w[i >> 1] * (i & 1 ? g.ly || 0 : g.lx || 0) : 0, k = pull ? 420 : 150, c = pull ? 30 : 5.5; v[i] += ((tx - u[i]) * k - v[i] * c) * q; u[i] += v[i] * q; } if (g?.tool === 'swirl') { tw.v += ((2.1 - tw.a) * 9 - tw.v) * q * 5; tw.a += tw.v * q; } else { tw.v += (-tw.a * 60 - tw.v * 4.5) * q; tw.a += tw.v * q; } }
    const fade = g?.tool === 'comb' ? 1 : Math.exp(-dt * .35);
    for (let i = 0; i < n; i++) {
      const X = i * 2, Y = X + 1; h[X] *= fade; h[Y] *= fade; let x = p[X] + (u[X] + h[X]) * m[i], y = p[Y] + (u[Y] + h[Y]) * m[i];
      if (Math.abs(tw.a) > .001) { const a = x - tw.x, b = (y - tw.y) * asp, r = tw.a * Math.exp(-(a * a + b * b) / .045) * m[i], s = Math.sin(r), c = Math.cos(r); x = tw.x + a * c - b * s; y = tw.y + (a * s + b * c) / asp; }
      o[X] = x; o[Y] = y; e = Math.max(e, Math.abs(u[X]), Math.abs(u[Y]), Math.abs(h[X]), Math.abs(h[Y]), Math.abs(v[X]) * .05, Math.abs(v[Y]) * .05);
    }
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.B); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, this.ni, gl.UNSIGNED_SHORT, 0);
    if (g || e > .0006 || Math.abs(tw.a) + Math.abs(tw.v) * .05 > .003) requestAnimationFrame(q => this.frame(q)); else this.on = false;
  }
}
let tool = 'pull', wear = 1; const outfits = ['doll1', 'doll2', 'doll3', 'doll4'], looks = outfits.length, dots = one('#doll .dots'), label = n => `Me as a doll, outfit ${n}. Pull, comb or swirl me.`;
const dolls = all('.dolly').map(b => new Dolly(b)), pair = one('#doll .pair'); let held = null;
const under = e => document.body.classList.contains('drawing') ? null : [...dolls].reverse().find(d => d.c.offsetWidth && d.hit(e));
/* touching her plays, touching the white beside her scrolls */
pair.addEventListener('touchstart', e => { if (under(e.changedTouches[0]) && e.cancelable) e.preventDefault(); }, { passive: false });
pair.onpointerdown = e => { if (held || e.button) return; const d = under(e); if (!d || (d.grab && d.grab.id !== 'self')) return; if (e.pointerType === 'mouse') e.preventDefault(); try { pair.setPointerCapture(e.pointerId); } catch {} held = d; pair.classList.add('held'); d.hold(...d.at(e), e.pointerId); };
pair.onpointermove = e => { if (held) { if (held.grab?.id === e.pointerId) held.drag(...held.at(e)); } else if (e.pointerType === 'mouse') pair.classList.toggle('over', !!under(e)); };
pair.onpointerup = pair.onpointercancel = e => { if (held?.grab?.id === e.pointerId) { held.drop(); held = null; pair.classList.remove('held'); } };
function pick(t) { tool = tool === t ? 'pull' : t; press(one('[data-do=comb]'), tool === 'comb'); press(one('[data-do=swirl]'), tool === 'swirl'); one('#doll .tool').textContent = { pull: 'Pull', comb: 'Comb', swirl: 'Swirl' }[tool]; if (tool === 'comb') dolls.forEach(d => d.show([[.42, .28], [.34, .42], [.3, .6]])); if (tool === 'swirl') dolls.forEach(d => d.show([[.45, .45], [.5, .45]])); }
function dress(n) { wear = (n - 1 + looks) % looks + 1; dolls.forEach((d, i) => { const k = (wear - 1 + i) % looks; swap(d.img, outfits[k], label(k + 1)); if (d.gl) setTimeout(() => d.poke(.5, .5, 2.2), 60); }); all('button', dots).forEach((b, i) => press(b, i + 1 === wear)); }
for (let n = 1; n <= looks; n++) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-label', `Outfit ${n}`); b.onclick = () => dress(n); dots.append(b); }
const hello = new IntersectionObserver(es => { if (es[0].isIntersecting) { hello.disconnect(); setTimeout(() => dolls[0].show([[.48, .5], [.66, .46], [.7, .44]], 'pull'), 500); } }, { threshold: .7 }); hello.observe(one('#doll .pair'));

/* crooked: how far each line leans or bends */
const lean = all('#crooked .in .l');
lean.forEach((l, i) => { const t = i / (lean.length - 1); l.style.setProperty('--t', (i % 2 ? 2.2 : 4.5) + 'deg'); l.style.setProperty('--b', (Math.sin(t * Math.PI) * 14).toFixed(1) + 'px'); l.style.setProperty('--br', (Math.cos(t * Math.PI) * 5).toFixed(1) + 'deg'); });

let gone = 0, back;
const acts = {
  cross: toggle('lines', 'crossed'), white: toggle('lines', 'white'),
  october: month('october'), november: month('november'),
  flip(b) { toggle('double', 'flipped')(b); one('#double .cap span').textContent = $('double').classList.contains('flipped') ? 'Drawing' : 'Painting'; }, space: toggle('double', 'wide'),
  train() { const t = one('.train'), h = innerHeight; move(t, [{ transform: 'rotate(180deg) translateY(0)' }, { transform: `rotate(180deg) translateY(${h * 1.1}px)`, offset: .5 }, { transform: `rotate(180deg) translateY(${-h * 1.1}px)`, offset: .5001 }, { transform: 'rotate(180deg) translateY(0)' }], { duration: 2200, easing: 'cubic-bezier(.5,0,.3,1)' }); },
  left() { clearTimeout(back); gone = (gone + 1) % 4; if (gone) back = setTimeout(() => { gone = 3; acts.left(); }, 3000); const p = one('#tiffany .pics'), far = p.offsetLeft; p.style.zIndex = gone ? 3 : ''; p.style.position = 'relative'; p.style.transform = gone ? `translateX(${-far * gone / 3}px)` : ''; },
  sarah() { const s = $('tiffany'), d = document.createElement('button'); d.type = 'button'; d.className = 'sarahs'; d.setAttribute('aria-label', 'Close'); const n = 4 * Math.floor(s.offsetHeight / (s.offsetWidth / 4 / .75)); for (let i = 0; i < n; i++) { const im = new Image(); im.alt = ''; im.src = `img/${i % 5 % 2 ? 'mirror' : 'night'}.webp`; im.width = 1200; im.height = 1600; d.append(im); move(im, [{ opacity: 0 }, { opacity: 1 }], { duration: 10, delay: i * 45, fill: 'backwards' }); } const bye = () => d.remove(); d.onclick = bye; s.append(d); setTimeout(bye, 3800); },
  once() { $('doll').classList.remove('two'); }, twice() { $('doll').classList.add('two'); },
  dress: () => dress(wear + 1), comb: () => pick('comb'), swirl: () => pick('swirl'),
  tilt: b => { $('crooked').classList.remove('bent'); press(one('[data-do=bend]'), false); toggle('crooked', 'tilted')(b); },
  bend: b => { $('crooked').classList.remove('tilted'); press(one('[data-do=tilt]'), false); toggle('crooked', 'bent')(b); },
  scream: b => press(b, b.closest('.l').classList.toggle('loud')),
  cold() { const c = one('#crooked .in'); c.classList.remove('shiver'); void c.offsetWidth; c.classList.add('shiver'); setTimeout(() => c.classList.remove('shiver'), 1400); },
};
all('.w').forEach(b => { b.onclick = () => acts[b.dataset.do](b); });
dress(1);

/* ---------- tap a picture to see it whole, full screen ---------- */
const big = $('big'), full = one('img', big);
all('main img:not(.dolly img)').forEach(i => { const open = () => { full.src = i.src; full.alt = i.alt; big.showModal(); }; i.onclick = open; i.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }; });
big.onclick = () => big.close();

/* ---------- the marker: draw on any page; marks stay on this device ---------- */
const NS = 'http://www.w3.org/2000/svg', KEY = 'poems-marks-2', secs = all('section'), done = $('done'), undo = $('undo');
let marks = []; try { marks = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(marks.slice(-150))); } catch {} };
const layer = new Map(secs.map(s => { const v = document.createElementNS(NS, 'svg'); v.setAttribute('class', 'ink'); v.setAttribute('aria-hidden', 'true'); s.append(v); return [s.id, v]; }));
const curve = (p, k) => { let d = `M${p[0][0] * k} ${p[0][1] * k}`; for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0] * k} ${p[i][1] * k} ${(p[i][0] + p[i + 1][0]) / 2 * k} ${(p[i][1] + p[i + 1][1]) / 2 * k}`; const z = p[p.length - 1]; return d + `L${z[0] * k} ${z[1] * k + .01}`; };
const width = () => Math.max(5, Math.min(9, innerWidth / 130));
function add(m) { const v = layer.get(m.s); if (!v) return null; const e = document.createElementNS(NS, 'path'); e.setAttribute('d', curve(m.p, v.parentNode.offsetWidth)); e.style.strokeWidth = width(); v.append(e); return e; }
function redraw() { layer.forEach(v => v.replaceChildren()); marks.forEach(add); undo.hidden = !(document.body.classList.contains('drawing') && marks.length); }
let now = null;
const at = (e, s) => { const r = s.getBoundingClientRect(); return [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.width).toFixed(4)]; };
const main = one('main');
main.addEventListener('pointerdown', e => { if (!document.body.classList.contains('drawing') || now || e.button) return; const s = e.target.closest('section'); if (!s) return; e.preventDefault(); try { main.setPointerCapture(e.pointerId); } catch {} const m = { s: s.id, p: [at(e, s)] }; now = { m, s, id: e.pointerId, e: add(m) }; });
main.addEventListener('pointermove', e => { if (!now || e.pointerId !== now.id) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) now.m.p.push(at(q, now.s)); now.e.setAttribute('d', curve(now.m.p, now.s.offsetWidth)); });
const lift = e => { if (!now || e.pointerId !== now.id) return; marks.push(now.m); now = null; keep(); undo.hidden = false; };
main.addEventListener('pointerup', lift); main.addEventListener('pointercancel', lift);
main.addEventListener('click', e => { if (document.body.classList.contains('drawing')) { e.preventDefault(); e.stopPropagation(); } }, true);
const ink = on => { document.body.classList.toggle('drawing', on); done.hidden = !on; undo.hidden = !(on && marks.length); };
all('.draw').forEach(b => { b.onclick = () => ink(true); }); done.onclick = () => ink(false);
undo.onclick = () => { marks.pop(); keep(); redraw(); };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; redraw(); } });
redraw();

if (SONG) {
  const a = new Audio(SONG), b = $('song'); a.loop = true; a.preload = 'none'; b.hidden = false;
  const label = () => { b.textContent = a.paused ? 'Play' : 'Pause'; press(b, !a.paused); };
  a.onplay = a.onpause = label; b.onclick = () => a.paused ? a.play().catch(label) : a.pause();
}
