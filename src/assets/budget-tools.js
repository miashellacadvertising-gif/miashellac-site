// Interactive tools for the "Marketing budget 2027" articles. Texts come from data-* attributes on #bq-root.
(() => {
  const root = document.getElementById("bq-root");
  if (!root) return;
  const T = JSON.parse(root.dataset.t || "{}");
  const nf = (v, d = 0) => new Intl.NumberFormat(T.loc, { maximumFractionDigits: d, minimumFractionDigits: d }).format(v);
  const money = (v) => T.cur.replace("#", nf(Math.round(v)));
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // reading progress + floating CTA
  const bar = document.createElement("div"); bar.className = "bq-progress"; document.body.appendChild(bar);
  const fl = document.createElement("a"); fl.className = "bq-float"; fl.href = "#bq-contact"; fl.textContent = T.float; document.body.appendChild(fl);
  const contact = $("#bq-contact");
  const onScroll = () => {
    const h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.width = p * 100 + "%";
    const nearForm = contact && contact.getBoundingClientRect().top < innerHeight;
    fl.classList.toggle("on", h.scrollTop > 900 && !nearForm);
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // count-up numbers + reveal
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const t = e.target; t.classList.add("is-in");
    if (t.dataset.to != null) {
      const to = +t.dataset.to, d = +(t.dataset.d || 0), f = t.dataset.f || "#", t0 = performance.now(), D = rm ? 0 : 1600;
      const step = (n) => { const k = D ? Math.min(1, (n - t0) / D) : 1; t.textContent = f.replace("#", nf(to * (1 - Math.pow(1 - k, 3)), d)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
    io.unobserve(t);
  }), { threshold: 0.3 });
  $$(".bq-reveal,[data-to]").forEach((el) => io.observe(el));

  // budget calculator
  const rev = $("#bq-rev"), pct = $("#bq-pct"), pctv = $("#bq-pctv");
  const split = [[T.l1, .20], [T.l2, .15], [T.l3, .40], [T.l4, .10], [T.l5, .15]];
  let last = {};
  function calc() {
    if (!rev) return;
    const r = +rev.value || 0, p = +pct.value; pctv.textContent = nf(p, 1) + "%";
    const y = r * p / 100, q1 = y * .2; last = { r, p, y, q1 };
    $("#bq-yb").textContent = money(y); $("#bq-q1").textContent = money(q1); $("#bq-mo").textContent = money(q1 / 3);
    $("#bq-split").innerHTML = split.map(([n, s]) => `<div class="bq-bar"><span>${n}</span><i style="width:${s / .4 * 100}%"></i><em>${money(q1 * s)}</em></div>`).join("");
    $$("#bq-presets button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.p === p)));
  }
  if (rev) {
    rev.addEventListener("input", calc); pct.addEventListener("input", calc);
    $$("#bq-presets button").forEach((b) => b.addEventListener("click", () => { pct.value = b.dataset.p; calc(); }));
    calc();
  }

  // campaign comparator
  function camp() {
    const g = (id) => +($(id)?.value) || 0;
    const A = { s: g("#bq-as"), l: g("#bq-al"), c: g("#bq-ac") }, B = { s: g("#bq-bs"), l: g("#bq-bl"), c: g("#bq-bc") };
    const cpl = (x) => (x.l ? x.s / x.l : 0), cpc = (x) => (x.c ? x.s / x.c : 0);
    const ml = Math.max(cpl(A), cpl(B), 1), mc = Math.max(cpc(A), cpc(B), 1);
    $("#bq-cbars").innerHTML = [[T.cA + " · " + T.perLead, cpl(A), ml, ""], [T.cB + " · " + T.perLead, cpl(B), ml, ""], [T.cA + " · " + T.perCust, cpc(A), mc, "g"], [T.cB + " · " + T.perCust, cpc(B), mc, "g"]]
      .map(([n, v, m, c]) => `<div class="bq-bar"><span>${n}</span><i class="${c}" style="width:${v / m * 100}%"></i><em>${money(v)}</em></div>`).join("");
    const ok = cpc(A) && cpc(B);
    $("#bq-verdict").textContent = ok ? T.verdict.replace("{w}", cpc(A) < cpc(B) ? T.cA : T.cB).replace("{r}", nf(Math.max(cpc(A), cpc(B)) / Math.min(cpc(A), cpc(B)), 1)) : T.noData;
  }
  if ($("#bq-camp")) { $$("#bq-camp input").forEach((i) => i.addEventListener("input", camp)); camp(); }

  // quarterly reallocation
  const qa = T.qa, qb = T.qb, mx = Math.max(...qa, ...qb);
  function q(k) {
    const v = k === "a" ? qa : qb;
    $("#bq-qbars").innerHTML = v.map((x, i) => {
      const cls = k === "b" && x > qa[i] ? "up" : k === "b" && x < qa[i] ? "down" : "";
      return `<div><b>${money(x)}</b><i class="${cls}" style="height:${x / mx * 80}%"></i><span>Q${i + 1}</span></div>`;
    }).join("");
    $$("#bq-qbtn button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
    $("#bq-qnote").textContent = k === "a" ? T.qnoteA : T.qnoteB;
  }
  if ($("#bq-qbars")) {
    $$("#bq-qbtn button").forEach((b) => b.addEventListener("click", () => q(b.dataset.k))); q("a");
    const qio = new IntersectionObserver((es) => { if (es[0].isIntersecting) { setTimeout(() => q("b"), rm ? 0 : 1400); qio.disconnect(); } }, { threshold: 0.5 });
    qio.observe($("#bq-qbars"));
  }

  // agency checklist
  const ck = $$("#bq-check input");
  const upd = () => { const n = ck.filter((c) => c.checked).length; $("#bq-ckres").textContent = T.ck[n]; };
  if (ck.length) { ck.forEach((c) => c.addEventListener("change", upd)); upd(); }

  // lead form: posts to the site's Netlify form "mia-inquiry" (same inbox as the homepage form)
  const form = $("#bq-form");
  if (form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button"); btn.disabled = true;
    const fd = new FormData(form);
    const extra = [T.src, fd.get("Goal") ? T.goalLbl + ": " + fd.get("Goal") : "", last.y ? T.calcLbl.replace("{r}", money(last.r)).replace("{p}", nf(last.p, 1)).replace("{y}", money(last.y)) : ""].filter(Boolean).join("\n");
    fd.set("Vision", (fd.get("Vision") ? fd.get("Vision") + "\n\n" : "") + extra);
    fd.delete("Goal");
    try {
      const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fd).toString() });
      if (!r.ok) throw new Error(r.status);
      form.style.display = "none"; $("#bq-ok").style.display = "block";
      if (window.gtag) gtag("event", "generate_lead", { form: "blog-budget-2027" });
    } catch { form.submit(); }
  });
})();
