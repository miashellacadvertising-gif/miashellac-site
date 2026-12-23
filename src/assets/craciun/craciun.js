(() => {
  const root = document.getElementById("bradul-nostru");
  if (!root) return;
  document.documentElement.classList.add("js");
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const seen = new Set();
  let lit = 0.45;
  const say = (id) => $$(".cm__cap").forEach((c) => c.classList.toggle("is-on", c.dataset.cap === id));
  const press = (b) => {
    const id = b.dataset.g;
    $$(".cm__g").forEach((x) => x.setAttribute("aria-pressed", x === b));
    seen.add(id);
    lit = Math.min(1, 0.45 + seen.size * 0.09);
    say(id);
    clearTimeout(press.t);
    if (seen.has("iulia") && seen.has("diana") && !root.classList.contains("is-tied")) {
      press.t = setTimeout(() => { root.classList.add("is-tied"); lit = 1; say("impreuna"); }, calm ? 0 : 2600);
    }
  };
  root.addEventListener("click", (e) => { const b = e.target.closest(".cm__g"); if (b) press(b); });

  // muzica: pornește doar la apăsare
  const mb = $("#cm-music"), au = $("#cm-audio");
  mb.addEventListener("click", () => {
    const on = mb.getAttribute("aria-pressed") !== "true";
    if (on) { au.volume = 0.85; au.play().then(() => set(true)).catch(() => set(false)); } else { au.pause(); set(false); }
  });
  const set = (on) => { mb.setAttribute("aria-pressed", on); mb.lastElementChild.textContent = on ? "Oprește muzica" : "Pornește muzica"; };
  // când pornește melodia din film, valsul se oprește
  document.querySelectorAll(".yt__play").forEach((p) => p.addEventListener("click", () => { au.pause(); set(false); }));

  // dorința cititorului devine glob
  const wf = document.getElementById("cm-wish");
  if (wf) wf.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = wf.elements.w.value.trim();
    if (!v) { wf.elements.w.focus(); return; }
    let b = $("[data-g=dorinta]");
    if (!b) {
      b = document.createElement("button");
      b.type = "button"; b.className = "cm__g cm__g--c"; b.dataset.g = "dorinta";
      b.style.cssText = "--x:50%;--y:47%;--d:9%";
      b.innerHTML = '<span class="cm__ball"></span>';
      $(".cm__stage").append(b);
    }
    b.setAttribute("aria-label", "Dorința ta");
    $("#cm-wish-out").textContent = v;
    root.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    setTimeout(() => press(b), calm ? 0 : 900);
  });

  // luminițe + ninsoare
  const lc = $(".cm__lights"), sc = $(".cm__snow"), l = lc.getContext("2d"), s = sc.getContext("2d");
  let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lights = Array.from({ length: 230 }, () => {
    const t = Math.pow(R(), 0.62) * 0.93 + 0.05, a = (R() * 2 - 1) * 0.93;
    return { x: 0.5 + a * (0.02 + 0.375 * Math.pow(t, 0.93)), y: 0.04 + 0.96 * (0.04 + t * 0.86) + (1 - Math.abs(a)) * 0.028 * t, r: 0.0022 + R() * 0.0026, p: R() * 6.28, v: 0.5 + R() * 1.4, k: R() };
  });
  const flakes = Array.from({ length: 90 }, () => ({ x: R(), y: R(), r: 0.6 + R() * 2.1, v: 0.012 + R() * 0.03, p: R() * 6.28 }));
  const spr = document.createElement("canvas"); spr.width = spr.height = 64;
  { const g = spr.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,250,225,1)"); q.addColorStop(0.13, "rgba(255,225,150,.95)"); q.addColorStop(0.3, "rgba(255,180,80,.28)"); q.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  let W, H, SW, SH, dpr, cur = 0.45;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = lc.clientWidth; H = lc.clientHeight; lc.width = W * dpr; lc.height = H * dpr; SW = root.clientWidth; SH = root.clientHeight; sc.width = SW * dpr; sc.height = SH * dpr; };
  const draw = (t) => {
    cur += (lit - cur) * 0.03;
    l.setTransform(dpr, 0, 0, dpr, 0, 0); l.clearRect(0, 0, W, H); l.globalCompositeOperation = "lighter";
    for (const q of lights) { const a = Math.max(0, (0.55 + 0.45 * Math.sin(t * q.v + q.p)) * (q.k < cur ? 1 : 0.12)); const r = q.r * W * 5.2; l.globalAlpha = a; l.drawImage(spr, q.x * W - r, q.y * H - r, 2 * r, 2 * r); }
    s.setTransform(dpr, 0, 0, dpr, 0, 0); s.clearRect(0, 0, SW, SH); s.fillStyle = "#fff";
    for (const f of flakes) { const y = ((f.y + t * f.v) % 1.04) * SH - 6, x = ((f.x + Math.sin(t * 0.5 + f.p) * 0.012 + 1) % 1) * SW; s.globalAlpha = 0.2 + f.r * 0.22; s.beginPath(); s.arc(x, y, f.r, 0, 6.3); s.fill(); }
  };
  size(); addEventListener("resize", () => { size(); draw(1); });
  window.__cmDraw = (t, full) => { if (full) { lit = cur = full; } draw(t); };
  let vis = true, id;
  const loop = (ms) => { if (vis) { draw(ms / 1000); id = requestAnimationFrame(loop); } };
  if (calm || window.__cmStill) draw(1);
  else new IntersectionObserver(([e]) => { const was = vis; vis = e.isIntersecting; if (vis) { cancelAnimationFrame(id); id = requestAnimationFrame(loop); } }).observe(root);
})();
