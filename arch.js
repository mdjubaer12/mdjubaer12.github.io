"use strict";
// Interactive drawn jaws for the 3D CBCT project. Plain WebGL. Shapes come from jaw.js and hold no patient data.
{
  const box = document.querySelector(".arch"), cv = box?.querySelector("canvas");
  const gl = typeof JAW === "undefined" ? null : cv?.getContext("webgl", { antialias: true, alpha: true });
  if (box && !gl) box.hidden = true;
  if (gl) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, { sin, cos, abs, max, min, hypot, PI } = Math;
    const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const unit = a => { const l = hypot(...a) || 1; return a.map(x => x / l); };
    const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const OPEN = 5, down = p => [p[0], p[1] - OPEN, p[2]];

    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
    const upload = (v, ix) => {
      const nr = new Float32Array(v.length * 3), data = new Float32Array(v.length * 6);
      let vol = 0;
      for (let i = 0; i < ix.length; i += 3) {
        const a = v[ix[i]], b = v[ix[i + 1]], c = v[ix[i + 2]], f = cross(add(b, a, -1), add(c, a, -1));
        vol += dot(a, cross(b, c)) / 6;
        for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) nr[ix[i + j] * 3 + k] += f[k];
      }
      v.forEach((p, i) => data.set([...p, ...unit([nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]])], i * 6));
      const vb = gl.createBuffer(), ib = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
      return { vb, ib, n: ix.length, v, vol: abs(vol) };
    };
    const load = (name, place = p => p) => {
      const a = new Int16Array(bytes(JAW[name].v)), v = [];
      for (let i = 0; i < a.length; i += 3) v.push(place([a[i] / 400, a[i + 1] / 400, a[i + 2] / 400]));
      return upload(v, new Uint16Array(bytes(JAW[name].i)));
    };
    const tube = (pts, r) => {
      const v = [], ix = [], n = 12;
      pts.forEach((p, i) => {
        const d = unit(add(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)], -1)), s = unit(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s);
        for (let j = 0; j < n; j++) v.push(add(add(p, s, r * cos(j * 2 * PI / n)), t, r * sin(j * 2 * PI / n)));
        if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
      });
      return upload(v, ix);
    };
    // Smooth curve through points.
    const curve = p => { const o = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 10; k++) { const t = k / 10, [a, b, c, d] = [p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, p.length - 1)]]; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } o.push(p[p.length - 1]); return o; };

    const NAME = ["", "central incisor", "lateral incisor", "canine", "first premolar", "second premolar", "first molar", "second molar", "third molar"];
    const W = [[5.4, 5.9, 6.9, 7, 7.1, 11, 10.4, 9.8], [8.5, 6.6, 7.6, 7, 6.8, 10.2, 9.5, 8.5]], H = [10, 9, 10, 8.4, 8, 7.4, 7, 6.6], RL = [13, 13, 16.5, 14, 14, 13, 12.5, 10.5];
    const PAL = [[.36, .75, .66], [.1, .18, .85], [.95, .87, .12], [.2, .82, .9], [.62, .36, .84], [.95, .62, .72], [.93, .56, .16], [.93, .93, .95], [.62, .16, .2], [.08, .52, .58], [.8, .42, .8], [.96, .84, .7]];
    const RED = [.9, .13, .12], GREEN = [.13, .76, .22], BLUE = [.4, .72, 1], NERVE = [.98, .75, .1], RAW = [.8, .78, .73];
    const CAN = {}, SIN = {};
    const canals = [1, -1].map(s => tube(CAN[s] = curve([[36.5, 2, -20], [35, -13, -10], [32, -26.5, 6], [27.5, -30, 18], [26, -28, 26], [28.4, -25.8, 29.2]].map(p => down([p[0] * s, p[1], p[2]]))), 1.15));
    const maxilla = load("maxilla"), mandible = load("mandible", down);
    const sinuses = [1, -1].map(s => SIN[s] = load("sinus", p => [p[0] * s, p[1], p[2]]));
    const teeth = [];
    for (const up of [1, 0]) for (const s of [-1, 1]) {
      const A = up ? 30.5 : 29, B = up ? 50 : 47.5;
      let t = 0, l = 0, d = 0;
      W[up].forEach((w, i) => {
        const to = g => { while (l < g) { t += .002; l += .002 * hypot(A * cos(t), B * sin(t)); } };
        to(d + w / 2); const at = t; to(d + w); d += w;
        const x = s * A * sin(at), z = B * cos(at), o = unit([s * B * sin(at), 0, A * cos(at)]), a = [o[2], 0, -o[0]], f = up ? 1 : -1, tilt = i < 3 ? .14 : up ? .05 : -.07;
        const place = p => { const r = p[1] * tilt; return [x + a[0] * p[0] * s + o[0] * (p[2] + r), f * (H[i] - p[1]) - (up ? 0 : OPEN), z + a[2] * p[0] * s + o[2] * (p[2] + r)]; };
        const q = up ? (s < 0 ? 1 : 2) : (s < 0 ? 4 : 3), id = q * 10 + i + 1, m = load((up ? "u" : "l") + (i + 1), place);
        const T = { id, up, s, i, m, c: place([0, H[i] * .5, 0]), top: place([0, H[i], 0]), end: place([0, -RL[i], 0]), axis: [place([0, H[i] + 4, 0]), place([0, -RL[i] - 3.5, 0])], out: o, col: PAL[(i * 5 + q * 4) % 12], name: `${up ? "upper" : "lower"} ${s < 0 ? "right" : "left"} ${NAME[i + 1]}` };
        const dir = unit(add(T.top, T.end, -1)), e = m.v.map(p => dot(p, dir));
        T.len = max(...e) - min(...e); T.crown = H[i]; T.vol = m.vol; T.ang = Math.acos(min(1, abs(dir[1]))) * 180 / PI;
        if (i > 2) {
          const pts = up ? SIN[s].v : CAN[s], r = up ? 0 : 1.15; let best = 1e9;
          for (const p of m.v) if (up ? p[1] > 12 : p[1] < -20) for (const c of pts) { const k = dist(p, c); if (k < best) { best = k; T.near = [p, c]; } }
          T.gap = best - r;
        }
        teeth.push(T);
      });
    }
    const by = id => teeth.find(t => t.id === id);

    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec3 p,n;uniform mat4 m;uniform mat3 r;varying vec3 v;varying float y;void main(){v=r*n;y=p.y;gl_Position=m*vec4(p,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec3 v;varying float y;uniform vec4 c;uniform vec3 raw;uniform float cut,rim;
void main(){vec3 n=normalize(v);if(n.z<0.)n=-n;
vec3 k=mix(raw,c.rgb,step(cut,y));
float a=max(dot(n,normalize(vec3(-.5,.55,.7))),0.),b=max(dot(n,normalize(vec3(.7,-.1,.5))),0.),s=pow(max(dot(n,normalize(vec3(-.28,.3,1.))),0.),36.);
vec3 o=k*(.30+.14*n.y+.62*a+.20*b)+.20*s;
float e=1.-n.z,l=1.-smoothstep(0.,1.1,abs(y-cut));
float al=c.a+(rim*e*e)*(1.-c.a);
o=mix(o,vec3(.1,.45,1.),l*.85);
gl_FragColor=vec4(o*al,al);}`));
    gl.linkProgram(pr); gl.useProgram(pr);
    const U = {}; for (const n of ["m", "r", "c", "raw", "cut", "rim"]) U[n] = gl.getUniformLocation(pr, n);
    const aP = gl.getAttribLocation(pr, "p"), aN = gl.getAttribLocation(pr, "n");
    gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

    let step = 0, t0 = 0, yaw = 0, pitch = .1, aim = 0, held = false, free = false, sel = null, lines = [], hover = null, seen = false, raf = 0, Wd = 1, Ht = 1, clear = 0, zoom = 1;
    const gone = new Set([36]), see = box.querySelector(".see"), stage = box.querySelector(".stage"), read = box.querySelector(".read"), chart = box.querySelector(".chart");
    const tags = [0, 1].map(() => stage.appendChild(Object.assign(document.createElement("span"), { className: "tag", hidden: true })));
    const F = 3.9, D = () => max(222, 268 * Ht / Wd) * zoom;
    const view = p => { const c = [p[0], p[1] + 4, p[2] - 12], x = c[0] * cos(yaw) + c[2] * sin(yaw), z = c[2] * cos(yaw) - c[0] * sin(yaw); return [x, c[1] * cos(pitch) - z * sin(pitch), c[1] * sin(pitch) + z * cos(pitch) - D()]; };
    const px = p => { const q = view(p); return [(1 - q[0] * F * Ht / Wd / q[2]) * Wd / 2, (1 + q[1] * F / q[2]) * Ht / 2, -q[2]]; };
    const put = (tag, p, text, dy = -14) => { tag.hidden = !p; if (p) { const q = px(p); if (tag.textContent !== text) tag.textContent = text; tag.style.transform = `translate(${min(max(q[0] + 12, 4), Wd - tag.offsetWidth - 4)}px,${min(max(q[1] + dy, 4), Ht - 32)}px)`; } };
    const paint = (m, c, a = 1, rim = 0) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
      gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
      gl.uniform4f(U.c, ...c, a); gl.uniform1f(U.rim, rim);
      if (a < 1) { gl.colorMask(false, false, false, false); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); gl.colorMask(true, true, true, true); }
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };
    // See-through parts are drawn after the solid ones, each against the solid depth only.
    const glass = list => { for (const x of list) { paint(...x); } };

    const esc = s => s[0].toUpperCase() + s.slice(1);
    const css = c => `rgb(${c.map(x => Math.round(x * 255))})`;
    const measure = t => {
      sel = t; lines = [[tube(t.axis, .42), [.08, .27, .75]]];
      if (t.near) lines.push([tube(t.near, .5), [.75, .05, .33]]);
    };
    const panel = () => {
      if (step === 0) read.innerHTML = "<ul>" + [["Maxilla", RED], ["Mandible", GREEN], [`${32 - gone.size} teeth, one color each`, null], ["Mandibular canals", NERVE], ["Maxillary sinuses", BLUE]].map(([n, c]) => `<li><i style="background:${c ? css(c) : "conic-gradient(#5cbfa8,#1a2ed9,#f2de1f,#9e5cd6,#ed8f29,#5cbfa8)"}"></i>${n}</li>`).join("") + "</ul>";
      else if (step === 1) read.innerHTML = gone.size ? "<ul>" + [...gone].sort().map(g => `<li><i style="background:#cf1257"></i><span><b>${g}</b> ${by(g).name}</span></li>`).join("") + "</ul>" : "<p>No missing tooth.</p>";
      else read.innerHTML = `<p><b>Tooth ${sel.id}</b>, ${sel.name}</p><table>` + [["Volume", `${Math.round(sel.vol)} mm³`], ["Length", `${sel.len.toFixed(1)} mm`], ["Crown to root", `${sel.crown.toFixed(1)} : ${(sel.len - sel.crown).toFixed(1)} mm`], ["Angulation", `${sel.ang.toFixed(1)}°`], ...(sel.near ? [[sel.up ? "Distance to sinus" : "Distance to canal", `${sel.gap.toFixed(1)} mm`]] : [])].map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("") + "</table>";
      box.querySelector(".hint").textContent = ["Point at a tooth to see its number.", "Select a number to remove or restore that tooth.", "Select a tooth or its number to measure it."][step];
      chart.querySelectorAll("button").forEach(b => {
        const t = by(+b.value), off = gone.has(t.id);
        b.className = off ? "gone" : "";
        b.disabled = step === 0 || (step === 2 && off);
        b.setAttribute("aria-pressed", step === 1 ? off : step === 2 && sel === t);
        b.style.setProperty("--c", css(t.col));
      });
    };
    chart.innerHTML = [[1, 2], [4, 3]].map(([a, b]) => "<div>" + [8, 7, 6, 5, 4, 3, 2, 1].map(n => a * 10 + n).concat([1, 2, 3, 4, 5, 6, 7, 8].map(n => b * 10 + n)).map(n => `<button value="${n}" aria-label="Tooth ${n}, ${by(n).name}">${n}</button>`).join("") + "</div>").join("");
    chart.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const t = by(+b.value);
      if (step === 1) { gone.has(t.id) ? gone.delete(t.id) : gone.add(t.id); turn(t); }
      else if (step === 2) { measure(t); turn(t); }
      panel(); go();
    });
    const turn = t => { aim = -t.s * min(1.05, .15 + t.i * .17); free = false; };

    const frame = now => {
      raf = 0;
      const T = calm ? 99 : (now - t0) / 1000;
      if (!held && !free) yaw += (aim + (calm ? 0 : (step ? .12 : .42) * sin((now - t0) / 2600)) - yaw) * (calm ? 1 : .06);
      zoom += ((step ? .8 : 1) - zoom) * (calm ? 1 : .08);
      const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), o = view([0, 0, 0]), as = Ht / Wd, n = 30, f = 600;
      const R = [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp], M = [];
      for (let c = 0; c < 4; c++) { const v = c < 3 ? R.slice(c * 3, c * 3 + 3) : o; M.push(v[0] * F * as, v[1] * F, v[2] * (f + n) / (n - f) + (c === 3 ? 2 * f * n / (n - f) : 0), -v[2]); }
      gl.uniformMatrix4fv(U.m, false, M); gl.uniformMatrix3fv(U.r, false, R); gl.uniform3f(U.raw, ...RAW);
      const cut = step ? -999 : 50 - max(0, T - .9) * 34;
      gl.uniform1f(U.cut, cut < -58 ? -999 : cut);
      gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const want = step || see.checked ? 1 : 0; clear += (want - clear) * (calm ? 1 : .12); if (abs(want - clear) < .01) clear = want;
      const here = teeth.filter(t => !gone.has(t.id)), jaws = [[maxilla, RED], [mandible, GREEN]];
      if (step < 2) here.forEach(t => paint(t.m, t === hover ? mix(t.col, [1, 1, 1], .35) : t.col));
      else paint(sel.m, sel.col);
      canals.forEach((c, i) => paint(c, NERVE));
      if (clear > 0) sinuses.forEach(s => paint(s, BLUE));
      if (step === 2) { gl.disable(gl.DEPTH_TEST); lines.forEach(l => paint(...l)); gl.enable(gl.DEPTH_TEST); }
      if (step === 2) glass(here.filter(t => t !== sel).map(t => [t.m, [.62, .66, .74], .10, .35]));
      if (step === 1) glass([...gone].map(g => [by(g).m, [.85, .05, .34], calm ? .6 : .5 + .25 * sin(now / 300), .6]));
      if (clear < 1) jaws.forEach(j => paint(j[0], j[1], 1 - clear * .9, .45 * clear)); else glass(jaws.map(j => [j[0], j[1], .10, .45]));
      if (step === 2) { put(tags[0], sel.axis[0], "Long axis", sel.up ? 0 : -30); put(tags[1], sel.near && mix(...sel.near, .5), sel.near && `${sel.gap.toFixed(1)} mm to ${sel.up ? "sinus" : "canal"}`); }
      else if (step === 1) { const g = by([...gone].pop()); put(tags[0], g?.c, g && `Tooth ${g.id} missing`); put(tags[1]); }
      else { put(tags[0], hover?.c, hover && `${hover.id}, ${hover.name}`); put(tags[1]); }
      if (seen && !calm) go();
    };
    const go = () => { raf ||= requestAnimationFrame(frame); };
    const pick = e => {
      const r = cv.getBoundingClientRect(); let best = null, bs = 1e9;
      for (const t of teeth) { if (gone.has(t.id)) continue; const q = px(t.c), d = hypot(q[0] - e.clientX + r.left, q[1] - e.clientY + r.top); if (d < 26 && d + q[2] * 2 < bs) { bs = d + q[2] * 2; best = t; } }
      return best;
    };
    const set = i => {
      step = i; t0 = performance.now(); free = false; hover = null; pitch = .1;
      if (i === 0) aim = 0;
      if (i === 1) { if (!gone.size) gone.add(36); turn(by([...gone].pop())); }
      if (i === 2) { measure(sel && !gone.has(sel.id) ? sel : teeth.find(t => t.id > 45 && !gone.has(t.id)) || teeth.find(t => !gone.has(t.id)) || by(46)); turn(sel); }
      box.querySelectorAll(".steps button").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
      see.parentElement.hidden = i > 0;
      panel(); go();
    };
    box.querySelectorAll(".steps button").forEach((b, i) => b.addEventListener("click", () => set(i)));
    see.addEventListener("change", go);
    let last = null, moved = 0;
    cv.addEventListener("pointerdown", e => { held = true; last = [e.clientX, e.clientY]; moved = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => {
      if (held) {
        const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += abs(dx) + abs(dy);
        yaw += dx * .008; pitch = min(1.3, max(-1.3, pitch + dy * .006)); last = [e.clientX, e.clientY]; if (moved > 5) free = true;
      } else hover = pick(e);
      go();
    });
    cv.addEventListener("pointerup", e => { if (held && moved < 6) { const t = pick(e); if (t && step === 2) { measure(t); panel(); } else if (step === 0) hover = t; } held = false; go(); });
    cv.addEventListener("pointercancel", () => held = false);
    cv.addEventListener("pointerleave", () => { hover = null; go(); });
    new ResizeObserver(() => { const r = cv.getBoundingClientRect(), d = min(devicePixelRatio || 1, 2); if (!r.width) return; Wd = r.width; Ht = r.height; cv.width = Wd * d; cv.height = Ht * d; go(); }).observe(cv);
    new IntersectionObserver(e => { const was = seen; seen = e[0].isIntersecting; if (seen && !was) { if (step === 0) t0 = performance.now(); go(); } }, { threshold: .25 }).observe(cv);
    set(0);
  }
}
