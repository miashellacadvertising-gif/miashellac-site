(() => {
  const root = document.documentElement;
  const isRo = () => root.classList.contains("lang-ro");
  const L = (ro, en) => (isRo() ? ro : en);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TZ = "Europe/Bucharest";

  // ---------- sessions (from the page itself, so editing them in /admin/ is enough) ----------
  const cards = [...document.querySelectorAll(".ur-session[data-start]")];
  const sessions = cards.map((el) => {
    const start = new Date(el.dataset.start);
    return { el, start, end: new Date(start.getTime() + (+el.dataset.dur || 90) * 60000),
      ro: el.dataset.titleRo, en: el.dataset.titleEn, text: el.dataset.text };
  }).sort((a, b) => a.start - b.start);
  const now = () => new Date();
  const upcoming = () => sessions.filter((s) => s.end > now());
  const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

  // ---------- dates on cards (in the visitor's language) ----------
  const fmt = () => {
    const loc = isRo() ? "ro-RO" : "en-GB";
    sessions.forEach((s) => {
      const q = (k) => s.el.querySelector(`[data-fmt="${k}"]`);
      q("day").textContent = new Intl.DateTimeFormat(loc, { day: "numeric", timeZone: TZ }).format(s.start);
      q("mon").textContent = new Intl.DateTimeFormat(loc, { month: "short", timeZone: TZ }).format(s.start).replace(".", "");
      q("time").textContent = new Intl.DateTimeFormat(loc, { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(s.start);
      s.el.classList.toggle("is-past", s.end <= now());
    });
    const left = upcoming().length;
    const empty = document.getElementById("ur-empty");
    if (empty) empty.hidden = left > 0;
    document.querySelectorAll("#ur-f-session option[data-start]").forEach((o) => {
      if (new Date(o.dataset.start) < now()) o.remove();
    });
  };

  // ---------- countdown ----------
  const cd = document.getElementById("ur-count");
  const tick = () => {
    const next = upcoming()[0];
    if (!cd || !next) { if (cd) cd.hidden = true; return; }
    cd.hidden = false;
    let ms = Math.max(0, next.start - now());
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const h = Math.floor(ms / 36e5); ms -= h * 36e5;
    const m = Math.floor(ms / 6e4);
    cd.querySelector('[data-cd="d"]').textContent = d;
    cd.querySelector('[data-cd="h"]').textContent = h;
    cd.querySelector('[data-cd="m"]').textContent = m;
    cd.querySelector('[data-cd="title"]').textContent = next.start <= now() ? L("Acum, la Ușa Roșie: ", "Happening now: ") + L(next.ro, next.en) : L(next.ro, next.en);
  };

  // ---------- month calendar ----------
  const days = document.getElementById("ur-month-days");
  const title = document.getElementById("ur-month-title");
  const first = upcoming()[0] || sessions[sessions.length - 1];
  const ref = first ? first.start : now();
  let view = { y: +new Intl.DateTimeFormat("en", { timeZone: TZ, year: "numeric" }).format(ref), m: +new Intl.DateTimeFormat("en", { timeZone: TZ, month: "numeric" }).format(ref) - 1 };
  const byDay = new Map(sessions.map((s) => [dayKey(s.start), s]));
  const highlight = (s) => {
    cards.forEach((c) => c.classList.remove("is-hl"));
    s.el.classList.add("is-hl");
    s.el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    setTimeout(() => s.el.classList.remove("is-hl"), 2600);
  };
  const renderMonth = () => {
    if (!days) return;
    const loc = isRo() ? "ro-RO" : "en-GB";
    title.textContent = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }).format(new Date(view.y, view.m, 15));
    const dows = isRo() ? ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"] : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
    const out = dows.map((d) => `<span class="ur-month__dow">${d}</span>`);
    const startDow = (new Date(view.y, view.m, 1).getDay() + 6) % 7;
    const inMonth = new Date(view.y, view.m + 1, 0).getDate();
    const today = dayKey(now());
    for (let i = 0; i < startDow; i++) out.push('<span class="ur-day ur-day--off"></span>');
    for (let d = 1; d <= inMonth; d++) {
      const key = `${view.y}-${String(view.m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const s = byDay.get(key);
      const cls = ["ur-day", key === today && "ur-day--today", s && "ur-day--event", s && s.end <= now() && "ur-day--past"].filter(Boolean).join(" ");
      out.push(s ? `<button type="button" class="${cls}" data-day="${key}" aria-label="${d}: ${L(s.ro, s.en).replace(/"/g, "&quot;")}">${d}</button>` : `<span class="${cls}">${d}</span>`);
    }
    days.innerHTML = out.join("");
  };
  days?.addEventListener("click", (e) => { const b = e.target.closest("[data-day]"); if (b) highlight(byDay.get(b.dataset.day)); });
  document.querySelectorAll("[data-month]").forEach((b) => b.addEventListener("click", () => {
    view.m += +b.dataset.month;
    if (view.m < 0) { view.m = 11; view.y--; } if (view.m > 11) { view.m = 0; view.y++; }
    renderMonth();
  }));

  // ---------- add to calendar ----------
  const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const where = "MIA Shellac, Strada Sfântul Constantin 24, București";
  sessions.forEach((s) => {
    const name = `Ușa Roșie by MIA: ${s.ro}`;
    const g = s.el.querySelector("[data-gcal]");
    if (g) g.href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(name) +
      `&dates=${stamp(s.start)}/${stamp(s.end)}&details=` + encodeURIComponent(s.text + "\n\nhttps://miashellac.com/comunitate/") + "&location=" + encodeURIComponent(where);
    s.el.querySelector("[data-ics]")?.addEventListener("click", () => {
      const esc = (t) => t.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
      const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MIA Shellac//Usa Rosie//RO", "BEGIN:VEVENT",
        `UID:${stamp(s.start)}@miashellac.com`, `DTSTAMP:${stamp(now())}`, `DTSTART:${stamp(s.start)}`, `DTEND:${stamp(s.end)}`,
        `SUMMARY:${esc(name)}`, `DESCRIPTION:${esc(s.text)}`, `LOCATION:${esc(where)}`, "URL:https://miashellac.com/comunitate/",
        "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Mâine la Ușa Roșie", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
      a.download = "usa-rosie-mia.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  });

  // ---------- "save my seat" preselects the session ----------
  const sel = document.getElementById("ur-f-session");
  const pick = (iso) => { if (!sel) return; const o = [...sel.options].find((x) => x.dataset.start === iso); if (o) sel.value = o.value; };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-book]"); if (b) pick(b.dataset.book); });

  // ---------- the door in the hero: knock 3 times ----------
  const door = document.getElementById("ur-door");
  const hol = document.getElementById("ur-holiday");
  const closedFrom = hol ? new Date(hol.dataset.from) : null, closedUntil = hol ? new Date(hol.dataset.until) : null;
  const isClosed = () => closedFrom && now() >= closedFrom && now() < closedUntil;
  const md = (() => { const d = now(); return (d.getMonth() + 1) * 100 + d.getDate(); })();
  const season = md >= 1201 || md <= 112;
  if (hol && closedUntil && now() < closedUntil && now() > new Date(closedFrom.getTime() - 30 * 864e5)) hol.hidden = false;
  if (door) {
    door.classList.toggle("is-season", season);
    door.classList.toggle("is-closed", !!isClosed());
    const dots = [...document.querySelectorAll("#ur-dots i")];
    const kn = document.getElementById("ur-knocks");
    let knocks = 0;
    const words = () => isRo() ? ["Cioc!", "Cioc cioc!", "CIOC!"] : ["Knock!", "Knock knock!", "KNOCK!"];
    door.addEventListener("click", (e) => {
      if (door.classList.contains("is-open")) {
        door.classList.remove("is-open"); door.setAttribute("aria-pressed", "false");
        knocks = 0; dots.forEach((d) => d.classList.remove("on")); return;
      }
      knocks++;
      dots.forEach((d, n) => d.classList.toggle("on", n < knocks));
      door.classList.remove("is-knock"); void door.offsetWidth; door.classList.add("is-knock");
      if (kn && !reduce) {
        const r = door.getBoundingClientRect();
        const b = document.createElement("span"); b.className = "ur-knock"; b.textContent = words()[Math.min(knocks, 3) - 1];
        const x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2;
        b.style.left = Math.max(0, Math.min(r.width - 120, x - 50)) + "px"; b.style.top = Math.max(0, y - 60) + "px";
        kn.append(b); setTimeout(() => b.remove(), 950);
      }
      if (knocks >= 3) setTimeout(() => {
        door.classList.add("is-open"); door.setAttribute("aria-pressed", "true");
        if (season) burst(door);
      }, reduce ? 0 : 450);
    });
  }
  // a small burst of gold and burgundy when the door opens in December
  function burst(el) {
    if (reduce) return;
    const r = el.getBoundingClientRect();
    for (let n = 0; n < 26; n++) {
      const p = document.createElement("i");
      const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 140;
      p.style.cssText = `position:fixed;z-index:60;left:${r.left + r.width / 2}px;top:${r.top + r.height * .55}px;width:8px;height:8px;border-radius:${Math.random() < .5 ? "50%" : "2px"};background:${["#9E1B24", "#d9b46a", "#fff", "#5E0F18"][n % 4]};pointer-events:none;transition:transform .9s cubic-bezier(.2,.7,.2,1),opacity .9s;`;
      document.body.append(p);
      requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 40}px) rotate(${Math.random() * 360}deg)`; p.style.opacity = "0"; });
      setTimeout(() => p.remove(), 1000);
    }
  }
  // gentle snow in the hero, December to 12 January
  const snow = document.getElementById("ur-snow");
  if (snow && season && !reduce) {
    const ctx = snow.getContext("2d"); let w, h, flakes;
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); w = snow.width = snow.offsetWidth * dpr; h = snow.height = snow.offsetHeight * dpr;
      flakes = Array.from({ length: Math.round(w / 22) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: (1 + Math.random() * 2.6) * dpr, s: (.3 + Math.random() * .9) * dpr, o: Math.random() * 6, c: Math.random() < .3 ? "217,180,106" : Math.random() < .5 ? "158,27,36" : "255,255,255" })); };
    size(); addEventListener("resize", size);
    let vis = true; new IntersectionObserver(([en]) => (vis = en.isIntersecting)).observe(snow);
    (function fall() {
      if (vis) { ctx.clearRect(0, 0, w, h);
        flakes.forEach((f) => { f.y += f.s; f.o += .01; f.x += Math.sin(f.o) * .4; if (f.y > h) { f.y = -5; f.x = Math.random() * w; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fillStyle = `rgba(${f.c},.55)`; ctx.fill(); }); }
      requestAnimationFrame(fall);
    })();
  }

  // ---------- the game: Testul Ușii Roșii ----------
  const Q = [
    { ro: "Cineva intră acum pe Instagramul brandului tău. În 5 secunde înțelege ce vinzi?", en: "Someone opens your brand's Instagram right now. Do they get what you sell in 5 seconds?",
      a: [["Încă n-am Instagram pentru business", "I don't have a business Instagram yet"], ["Cam, dacă se uită atent", "Sort of, if they look closely"], ["Da, bio-ul spune clar", "Yes, the bio says it clearly"], ["Da, și vede și dovezi: recenzii, rezultate", "Yes, and they see proof: reviews, results"]] },
    { ro: "Dacă te întreb de ce te-ar alege cineva pe tine și nu pe concurență…", en: "If I ask why someone would pick you over the competition…",
      a: [["Sincer, nu știu sigur", "Honestly, I'm not sure"], ["Pentru preț", "Because of the price"], ["Am un răspuns, dar nu-l spun în comunicare", "I have an answer, but I don't say it anywhere"], ["Îl spun în fiecare postare", "I say it in every post"]] },
    { ro: "Cum arată postările tale, puse una lângă alta?", en: "What do your posts look like side by side?",
      a: [["Fiecare altfel, cum iese", "Each one different, whatever comes out"], ["Am un logo, restul e improvizat", "I have a logo, the rest is improvised"], ["Am 2-3 culori și un stil pe care le țin", "I have 2-3 colours and a style I stick to"], ["Am brand book și îl respectă toată lumea", "I have a brand book and everyone follows it"]] },
    { ro: "Cât de des postezi?", en: "How often do you post?",
      a: [["Aproape deloc", "Almost never"], ["Când am timp", "When I have time"], ["Săptămânal, cu reeluri", "Weekly, with reels"], ["Am plan pe lună și îl respect", "I have a monthly plan and follow it"]] },
    { ro: "Reclame plătite pe Facebook, Instagram sau Google?", en: "Paid ads on Facebook, Instagram or Google?",
      a: [["Niciodată", "Never"], ["Am apăsat pe „Promovează” de câteva ori", "I've hit 'Boost' a few times"], ["Am rulat campanii din Ads Manager", "I've run campaigns in Ads Manager"], ["Aduc clienți și știu cât mă costă un client", "They bring clients and I know my cost per client"]] },
    { ro: "Clienții care au cumpărat o dată de la tine…", en: "Customers who bought from you once…",
      a: [["Nu mai aud de ei", "I never hear from them again"], ["Revin singuri, uneori", "Sometimes come back on their own"], ["Le scriu din când în când", "Hear from me now and then"], ["Fac parte dintr-o comunitate și revin constant", "Are part of a community and keep coming back"]] },
  ];
  const R = {
    scoarta: { n: "01", ro: "Scoarța", en: "Bark",
      tro: "Ești la început, și asta e cel mai bun loc din care să pornești. Înainte de postări și reclame, ne uităm la ce ai deja și la cine vrei să ajungi.",
      ten: "You're at the start, which is the best place to begin. Before posts and ads, we look at what you already have and who you want to reach." },
    rasina: { n: "02", ro: "Rășina", en: "Resin",
      tro: "Ai o afacere, dar povestea ei încă nu se aude. Îți lipsește fraza care spune de ce tu: din ea se leagă tot restul.",
      ten: "You have a business, but its story isn't heard yet. You're missing the sentence that says why you: everything else hangs on it." },
    finisaj: { n: "03", ro: "Finisajul", en: "Finish",
      tro: "Știi cine ești. Acum trebuie să se și vadă: culori, stil, conținut care se recunoaște fără logo.",
      ten: "You know who you are. Now it has to show: colours, style, content people recognise without the logo." },
    stralucire: { n: "04", ro: "Strălucirea", en: "Shine",
      tro: "Brandul arată bine. Pasul următor e să-l duci la oameni: reeluri care prind, reclame care aduc clienți, nu doar like-uri.",
      ten: "Your brand looks good. Next is taking it to people: reels that hook, ads that bring clients, not just likes." },
    fir: { n: "05", ro: "Firul", en: "Thread",
      tro: "Respect. Ai un brand care strălucește. Acum îl ții aproape de oameni și crești împreună cu ei. Vino să ne povestești cum ai făcut.",
      ten: "Respect. Your brand shines. Now it's about keeping people close and growing with them. Come tell us how you did it." },
  };
  const order = ["scoarta", "rasina", "finisaj", "stralucire", "fir"];
  const game = document.getElementById("ur-game");
  if (game) {
    const step = (k) => game.querySelectorAll("[data-step]").forEach((s) => (s.hidden = s.dataset.step !== k));
    const miniDoor = game.querySelector(".ur-game__door");
    const leafL = game.querySelector(".ur-mini__leaf--l"), leafR = game.querySelector(".ur-mini__leaf--r");
    const setDoor = (p) => { leafL.style.transform = `rotateY(${-100 * p}deg)`; leafR.style.transform = `rotateY(${100 * p}deg)`; };
    const chips = [...document.querySelectorAll(".ur-layers li")];
    let i = 0, score = [], result = null;
    const play = game.querySelector('[data-step="play"]');
    const show = () => {
      const q = Q[i];
      document.getElementById("ur-qn").textContent = L(`Întrebarea ${i + 1} din ${Q.length}`, `Question ${i + 1} of ${Q.length}`);
      const qe = document.getElementById("ur-q"); qe.textContent = L(q.ro, q.en);
      document.getElementById("ur-bar").style.width = `${(i / Q.length) * 100}%`;
      const opts = document.getElementById("ur-opts");
      opts.innerHTML = q.a.map((a, n) => `<button type="button" class="ur-opt" data-v="${n + 1}"><b>${"ABCD"[n]}</b><span>${L(a[0], a[1])}</span></button>`).join("");
      play.classList.remove("is-swap"); void play.offsetWidth; play.classList.add("is-swap");
      qe.focus({ preventScroll: true });
    };
    const finish = () => {
      const avg = score.reduce((a, b) => a + b, 0) / score.length;
      const k = avg < 1.75 ? "scoarta" : avg < 2.4 ? "rasina" : avg < 3 ? "finisaj" : avg < 3.6 ? "stralucire" : "fir";
      result = k;
      const r = R[k];
      document.getElementById("ur-bar").style.width = "100%";
      const le = document.getElementById("ur-r-layer");
      le.innerHTML = `${r.n} · ${L(r.ro, r.en)}<small>${L("din 5 straturi MIA", "of the 5 MIA layers")}</small>`;
      document.getElementById("ur-r-text").textContent = L(r.tro, r.ten);
      const up = upcoming();
      const match = up.find((s) => s.el.querySelector(`.ur-tag--layer`)?.textContent.includes(r.n)) || up[0];
      const nx = document.getElementById("ur-r-next");
      const df = (d) => new Intl.DateTimeFormat(isRo() ? "ro-RO" : "en-GB", { day: "numeric", month: "long", timeZone: TZ }).format(d);
      nx.textContent = match ? L(`Întâlnirea potrivită pentru tine: „${match.ro}”, pe ${df(match.start)}.`, `The right session for you: "${match.en}", on ${df(match.start)}.`) : "";
      document.getElementById("ur-r-book").onclick = () => { if (match) pick(match.el.dataset.start); };
      const fr = document.getElementById("ur-f-result"); if (fr) fr.value = `${r.n} ${r.ro}`;
      chips.forEach((c) => c.classList.toggle("is-on", c.dataset.layer === k));
      miniDoor.classList.add("is-done"); setDoor(1);
      step("result"); le.focus({ preventScroll: true });
      confetti();
    };
    game.addEventListener("click", (e) => {
      if (e.target.closest("[data-quiz-start]")) {
        i = 0; score = []; result = null; miniDoor.classList.remove("is-done"); setDoor(0);
        chips.forEach((c) => c.classList.remove("is-on")); step("play"); show(); return;
      }
      const o = e.target.closest(".ur-opt");
      if (!o || o.disabled) return;
      game.querySelectorAll(".ur-opt").forEach((b) => (b.disabled = true));
      o.classList.add("is-picked");
      score.push(+o.dataset.v); i++;
      setDoor(i / Q.length * .75);
      setTimeout(() => (i < Q.length ? show() : finish()), reduce ? 0 : 320);
    });
    document.getElementById("ur-r-share")?.addEventListener("click", async () => {
      const r = R[result] || R.scoarta;
      const text = L(`Brandul meu e în stratul ${r.ro} la Testul Ușii Roșii. Tu în ce strat ești?`, `My brand is in the ${r.en} layer on the Red Door Test. Which layer are you in?`);
      const url = "https://miashellac.com/comunitate/#test";
      try { if (navigator.share) { await navigator.share({ title: "Ușa Roșie by MIA", text, url }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(`${text} ${url}`); const b = document.getElementById("ur-r-share"); const t = b.textContent; b.textContent = L("Link copiat ✓", "Link copied ✓"); setTimeout(() => (b.textContent = t), 2000); } catch {}
    });
  }

  // ---------- confetti in MIA colours ----------
  function confetti() {
    const c = document.getElementById("ur-confetti");
    if (!c || reduce) return;
    const ctx = c.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
    const w = (c.width = c.offsetWidth * dpr), h = (c.height = c.offsetHeight * dpr);
    const cols = ["#9E1B24", "#F6EBDD", "#ffffff", "#d9b46a", "#5E0F18"];
    const P = Array.from({ length: 140 }, () => ({ x: w * (.3 + Math.random() * .4), y: h * .45, vx: (Math.random() - .5) * 16 * dpr, vy: (-Math.random() * 14 - 4) * dpr,
      s: (4 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[(Math.random() * cols.length) | 0], ribbon: Math.random() < .25 }));
    let f = 0;
    (function frame() {
      ctx.clearRect(0, 0, w, h);
      P.forEach((p) => { p.vy += .45 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.ribbon) ctx.fillRect(-p.s * 1.6, -p.s / 5, p.s * 3.2, p.s / 2.5); else ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6);
        ctx.restore(); });
      if (++f < 150) requestAnimationFrame(frame); else ctx.clearRect(0, 0, w, h);
    })();
  }

  // ---------- language switch: redraw what JS wrote ----------
  const redraw = () => { fmt(); tick(); renderMonth(); };
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ["class"] });
  redraw();
  setInterval(tick, 30000);
})();
