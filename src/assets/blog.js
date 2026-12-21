(() => {
  const NEW_DAYS = 14;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // "NEW" badge for stories published in the last 14 days (computed on view, so it expires by itself)
  const markNew = (root = document) => {
    root.querySelectorAll("[data-date]").forEach((el) => {
      const age = (Date.now() - new Date(el.dataset.date)) / 864e5;
      const b = el.querySelector(".badge-new");
      if (b) b.hidden = !(age >= 0 && age <= NEW_DAYS);
    });
  };

  // fade-in on scroll
  let io;
  const reveal = (root = document) => {
    const items = root.querySelectorAll(".reveal:not(.is-in)");
    if (reduce || !("IntersectionObserver" in window)) { items.forEach((i) => i.classList.add("is-in")); return; }
    io = io || new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach((i, n) => { i.style.transitionDelay = `${Math.min(n % 3, 2) * 90}ms`; io.observe(i); });
  };

  markNew(); reveal();

  // YouTube: load the player only when the reader presses play
  document.querySelectorAll(".yt[data-yt]").forEach((box) => {
    box.querySelector(".yt__play")?.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
      f.title = box.querySelector(".yt__play").getAttribute("aria-label").replace(/^Pornește video: /, "");
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      box.replaceChildren(f);
    });
  });

  // ---------- category filters without reloading the page ----------
  const grid = document.getElementById("story-grid");
  const filters = document.querySelector(".filters");
  if (!grid || !filters) return;
  const title = document.getElementById("stories-title");
  const status = document.getElementById("filter-status");
  const featured = document.querySelector(".featured");
  const press = document.querySelector(".press");
  const featuredHost = location.pathname === "/blog/";
  let allCards = null; // full list, from /blog/

  const ensureAll = async () => {
    if (allCards) return allCards;
    if (location.pathname === "/blog/" ) { allCards = [...grid.children]; return allCards; }
    const html = await (await fetch("/blog/")).text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    allCards = [...doc.querySelectorAll("#story-grid > .card")].map((c) => document.importNode(c, true));
    return allCards;
  };

  const apply = async (cat, push) => {
    const chip = filters.querySelector(`[data-filter="${cat}"]`);
    if (!chip) return;
    const cards = await ensureAll();
    const swap = () => {
      if (grid.children.length !== cards.length || [...grid.children].some((c, i) => c !== cards[i])) grid.replaceChildren(...cards);
      let n = 0;
      cards.forEach((c) => { const show = cat === "all" || c.dataset.cat === cat; c.hidden = !show; if (show) { n++; c.classList.add("is-in"); } });
      filters.querySelectorAll(".chip").forEach((c) => c.toggleAttribute("aria-current", c === chip));
      if (title) title.textContent = cat === "all" ? "All Stories" : chip.firstChild.textContent.trim();
      if (featured) featured.hidden = cat !== "all";
      if (press) press.hidden = cat !== "all";
      if (status) status.textContent = `${n} ${n === 1 ? "material afișat" : "materiale afișate"}`;
      markNew(grid);
      grid.classList.remove("is-swapping");
    };
    if (reduce) swap(); else { grid.classList.add("is-swapping"); setTimeout(swap, 220); }
    if (push) history.pushState({ cat }, "", chip.getAttribute("href"));
    document.title = cat === "all" ? "MIA | Blog & Media: marketing, branding și business growth" : `${chip.firstChild.textContent.trim()} | MIA Blog & Media`;
  };

  filters.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter]");
    if (!chip || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (chip.dataset.filter === "all" && !featuredHost) return; // full page has Featured + Press sections
    e.preventDefault();
    apply(chip.dataset.filter, true).catch(() => { location.href = chip.href; });
  });
  addEventListener("popstate", () => {
    const m = location.pathname.match(/^\/blog\/category\/([^/]+)\/?$/);
    if (!m && !featuredHost) { location.reload(); return; }
    apply(m ? m[1] : "all", false).catch(() => location.reload());
  });
})();

/* PrimeCrest portrait: rise into view once */
(() => {
  const els = document.querySelectorAll(".pc-feature");
  if (!els.length) return;
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  els.forEach((el) => el.classList.add("pc-anim"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("pc-in"); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  els.forEach((el) => io.observe(el));
})();
