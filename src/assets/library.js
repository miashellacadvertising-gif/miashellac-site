// "Biblioteca MIA / The MIA Library": quiz, guessing game, value calculator, STEPPS check, reading tracker, share, lead form.
// All texts come from the JSON in data-t on #lib-root, so the same script serves RO and EN.
(() => {
  const root = document.getElementById("lib-root");
  if (!root) return;
  const T = JSON.parse(root.dataset.t || "{}");
  const B = T.books; // [{id,t,img,href,why,first}]
  const byId = Object.fromEntries(B.map((b) => [b.id, b]));
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const url = location.origin + location.pathname;
  const enc = encodeURIComponent;
  const track = (n, p) => { try { if (window.gtag) gtag("event", n, p || {}); } catch (e) {} };

  // progress bar + floating CTA
  const bar = document.createElement("div"); bar.className = "lib-progress"; document.body.appendChild(bar);
  const fl = document.createElement("a"); fl.className = "lib-float"; fl.href = "#lib-quiz"; fl.textContent = T.float; document.body.appendChild(fl);
  const onScroll = () => {
    const h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.width = p * 100 + "%";
    const q = $("#lib-quiz").getBoundingClientRect(), f = $("#lib-contact").getBoundingClientRect();
    const near = (q.top < innerHeight && q.bottom > 0) || f.top < innerHeight;
    fl.classList.toggle("on", h.scrollTop > 900 && !near);
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // reveal
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.2 });
  $$(".lib-reveal,.lib-path").forEach((el) => io.observe(el));

  const shareRow = (text) => {
    const t = enc(text + " " + url);
    return `<div class="lib-actions">
      <a class="pri" href="https://wa.me/?text=${t}" target="_blank" rel="noopener">WhatsApp</a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}" target="_blank" rel="noopener">LinkedIn</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}" target="_blank" rel="noopener">Facebook</a>
      <button type="button" data-copy="${text.replace(/"/g, "&quot;")} ${url}">${T.copy}</button>
    </div>`;
  };
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = T.copied; } catch (err) { prompt(T.copy, b.dataset.copy); }
  });
  const confetti = (box) => {
    if (rm) return;
    const c = document.createElement("div"); c.className = "lib-confetti";
    for (let i = 0; i < 40; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%"; p.style.animationDelay = Math.random() * 0.6 + "s";
      p.style.background = ["#9E1B24", "#F6EBDD", "#e9c9b9", "#5E0F18"][i % 4];
      c.appendChild(p);
    }
    box.appendChild(c); setTimeout(() => c.remove(), 3200);
  };

  // 1) QUIZ: which book fits you now
  const quiz = $("#lib-quiz-box");
  if (quiz) {
    let step = 0, score = {};
    const Q = T.quiz;
    const draw = () => {
      if (step >= Q.length) return result();
      const q = Q[step];
      quiz.innerHTML = `<div class="lib-steps">${Q.map((_, i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("")}</div>
        <p class="lib-kicker">${T.qOf.replace("{n}", step + 1).replace("{t}", Q.length)}</p>
        <p class="lib-q">${q.q}</p>
        <div class="lib-opts">${q.o.map((o, i) => `<button type="button" data-i="${i}">${o[0]}</button>`).join("")}</div>`;
      $$("button", quiz).forEach((b) => b.addEventListener("click", () => {
        q.o[+b.dataset.i][1].forEach((id, k) => { score[id] = (score[id] || 0) + (k === 0 ? 2 : 1); });
        step++; draw();
      }));
    };
    const result = () => {
      const top = B.map((b) => b.id).sort((a, b) => (score[b] || 0) - (score[a] || 0))[0];
      const bk = byId[top];
      quiz.innerHTML = `<div class="lib-result"><img src="${bk.img}" alt="${bk.t}" width="400" height="500">
        <div><p class="lib-kicker">${T.yourBook}</p><h3 style="font-size:clamp(28px,4vw,42px)">${bk.t}</h3>
        <p>${bk.why}</p><p><strong style="color:#fff">${T.firstStep}</strong> ${bk.first}</p>
        <div class="lib-actions"><a class="pri" href="${bk.href}">${T.readSection}</a><button type="button" id="lib-again">${T.again}</button></div>
        <p style="margin-top:18px;font-size:14px">${T.shareQ}</p>${shareRow(T.shareQuiz.replace("{b}", bk.t))}</div></div>`;
      $("#lib-again").addEventListener("click", () => { step = 0; score = {}; draw(); });
      confetti(quiz.closest(".lib-game"));
      track("quiz_complete", { book: top });
    };
    draw();
  }

  // 2) GAME: guess the book
  const game = $("#lib-game-box");
  if (game) {
    const R = T.game; let i = 0, pts = 0;
    const draw = () => {
      if (i >= R.length) return end();
      game.innerHTML = `<div class="lib-steps">${R.map((_, k) => `<i class="${k < i ? "on" : ""}"></i>`).join("")}</div>
        <p class="lib-kicker">${T.round.replace("{n}", i + 1).replace("{t}", R.length)} · ${T.points}: ${pts}</p>
        <p class="lib-statement">„${R[i][0]}”</p>
        <div class="lib-covers">${B.map((b) => `<button type="button" data-id="${b.id}" aria-label="${b.t}"><img src="${b.img}" alt="${b.t}" width="160" height="200" loading="lazy"></button>`).join("")}</div>
        <p class="lib-feedback" aria-live="polite"></p>`;
      $$(".lib-covers button", game).forEach((b) => b.addEventListener("click", () => {
        if (game.dataset.lock) return; game.dataset.lock = 1;
        const ok = b.dataset.id === R[i][1];
        if (ok) pts++;
        b.classList.add(ok ? "ok" : "no");
        if (!ok) $(`.lib-covers button[data-id="${R[i][1]}"]`, game).classList.add("ok");
        $(".lib-feedback", game).textContent = (ok ? T.right : T.wrong) + " " + byId[R[i][1]].t + ". " + R[i][2];
        setTimeout(() => { delete game.dataset.lock; i++; draw(); }, rm ? 1400 : 2600);
      }));
    };
    const end = () => {
      const lvl = T.levels.find((l) => pts >= l[0]);
      game.innerHTML = `<p class="lib-kicker">${T.final}</p><p class="lib-score">${pts}/${R.length}</p>
        <h3 style="margin-top:10px">${lvl[1]}</h3><p>${lvl[2]}</p>
        <div class="lib-actions"><button type="button" class="pri" id="lib-replay">${T.replay}</button><a href="#lib-quiz">${T.toQuiz}</a></div>
        <p style="margin-top:18px;font-size:14px">${T.shareQ}</p>${shareRow(T.shareGame.replace("{p}", pts).replace("{t}", R.length))}`;
      $("#lib-replay").addEventListener("click", () => { i = 0; pts = 0; draw(); });
      if (pts >= R.length - 1) confetti(game.closest(".lib-game"));
      track("game_complete", { score: pts });
    };
    draw();
  }

  // 3) VALUE EQUATION calculator ($100M Offers)
  const val = $("#lib-value");
  if (val) {
    const ins = $$("input", val);
    const calc = () => {
      const [d, l, t, e] = ins.map((x) => +x.value);
      ins.forEach((x) => { x.previousElementSibling.querySelector("b").textContent = x.value; });
      const v = (d * l) / (t * e); // 0.01 .. 100
      const pct = Math.round((Math.log10(v) + 2) / 4 * 100);
      $("#lib-vbar").style.width = pct + "%";
      $("#lib-vnum").textContent = pct + "/100";
      const gains = [["d", (Math.min(10, d + 1) * l) / (t * e) - v], ["l", (d * Math.min(10, l + 1)) / (t * e) - v], ["t", (d * l) / (Math.max(1, t - 1) * e) - v], ["e", (d * l) / (t * Math.max(1, e - 1)) - v]];
      gains.sort((a, b) => b[1] - a[1]);
      $("#lib-vtip").innerHTML = `<strong>${T.vBest}</strong> ${T.vTips[gains[0][0]]}`;
    };
    ins.forEach((x) => x.addEventListener("input", calc)); calc();
  }

  // 4) STEPPS check (Contagious)
  const st = $$("#lib-stepps input");
  if (st.length) { const u = () => { $("#lib-stepps-res").textContent = T.stepps[st.filter((c) => c.checked).length]; }; st.forEach((c) => c.addEventListener("change", u)); u(); }

  // 5) Reading tracker, remembered in this browser only
  const shelf = $("#lib-shelf");
  if (shelf) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("mia-library") || "{}"); } catch (e) {}
    shelf.innerHTML = B.map((b) => `<div><img src="${b.img}" alt="" width="52" height="65" loading="lazy"><strong>${b.t}</strong>
      <select data-id="${b.id}" aria-label="${b.t}">${T.states.map((s, k) => `<option value="${k}"${+saved[b.id] === k ? " selected" : ""}>${s}</option>`).join("")}</select></div>`).join("");
    const upd = () => {
      const sel = $$("select", shelf), read = sel.filter((s) => s.value === "3").length;
      $("#lib-shelf-res").textContent = T.shelfRes.replace("{n}", read).replace("{t}", B.length);
      $("#lib-shelf-bar").style.width = (read / B.length * 100) + "%";
    };
    shelf.addEventListener("change", (e) => {
      const s = e.target.closest("select"); if (!s) return;
      saved[s.dataset.id] = s.value;
      try { localStorage.setItem("mia-library", JSON.stringify(saved)); } catch (err) {}
      upd();
    });
    upd();
  }

  // 6) lead form -> Netlify form "mia-inquiry"
  const form = $("#lib-form");
  if (form) form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button"); btn.disabled = true;
    const fd = new FormData(form);
    fd.set("Vision", (fd.get("Vision") ? fd.get("Vision") + "\n\n" : "") + T.src + (fd.get("Book") ? "\n" + T.bookLbl + ": " + fd.get("Book") : ""));
    fd.delete("Book");
    try {
      const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fd).toString() });
      if (!r.ok) throw new Error(r.status);
      form.style.display = "none"; $("#lib-ok").style.display = "block";
      track("generate_lead", { form: "blog-mia-library" });
    } catch (err) { form.submit(); }
  });
})();
