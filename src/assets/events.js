(() => {
  const root = document.documentElement;
  // RO / EN, same memory as the homepage ("mia-lang")
  const toggle = document.getElementById("lang-toggle");
  const setLang = (l) => { root.classList.toggle("lang-ro", l === "ro"); root.lang = l; try { localStorage.setItem("mia-lang", l); } catch {} };
  root.lang = root.classList.contains("lang-ro") ? "ro" : "en";
  toggle?.addEventListener("click", () => setLang(root.classList.contains("lang-ro") ? "en" : "ro"));

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- gallery filters ----------
  const masonry = document.getElementById("masonry");
  const gbtns = [...document.querySelectorAll("[data-gfilter]")];
  const applyG = (cat) => {
    if (!masonry) return;
    const run = () => {
      masonry.querySelectorAll(".tile").forEach((t) => { const show = cat === "all" || t.dataset.cat === cat; t.hidden = !show; if (show) t.classList.add("is-in"); });
      gbtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.gfilter === cat)));
      masonry.classList.remove("is-swapping");
    };
    if (reduce) run(); else { masonry.classList.add("is-swapping"); setTimeout(run, 200); }
  };
  gbtns.forEach((b) => b.addEventListener("click", () => applyG(b.dataset.gfilter)));
  document.querySelectorAll("[data-goto-filter]").forEach((a) => a.addEventListener("click", () => applyG(a.dataset.gotoFilter)));

  // ---------- Gift Edit tabs ----------
  const gtabs = [...document.querySelectorAll("[data-gift]")];
  const gitems = [...document.querySelectorAll("[data-gift-item]")];
  const showGift = (k) => {
    gtabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.gift === k)));
    gitems.forEach((i) => { i.hidden = i.dataset.giftItem !== k; if (!i.hidden) i.classList.add("is-in"); });
  };
  gtabs.forEach((t) => t.addEventListener("click", () => showGift(t.dataset.gift)));
  if (gtabs.length) showGift(gtabs[0].dataset.gift);

  // ---------- lightbox (photos + videos, no autoplay with sound until the visitor presses play) ----------
  const lb = document.getElementById("lb");
  if (lb) {
    const body = lb.querySelector(".lb__body");
    const close = () => { lb.close(); body.replaceChildren(); };
    lb.querySelector(".lb__close").addEventListener("click", close);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    lb.addEventListener("cancel", () => body.replaceChildren());
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lb-img],[data-lb-video],[data-lb-file]");
      if (!b) return;
      if (b.dataset.lbImg) {
        const img = new Image(); img.src = b.dataset.lbImg; img.alt = b.querySelector("img")?.alt || "";
        body.replaceChildren(img);
      } else {
        const wrap = document.createElement("div");
        wrap.className = "lb__frame" + (b.dataset.vertical === "true" ? " lb__frame--vertical" : "");
        if (b.dataset.lbVideo) {
          const f = document.createElement("iframe");
          f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.lbVideo}?autoplay=1&rel=0&playsinline=1`;
          f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.title = "Video";
          wrap.append(f);
        } else {
          const v = document.createElement("video"); v.src = b.dataset.lbFile; v.controls = true; v.playsInline = true; v.autoplay = true;
          wrap.append(v);
        }
        body.replaceChildren(wrap);
      }
      lb.showModal();
    });
  }
})();
