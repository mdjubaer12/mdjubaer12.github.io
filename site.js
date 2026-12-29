"use strict";
{
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Retinal vessels that grow out from the portrait and react to the pointer.
  const hero = document.querySelector(".hero");
  if (hero && typeof VESSELS !== "undefined") {
    const cv = hero.querySelector("canvas"), img = hero.querySelector("img"), g = cv.getContext("2d");
    const color = ["#1545a8", "#c4204f"];
    let cx, cy, k, t = calm ? 9 : 0, mouse = null, start = 0, busy = false;
    const paths = VESSELS.map(v => {
      const p = [];
      for (let i = 2; i < v.length; i += 2) p.push([v[i] / 1000, v[i + 1] / 1000]);
      return { c: v[0], w: v[1] / 1000, p, r: p.map(q => Math.hypot(...q)) };
    });
    const draw = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      g.lineCap = g.lineJoin = "round";
      for (const v of paths) {
        let near = 0;
        if (mouse) for (const q of v.p) near = Math.max(near, 1 - Math.hypot(cx + q[0] * k - mouse[0], cy + q[1] * k - mouse[1]) / 130);
        g.beginPath();
        let on = false;
        v.p.forEach((q, i) => {
          if (v.r[i] > t) return;
          const x = cx + q[0] * k, y = cy + q[1] * k;
          on ? g.lineTo(x, y) : g.moveTo(x, y);
          on = true;
        });
        g.strokeStyle = color[v.c];
        g.globalAlpha = 0.5 + 0.5 * near;
        g.lineWidth = Math.max(0.8, v.w * k * 0.85) * (1 + 0.5 * near);
        g.stroke();
      }
    };
    const size = () => {
      const h = hero.getBoundingClientRect(), i = img.getBoundingClientRect();
      if (!h.width) return;
      const d = Math.min(devicePixelRatio || 1, 2), R = i.width / 2;
      cv.width = h.width * d; cv.height = h.height * d;
      cx = i.left - h.left + R; cy = i.top - h.top + R; k = R / 0.24;
      g.setTransform(d, 0, 0, d, 0, 0);
      const m = `radial-gradient(circle at ${cx}px ${cy}px,#000 ${R * 1.25}px,rgba(0,0,0,.25) ${R * 2}px,transparent ${R * 2.9}px)`;
      cv.style.maskImage = m; cv.style.webkitMaskImage = m;
      draw();
    };
    const grow = now => {
      start ||= now;
      t = 0.2 + (now - start) / 1500;
      draw();
      if (t < 1.4) requestAnimationFrame(grow);
    };
    new ResizeObserver(size).observe(hero);
    size();
    if (!calm) requestAnimationFrame(grow);
    const move = p => {
      mouse = p;
      if (!busy) { busy = true; requestAnimationFrame(() => { busy = false; draw(); }); }
    };
    hero.addEventListener("pointermove", e => { const h = hero.getBoundingClientRect(); move([e.clientX - h.left, e.clientY - h.top]); });
    hero.addEventListener("pointerleave", () => move(null));
  }

  // Skills: choose a project to see which skills it used.
  const press = (box, b) => $$("button", box).forEach(x => x.setAttribute("aria-pressed", x === b));
  for (const box of $$(".pick-skills")) box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    press(box, b);
    const v = b.value;
    $$(".skills li").forEach(li => {
      const on = v && (li.dataset.in || "").includes(v);
      li.classList.toggle("on", !!on);
      li.classList.toggle("off", !!v && !on);
    });
  });

  // IELTS: the dial shows the chosen part, or the overall band when nothing is chosen.
  for (const box of $$(".ielts")) {
    const dial = box.querySelector(".dial"), [num, name] = $$("strong,span", dial), all = $$("button", box);
    let kept = null, from = 7, run = 0;
    const show = b => {
      const to = b ? +b.value : 7, a = from, t0 = performance.now(), me = ++run;
      dial.style.setProperty("--v", to);
      dial.style.setProperty("--c", b ? b.style.getPropertyValue("--c") : "var(--blue)");
      name.textContent = b ? b.querySelector("span").textContent : "Overall";
      const tick = now => {
        if (me !== run) return;
        const t = calm ? 1 : Math.min(1, Math.max(0, now - t0) / 500);
        from = a + (to - a) * t;
        num.textContent = from.toFixed(1);
        if (t < 1) requestAnimationFrame(tick);
      };
      tick(t0);
    };
    for (const b of all) {
      b.addEventListener("click", () => { kept = kept === b ? null : b; press(box, kept); show(kept); });
      b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") show(b); });
      b.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") show(kept); });
    }
    if (!calm) {
      box.classList.add("wait");
      const seen = new IntersectionObserver(e => {
        if (!e[0].isIntersecting) return;
        box.classList.remove("wait"); seen.disconnect();
        from = 0; show(null);
      }, { threshold: .4 });
      seen.observe(box);
    }
  }

  // Publications: filter by topic.
  for (const box of $$(".pick-pubs")) box.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    press(box, b);
    $$(".pubs li").forEach(li => li.hidden = !!b.value && !li.dataset.t.includes(b.value));
    $$(".pubs").forEach(u => {
      const none = !u.querySelector("li:not([hidden])"), h = u.previousElementSibling;
      u.hidden = none;
      if (h?.tagName === "H2") h.hidden = none;
    });
  });

  // Fundus image and vessel map, compared with a slider.
  $$(".compare input").forEach(i => i.addEventListener("input", () => i.parentElement.style.setProperty("--x", i.value + "%")));

  // Teaching and service: choose a role on the timeline to read about it.
  for (const box of $$(".time")) {
    const all = $$("button", box), info = $$(".role-info", box.nextElementSibling);
    const show = b => { press(box, b); info.forEach((x, i) => x.hidden = all[i] !== b); };
    box.classList.add("live");
    all.forEach(b => b.addEventListener("click", () => show(b)));
    show(all[0]);
  }

  // Photo sets: a small photo trades places with the large one. The large one opens full size.
  for (const box of $$(".swap")) {
    const all = $$("img", box);
    let main = all[0];
    box.classList.add("live");
    all.forEach((p, i) => p.style.order = i);
    main.classList.add("main");
    const swap = e => {
      const p = e.target;
      if (p === main || !all.includes(p) || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return;
      e.stopPropagation(); e.preventDefault();
      [p.style.order, main.style.order] = [main.style.order, p.style.order];
      main.classList.remove("main"); p.classList.add("main"); main = p;
    };
    box.addEventListener("click", swap, true);
    box.addEventListener("keydown", swap, true);
  }

  // Click a picture to enlarge it.
  const pics = $$(".panels img,.shots img,.best img,.board,.zoom");
  if (pics.length) {
    const d = document.createElement("dialog");
    d.className = "view";
    d.innerHTML = '<img alt=""><p></p><button class="prev" aria-label="Previous picture">&#8249;</button><button class="next" aria-label="Next picture">&#8250;</button><button class="close" aria-label="Close">&#215;</button>';
    document.body.append(d);
    let set = [], n = 0;
    const show = i => {
      n = (i + set.length) % set.length;
      const s = set[n], im = d.querySelector("img");
      im.src = s.src; im.alt = s.alt;
      d.querySelector("p").textContent = s.alt;
    };
    const open = p => {
      set = pics.filter(x => x.offsetParent);
      show(set.indexOf(p));
      d.showModal();
    };
    for (const p of pics) {
      p.tabIndex = 0;
      p.setAttribute("role", "button");
      p.addEventListener("click", () => open(p));
      p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(p); } });
    }
    d.addEventListener("click", e => {
      if (e.target.closest(".prev")) show(n - 1);
      else if (e.target.closest(".next")) show(n + 1);
      else if (!e.target.closest("img")) d.close();
    });
    d.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") show(n - 1);
      if (e.key === "ArrowRight") show(n + 1);
    });
  }
}
