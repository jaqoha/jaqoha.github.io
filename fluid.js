/* Fluid hover (WebGL2), desktop only.
   A small stable-fluids simulation (velocity, curl, pressure) moves "ink" around.
   Buttons: where the ink is, a copy of the button's hover look is drawn on a canvas laid over it.
   Name ("solid" mode): the canvas draws the letters itself, white where there is no ink and red where
   there is, from ONE text shape, so the two colours can never be out of line with each other.
   The grain on the letter edges is done in the same shader. Loaded only on devices with a mouse (see index.html).
   Exposes window.JQFluid = {ok, attach(el, opts)}. */
(() => {
'use strict';
const probe = document.createElement('canvas').getContext('webgl2');
if (!probe || !probe.getExtension('EXT_color_buffer_float')) { window.JQFluid = { ok: false }; return; }
probe.getExtension('WEBGL_lose_context')?.loseContext();

const VS = `#version 300 es
in vec2 aPos; out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB; uniform vec2 uTexel;
void main(){ vUv=aPos*.5+.5; vL=vUv-vec2(uTexel.x,0.); vR=vUv+vec2(uTexel.x,0.); vT=vUv+vec2(0.,uTexel.y); vB=vUv-vec2(0.,uTexel.y); gl_Position=vec4(aPos,0.,1.); }`;
const H = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o;`;
const FS = {
  splat: H + `uniform sampler2D uT; uniform vec2 uPoint; uniform vec2 uSize; uniform float uR; uniform vec3 uC;
    void main(){ vec2 p=(vUv-uPoint)*uSize; float g=exp(-dot(p,p)/(uR*uR)); vec4 b=texture(uT,vUv); o=vec4(b.rgb+uC*g,1.); }`,
  clampInk: H + `uniform sampler2D uT; void main(){ o=vec4(clamp(texture(uT,vUv).r,0.,3.),0.,0.,1.); }`,
  advect: H + `uniform sampler2D uV; uniform sampler2D uS; uniform vec2 uSize; uniform float uDt; uniform float uDis;
    void main(){ vec2 c=vUv-uDt*texture(uV,vUv).xy/uSize; o=uDis*texture(uS,c); o.a=1.; }`,
  curl: H + `uniform sampler2D uV; void main(){ float L=texture(uV,vL).y,R=texture(uV,vR).y,T=texture(uV,vT).x,B=texture(uV,vB).x; o=vec4(.5*(R-L-T+B),0.,0.,1.); }`,
  vort: H + `uniform sampler2D uV; uniform sampler2D uC; uniform float uK; uniform float uDt;
    void main(){ float L=texture(uC,vL).x,R=texture(uC,vR).x,T=texture(uC,vT).x,B=texture(uC,vB).x,C=texture(uC,vUv).x;
      vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+1e-4; f*=uK*C; f.y*=-1.;
      o=vec4(texture(uV,vUv).xy+f*uDt,0.,1.); }`,
  div: H + `uniform sampler2D uV; void main(){ float L=texture(uV,vL).x,R=texture(uV,vR).x,T=texture(uV,vT).y,B=texture(uV,vB).y; o=vec4(.5*(R-L+T-B),0.,0.,1.); }`,
  press: H + `uniform sampler2D uP; uniform sampler2D uD;
    void main(){ float L=texture(uP,vL).x,R=texture(uP,vR).x,T=texture(uP,vT).x,B=texture(uP,vB).x; o=vec4((L+R+T+B-texture(uD,vUv).x)*.25,0.,0.,1.); }`,
  grad: H + `uniform sampler2D uP; uniform sampler2D uV;
    void main(){ float L=texture(uP,vL).x,R=texture(uP,vR).x,T=texture(uP,vT).x,B=texture(uP,vB).x; o=vec4(texture(uV,vUv).xy-vec2(R-L,T-B),0.,1.); }`,
  scale: H + `uniform sampler2D uT; uniform float uK; void main(){ o=vec4(texture(uT,vUv).rgb*uK,1.); }`,
  show: H + `uniform sampler2D uInk; uniform sampler2D uFill; uniform float uLo; uniform float uHi;
    void main(){ float a=smoothstep(uLo,uHi,texture(uInk,vUv).r); o=texture(uFill,vec2(vUv.x,1.-vUv.y))*a; }`,
  showSolid: H + `uniform sampler2D uInk; uniform sampler2D uFill; uniform float uLo; uniform float uHi;
    uniform vec3 uBase; uniform vec3 uTop; uniform float uGrain; uniform float uDpr; uniform vec2 uCss;
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float A(vec2 uv){ return texture(uFill,vec2(uv.x,1.-uv.y)).a; }
    void main(){
      vec2 p=gl_FragCoord.xy/uDpr; float acc=0.;
      for(int i=0;i<5;i++){ vec2 k = i==0?vec2(0.):i==1?vec2(1.,0.):i==2?vec2(-1.,0.):i==3?vec2(0.,1.):vec2(0.,-1.);
        vec2 c=floor(p+k); vec2 d=(vec2(h1(c),h1(c+37.7))-.5)*uGrain;
        acc+=A(vUv+(k*.7+d)/uCss); }
      float al=smoothstep(.42,.58,acc/5.);
      float a=smoothstep(uLo,uHi,texture(uInk,vUv).r);
      o=vec4(mix(uBase,uTop,a)*al,al); }`,
};

class Surface {
  constructor(el, opts) {
    this.el = el; this.o = opts;
    const c = this.c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    this.pad = opts.solid ? opts.solid.pad : 0;
    c.style.cssText = this.pad
      ? `position:absolute;left:${-this.pad}px;top:${-this.pad}px;width:calc(100% + ${this.pad * 2}px);height:calc(100% + ${this.pad * 2}px);pointer-events:none;opacity:0;transition:opacity .25s`
      : 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit';
    (opts.host || el).append(c); this.live = false;
    this.on = false; this.drainT = 1; this.ex = 0; this.ey = 0; this.px = 0; this.py = 0; this.lx = null; this.ly = null; this.hoverT = 0; this.quiet = 0; this.running = false; this.gl = null;
  }
  /* the element's box, grown by the padding (so grainy edges are not cut off) */
  rect() { const r = this.el.getBoundingClientRect(), p = this.pad; return { left: r.left - p, top: r.top - p, width: r.width ? r.width + p * 2 : 0, height: r.height + p * 2 }; }
  reset() { this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; this.running = false; const c2 = this.c.cloneNode(); this.c.replaceWith(c2); this.c = c2; return this.init(); }
  /* solid mode: start drawing the letters on the canvas and tell the page to hide the HTML ones */
  takeover() { if (!this.o.solid || this.live) return; if (this.gl && this.o.sig && this.o.sig() !== this.sig && !this.reset()) return; if (!this.gl && !this.init()) return; this.draw(); this.live = true; this.c.style.opacity = 1; this.o.solid.onReady(); }
  lost() { this.gl = null; this.running = false; if (this.live) { this.live = false; this.c.style.opacity = 0; this.o.solid.onLost(); } }
  draw() { const gl = this.gl, o = this.o;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (o.solid) this.pass('showSolid', null, (U, tex) => { tex('uInk', this.ink.r.t); tex('uFill', this.fill); gl.uniform1f(U.uLo, o.lo); gl.uniform1f(U.uHi, o.hi);
      gl.uniform3fv(U.uBase, o.solid.base); gl.uniform3fv(U.uTop, o.solid.top); gl.uniform1f(U.uGrain, o.solid.grain); gl.uniform1f(U.uDpr, this.c.width / this.w); gl.uniform2f(U.uCss, this.w, this.h); });
    else this.pass('show', null, (U, tex) => { tex('uInk', this.ink.r.t); tex('uFill', this.fill); gl.uniform1f(U.uLo, o.lo); gl.uniform1f(U.uHi, o.hi); }); }
  init() {
    const r = this.rect(), dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    const c = this.c; c.width = Math.max(2, Math.round(r.width * dpr)); c.height = Math.max(2, Math.round(r.height * dpr));
    const gl = this.gl = c.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: !!this.o.solid });
    if (!gl) return false;
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (this.c === c) this.lost(); });
    gl.getExtension('EXT_color_buffer_float');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const vs = sh(gl.VERTEX_SHADER, VS);
    this.P = {};
    for (const k in FS) {
      const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS[k])); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
      this.P[k] = { p, u };
    }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const simLong = 128, inkLong = 384, asp = r.width / r.height;
    const dims = L => asp >= 1 ? [L, Math.max(8, Math.round(L / asp))] : [Math.max(8, Math.round(L * asp)), L];
    const [sw, sh2] = dims(simLong), [iw, ih] = dims(inkLong);
    this.sim = { w: sw, h: sh2 }; this.inkR = { w: iw, h: ih };
    this.vel = this.dbl(sw, sh2); this.ink = this.dbl(iw, ih); this.prs = this.dbl(sw, sh2);
    this.dvg = this.fbo(sw, sh2); this.crl = this.fbo(sw, sh2);
    this.fill = gl.createTexture(); this.refreshFill();
    return true;
  }
  fbo(w, h) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  dbl(w, h) { const a = this.fbo(w, h), b = this.fbo(w, h); return { r: a, w: b, swap() { const x = this.r; this.r = this.w; this.w = x; } }; }
  refreshFill() {
    const gl = this.gl, cv = document.createElement('canvas');
    cv.width = this.c.width; cv.height = this.c.height;
    const k = cv.width / this.w; const ctx = cv.getContext('2d'); ctx.scale(k, k);
    this.o.paint(ctx, this.rect(), this.w, this.h); this.sig = this.o.sig ? this.o.sig() : '';
    gl.bindTexture(gl.TEXTURE_2D, this.fill);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  pass(name, target, set) {
    const gl = this.gl, P = this.P[name]; gl.useProgram(P.p);
    let unit = 0; const U = P.u;
    const tex = (n, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[n], unit++); };
    set(U, tex);
    if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h); gl.uniform2f(U.uTexel, 1 / target.w, 1 / target.h); }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.uniform2f(U.uTexel, 1 / this.c.width, 1 / this.c.height); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  splat(x, y, dx, dy, ink, rad) {
    const u = x / this.w, v = 1 - y / this.h;
    this.pass('splat', this.vel.w, (U, tex) => { tex('uT', this.vel.r.t); gl2(U, this, u, v, rad, dx, -dy, 0); }); this.vel.swap();
    if (ink) { this.pass('splat', this.ink.w, (U, tex) => { tex('uT', this.ink.r.t); gl2(U, this, u, v, rad, ink, 0, 0); }); this.ink.swap();
      this.pass('clampInk', this.ink.w, (U, tex) => tex('uT', this.ink.r.t)); this.ink.swap(); }
  }
  move(cx, cy) {
    const r = this.rect(); if (!r.width) { this.on = false; return; }
    const o = this.o, x = cx - r.left, y = cy - r.top;
    const near = o.hit ? o.hit(cx, cy) : (x >= -o.reach && y >= -o.reach && x <= r.width + o.reach && y <= r.height + o.reach);
    this.inside = o.hit ? near : (x >= 0 && y >= 0 && x <= r.width && y <= r.height);
    if (near && !this.gl && !this.init()) return;
    if (near && this.gl && (Math.abs(r.width - this.w) > 1 || Math.abs(r.height - this.h) > 1 || (this.lx === null && o.sig && o.sig() !== this.sig))) { if (!this.reset()) return; this.draw(); }
    if (near) {
      if (this.lx !== null) { const dx = x - this.lx, dy = y - this.ly; if (dx || dy) this.queue.push([x, y, dx, dy]); }
      else this.hoverT = 0;
      this.lx = x; this.ly = y; this.quiet = 0; this.wake();
    } else { if (this.lx !== null && this.gl) { this.ex = Math.max(0, Math.min(this.w, x)); this.ey = Math.max(0, Math.min(this.h, y)); this.drainT = 0; const dx = x - this.lx, dy = y - this.ly, k = this.o.exitPush; this.queue.push([this.lx, this.ly, dx * k, dy * k, true]); } this.lx = null; }
    this.on = near; this.px = x; this.py = y;
  }
  off() { this.on = false; this.lx = null; }
  wake() { if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); } }
  frame(now) {
    const gl = this.gl; if (!gl || gl.isContextLost()) { this.running = false; return; }
    const dt = Math.min(.033, (now - this.last) / 1000); this.last = now;
    const o = this.o, S = this.sim;
    for (const [x, y, dx, dy, exit] of this.queue.splice(0)) this.splat(x, y, dx * o.force, dy * o.force, exit ? 0 : (this.inside ? o.trail : o.trail * .35), o.trailR(this.h) * (exit ? 1.6 : 1));
    if (this.on && this.inside) { this.hoverT = Math.min(1, this.hoverT + dt / o.fillTime); const j = o.fillR(this.w, this.h) * .18;
      this.splat(this.px + (Math.random() - .5) * j, this.py + (Math.random() - .5) * j, (Math.random() - .5) * o.stir, (Math.random() - .5) * o.stir, o.pour * dt, o.fillR(this.w, this.h) * (.35 + .65 * this.hoverT)); }
    this.pass('curl', this.crl, (U, tex) => tex('uV', this.vel.r.t));
    this.pass('vort', this.vel.w, (U, tex) => { tex('uV', this.vel.r.t); tex('uC', this.crl.t); gl.uniform1f(U.uK, o.curl); gl.uniform1f(U.uDt, dt); }); this.vel.swap();
    this.pass('div', this.dvg, (U, tex) => tex('uV', this.vel.r.t));
    this.pass('scale', this.prs.w, (U, tex) => { tex('uT', this.prs.r.t); gl.uniform1f(U.uK, .8); }); this.prs.swap();
    for (let i = 0; i < 14; i++) { this.pass('press', this.prs.w, (U, tex) => { tex('uP', this.prs.r.t); tex('uD', this.dvg.t); }); this.prs.swap(); }
    this.pass('grad', this.vel.w, (U, tex) => { tex('uP', this.prs.r.t); tex('uV', this.vel.r.t); }); this.vel.swap();
    const simSize = [S.w, S.h];
    this.pass('advect', this.vel.w, (U, tex) => { tex('uV', this.vel.r.t); tex('uS', this.vel.r.t); gl.uniform2f(U.uSize, this.w, this.h); gl.uniform1f(U.uDt, dt); gl.uniform1f(U.uDis, Math.pow(o.velKeep, dt * 60)); }); this.vel.swap();
    const keep = this.on && this.inside ? o.inkKeep : o.inkDrain;
    this.pass('advect', this.ink.w, (U, tex) => { tex('uV', this.vel.r.t); tex('uS', this.ink.r.t); gl.uniform2f(U.uSize, this.w, this.h); gl.uniform1f(U.uDt, dt); gl.uniform1f(U.uDis, Math.pow(keep, dt * 60)); }); this.ink.swap();
    this.draw();
    if (!this.on && this.drainT < 1) { this.drainT = Math.min(1, this.drainT + dt / o.drainTime); const e = this.drainT * this.drainT, j = this.h * .25, R = (o.drainR || o.fillR)(this.w, this.h);
      this.splat(this.ex + (Math.random() - .5) * j, this.ey + (Math.random() - .5) * j, 0, 0, -o.suck * dt, R * (.2 + 1.3 * e)); }
    if (this.on) this.drainT = 1;
    if (!this.on) this.quiet += dt;
    if (this.quiet > 4) { this.running = false;
      for (const f of [this.ink.r, this.ink.w, this.vel.r, this.vel.w]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.viewport(0, 0, f.w, f.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      this.draw(); return; }
    requestAnimationFrame(t => this.frame(t));
  }
}
function gl2(U, s, u, v, rad, a, b, c) { const gl = s.gl; gl.uniform2f(U.uPoint, u, v); gl.uniform2f(U.uSize, s.w, s.h); gl.uniform1f(U.uR, rad); gl.uniform3f(U.uC, a, b, c); }

const surfaces = [];
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') for (const s of surfaces) s.move(e.clientX, e.clientY); }, { passive: true });
document.addEventListener('pointerout', e => { if (!e.relatedTarget) for (const s of surfaces) s.off(); });
/* a solid surface is always on screen, so it must be redrawn when the layout changes */
const relayout = () => { for (const s of surfaces) if (s.live && (!s.o.sig || s.o.sig() !== s.sig || !s.gl)) { if (s.reset()) s.draw(); else s.lost(); } };
let rz; const later = () => { clearTimeout(rz); rz = setTimeout(relayout, 120); };
addEventListener('resize', later); document.fonts?.addEventListener?.('loadingdone', later);
const ro = window.ResizeObserver ? new ResizeObserver(later) : null;

window.JQFluid = {
  ok: true,
  attach(el, opts) { const s = new Surface(el, opts); s.queue = []; surfaces.push(s); if (opts.solid && ro) ro.observe(el); return s; },
};
})();
