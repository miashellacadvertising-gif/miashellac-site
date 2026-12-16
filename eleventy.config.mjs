import fs from "node:fs";
import path from "node:path";
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";

const TZ = "Europe/Bucharest";
const now = new Date();

// ---------- helpers ----------
const slugify = (s = "") =>
  s.toString().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const isLive = (d) =>
  d && d.status !== "draft" && d.status !== "Draft" && new Date(d.date) <= now;

const md = markdownIt({ html: true, linkify: true, typographer: true })
  .use(markdownItAnchor, { slugify, level: [2, 3] });

// external links: new tab + safe rel
const defaultLink = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^https?:\/\//.test(href) && !/^https?:\/\/(www\.)?miashellac\.com/.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener noreferrer");
  }
  return defaultLink(tokens, idx, opts, env, self);
};
// tables scroll on mobile
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>';
md.renderer.rules.table_close = () => "</table></div>";
// images lazy
const defaultImg = md.renderer.rules.image;
md.renderer.rules.image = (tokens, idx, opts, env, self) => {
  tokens[idx].attrSet("loading", "lazy");
  tokens[idx].attrSet("decoding", "async");
  return defaultImg(tokens, idx, opts, env, self);
};

// ---------- original site (passthrough + BLOG link in menu) ----------
function copyOriginal(outDir) {
  const src = "site-original";
  if (!fs.existsSync(src)) return;
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
  for (const file of walk(src)) {
    const rel = path.relative(src, file);
    const dest = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (rel === "index.html") {
      let h = fs.readFileSync(file, "utf8");
      // logo for the blog header (taken from the homepage itself)
      const m = h.match(/<img src="(data:image\/(png|jpe?g|webp);base64,[^"]+)" alt="MIA[^"]*"/);
      if (m) {
        fs.mkdirSync(path.join(outDir, "assets"), { recursive: true });
        fs.writeFileSync(path.join(outDir, "assets", "mia-logo.png"),
          Buffer.from(m[1].split(",")[1], "base64"));
      }
      // only change on the homepage: a BLOG link in the menu, right after PORTFOLIO.
      // (The PORTFOLIO link itself is added by the Netlify snippet, so we clone it once it exists.)
      // crawlable links to the service and city pages, in a band just above the homepage footer
      if (!h.includes("mia-seo-links")) {
        const sv = JSON.parse(fs.readFileSync("src/_data/servicii.json", "utf8"));
        const a = (href, t) => `<a href="${href}" style="color:#F6EBDD;text-decoration:none;border-bottom:1px solid rgba(246,235,221,.25);padding:4px 0">${t}</a>`;
        const band = `<nav id="mia-seo-links" aria-label="Servicii și orașe MIA" style="background:#5E0F18;color:#F6EBDD"><div style="max-width:1120px;margin:0 auto;padding:36px 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:22px 40px;font-family:Montserrat,Arial,sans-serif;font-size:14px;line-height:1.5">`
          + `<div><p style="margin:0 0 10px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75"><span class="ro">Servicii în București</span><span class="en">Services in Bucharest</span></p><div style="display:flex;flex-direction:column;gap:6px">${a("/servicii/", "Toate serviciile MIA")}${sv.services.map((x) => a(`/servicii/${x.slug}/`, x.h1)).join("")}</div></div>`
          + `<div><p style="margin:0 0 10px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75"><span class="ro">Servicii în Brașov</span><span class="en">Services in Brașov</span></p><div style="display:flex;flex-direction:column;gap:6px">${sv.brasov.map((x) => a(`/servicii/${x.slug}/`, x.h1)).join("")}</div></div>`
          + `<div><p style="margin:0 0 10px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75"><span class="ro">Agenție de marketing în toată România</span><span class="en">Marketing agency across Romania</span></p><div style="display:flex;flex-direction:column;gap:6px">${sv.cities.map((x) => a(`/${x.slug}/`, `Agenție de marketing ${x.city}`)).join("")}</div></div>`
          + `<div><p style="margin:0 0 10px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75"><span class="ro">Internațional</span><span class="en">International</span></p><div style="display:flex;flex-direction:column;gap:6px">${a("/en/services/", "MIA international")}${sv.intl.map((x) => a(`/en/${x.slug}/`, `Marketing agency ${x.city}`)).join("")}</div></div>`
          + `</div></nav>`;
        const k = h.lastIndexOf("</section>");
        if (k > -1) h = h.slice(0, k + 10) + "\n" + band + h.slice(k + 10);
      }
      if (!h.includes("mia-blog-nav")) {
        const add = `<style>@media (max-width:900px){#mia-blog-nav,#mia-events-nav,#mia-community-nav{display:none!important}}@media (min-width:901px){#mia-blog-hero,#mia-events-hero,#mia-community-hero{display:none!important}}@media (max-width:900px){#mia-blog-hero,#mia-events-hero,#mia-community-hero{display:flex!important;width:fit-content;justify-content:center;margin:8px auto!important}}#mia-community-nav,#mia-community-hero{gap:8px;align-items:center}#mia-community-nav::before,#mia-community-hero::before{content:'';display:inline-block;width:9px;height:13px;margin-right:8px;border-radius:5px 5px 0 0;background:#9E1B24;animation:miaDoorPing 2.2s infinite}@keyframes miaDoorPing{0%{box-shadow:0 0 0 0 rgba(158,27,36,.5)}70%{box-shadow:0 0 0 7px rgba(158,27,36,0)}100%{box-shadow:0 0 0 0 rgba(158,27,36,0)}}@media (prefers-reduced-motion:reduce){#mia-community-nav::before,#mia-community-hero::before{animation:none}}</style>
<script>(function(){var n=0;function go(){var pf=document.getElementById('mia-pf-nav');if(document.getElementById('mia-blog-nav'))return;if(!pf){if(n++<150)setTimeout(go,100);return;}var c=pf.cloneNode(true);c.id='mia-blog-nav';c.setAttribute('href','/blog/');c.removeAttribute('target');if(c.children.length>=2){c.children[0].textContent='Blog';c.children[1].textContent='Blog';}else{c.textContent='Blog';}pf.parentNode.insertBefore(c,pf.nextSibling);var e=c.cloneNode(true);e.id='mia-events-nav';e.setAttribute('href','/events/');if(e.children.length>=2){e.children[0].textContent='Events';e.children[1].textContent='Evenimente';}else{e.textContent='Events';}c.parentNode.insertBefore(e,c.nextSibling);var u=e.cloneNode(true);u.id='mia-community-nav';u.setAttribute('href','/comunitate/');if(u.children.length>=2){u.children[0].textContent='Community';u.children[1].textContent='Comunitate';}else{u.textContent='Comunitate';}e.parentNode.insertBefore(u,e.nextSibling);var hero=document.getElementById('mia-pf-hero');var src=[].slice.call(document.querySelectorAll('a[href="#packages"]')).filter(function(a){return /border/.test(a.getAttribute('style')||'')})[0];if(hero&&src&&!document.getElementById('mia-blog-hero')){var last=hero;[['mia-blog-hero','/blog/','Blog','Blog'],['mia-events-hero','/events/','Events','Evenimente'],['mia-community-hero','/comunitate/','Community','Comunitate']].forEach(function(x){var k=src.cloneNode(true);k.id=x[0];k.setAttribute('href',x[1]);if(k.children.length>=2){k.children[0].textContent=x[2];k.children[1].textContent=x[3];}else{k.textContent=x[2];}last.parentNode.insertBefore(k,last.nextSibling);last=k;});var fit=function(){var w=Math.max(hero.offsetWidth,src.offsetWidth);['mia-blog-hero','mia-events-hero','mia-community-hero'].forEach(function(i){var el=document.getElementById(i);if(el){el.style.boxSizing='border-box';el.style.minWidth=w+'px';}});};fit();addEventListener('resize',fit);}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();</script>
`;
        const i = h.lastIndexOf("</body>");
        h = i > -1 ? h.slice(0, i) + add + h.slice(i) : h + add;
      }
      // floating "now playing" card that leads to the music article
      if (!h.includes("mia-music-note")) {
        const card = `<a id="mia-music-note" href="/blog/muzica-in-marketing/" aria-label="Articol nou: Muzica îți curge prin vene. La fel și marketingul." style="position:fixed;left:18px;bottom:18px;z-index:9999;display:flex;align-items:center;gap:12px;max-width:330px;padding:10px 38px 10px 10px;background:#140c0d;color:#F6EBDD;border:1px solid rgba(246,235,221,.18);border-radius:16px;box-shadow:0 12px 34px rgba(0,0,0,.35);font-family:Montserrat,Arial,sans-serif;text-decoration:none;transform:translateY(140%);transition:transform .7s cubic-bezier(.2,.8,.2,1)">`
          + `<span aria-hidden="true" style="flex:none;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle,#9E1B24 0 7px,#111 8px 15px,#2a2a2a 16px 17px,#111 18px 21px,#2a2a2a 22px 23px,#111 24px);animation:miaSpin 3.2s linear infinite"></span>`
          + `<span style="display:flex;flex-direction:column;gap:2px;line-height:1.3"><span style="font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#d9a3a8"><span class="mro">♪ Acum pe blog</span><span class="men">♪ Now playing on the blog</span></span><span style="font-size:13.5px;font-weight:600"><span class="mro">Muzica îți curge prin vene. La fel și marketingul.</span><span class="men">Music runs through your veins. So does marketing.</span></span><span style="font-size:11.5px;opacity:.75"><span class="mro">15 artiști · pian MIA · joc · soundtrack →</span><span class="men">15 artists · MIA piano · game · soundtrack →</span></span></span>`
          + `<button type="button" aria-label="Închide" id="mia-music-x" style="position:absolute;top:6px;right:8px;background:none;border:0;color:#F6EBDD;opacity:.6;font-size:18px;cursor:pointer;line-height:1">×</button></a>`
          + `<style>@keyframes miaSpin{to{transform:rotate(360deg)}}#mia-music-note.on{transform:none!important}@media (prefers-reduced-motion:reduce){#mia-music-note span{animation:none!important}}@media (max-width:600px){#mia-music-note{left:10px;right:86px;bottom:12px;max-width:none;padding-right:30px}#mia-music-note>span:first-child{width:38px!important;height:38px!important}}</style>`
          + `<script>(function(){var c=document.getElementById('mia-music-note'),k='mia-music-note-x';try{if(localStorage.getItem(k)){c.remove();return;}}catch(e){}function sync(){var r=document.getElementById('ro'),ro=!!(r&&r.checked);[].forEach.call(c.querySelectorAll('.mro'),function(x){x.style.display=ro?'inline':'none'});[].forEach.call(c.querySelectorAll('.men'),function(x){x.style.display=ro?'none':'inline'});c.setAttribute('href',ro?'/blog/muzica-in-marketing/':'/en/blog/music-in-marketing/');}sync();document.addEventListener('change',sync,true);document.addEventListener('click',function(){setTimeout(sync,50)},true);setTimeout(function(){c.classList.add('on')},1800);document.getElementById('mia-music-x').addEventListener('click',function(e){e.preventDefault();e.stopPropagation();c.remove();try{localStorage.setItem(k,'1')}catch(e){}});})();</script>`;
        const j = h.lastIndexOf("</body>");
        h = j > -1 ? h.slice(0, j) + card + h.slice(j) : h + card;
      }
      fs.writeFileSync(dest, h);
    } else {
      fs.copyFileSync(file, dest);
    }
  }
}

export default function (eleventyConfig) {
  eleventyConfig.setLibrary("md", md);
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/uploads": "uploads" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.addWatchTarget("src/assets");
  eleventyConfig.on("eleventy.before", ({ directories }) => copyOriginal(directories.output));

  // ---------- collections ----------
  eleventyConfig.addCollection("posts", (api) =>
    api.getFilteredByGlob("src/blog/posts/*.md").filter((p) => isLive(p.data))
      .sort((a, b) => new Date(b.data.date) - new Date(a.data.date)));

  // English versions of articles (/en/blog/...): only in the sitemap, not in the /blog/ list or feed
  eleventyConfig.addCollection("postsEn", (api) =>
    api.getFilteredByGlob("src/en/blog/posts/*.md").filter((p) => isLive(p.data))
      .sort((a, b) => new Date(b.data.date) - new Date(a.data.date)));

  eleventyConfig.addCollection("press", (api) =>
    api.getFilteredByGlob("src/press/*.md").filter((p) => isLive(p.data))
      .sort((a, b) => new Date(b.data.date) - new Date(a.data.date)));

  // everything shown in the grid: articles + press appearances
  eleventyConfig.addCollection("stories", (api) => {
    const posts = api.getFilteredByGlob("src/blog/posts/*.md").filter((p) => isLive(p.data));
    const press = api.getFilteredByGlob("src/press/*.md").filter((p) => isLive(p.data));
    return [...posts, ...press].sort((a, b) => new Date(b.data.date) - new Date(a.data.date));
  });

  // one page per category that has at least one published story
  eleventyConfig.addCollection("catPages", (api) => {
    const cats = JSON.parse(fs.readFileSync("src/_data/categories.json", "utf8"));
    const posts = api.getFilteredByGlob("src/blog/posts/*.md").filter((p) => isLive(p.data));
    const press = api.getFilteredByGlob("src/press/*.md").filter((p) => isLive(p.data));
    return cats.filter((c) => (c.key === "mia-in-the-press" && press.length)
      || posts.some((p) => p.data.category === c.key));
  });

  // ---------- Events & Experiences ----------
  const eventLive = (d) => d.status !== "draft" && d.status !== "Draft" && new Date(d.date || 0) <= now;
  eleventyConfig.addCollection("eventProjects", (api) =>
    api.getFilteredByGlob("src/events/projects/*.md").filter((p) => eventLive(p.data))
      .sort((a, b) => (a.data.order ?? 999) - (b.data.order ?? 999) || new Date(b.data.date) - new Date(a.data.date)));

  // every photo and video of every published project, for the gallery
  eleventyConfig.addFilter("eventMedia", (projects = []) => {
    const out = [];
    for (const p of projects) {
      const d = p.data, base = { cat: d.category || "", gift: d.gift_type || "", url: p.url, ptitle: d.title_ro || d.title_en, ptitle_en: d.title_en || d.title_ro };
      for (const v of d.videos || []) {
        const yt = (String(v.youtube || "").match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
        if (yt || v.file) out.push({ ...base, type: "video", yt, file: v.file, poster: v.poster || "", vertical: !!v.vertical || /shorts\//.test(v.youtube || ""), title: v.title || base.ptitle });
      }
      if (d.cover) out.push({ ...base, type: "image", src: d.cover, alt: d.cover_alt || base.ptitle });
      for (const g of d.gallery || []) if (g.image) out.push({ ...base, type: "image", src: g.image, alt: g.alt || base.ptitle, caption: g.caption || "" });
    }
    return out;
  });
  // ---------- Ușa Roșie (community): schema.org Event for every published session ----------
  eleventyConfig.addFilter("urEvents", (sessions = [], site = {}) => sessions.map((s) => {
    const start = new Date(s.date);
    const end = new Date(start.getTime() + (s.duration_min || 90) * 60000);
    const online = s.location === "online";
    return {
      "@type": "Event",
      name: `${s.title_ro} | Ușa Roșie by MIA`,
      description: s.text_ro,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: online ? "https://schema.org/OnlineEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode",
      isAccessibleForFree: true,
      inLanguage: "ro",
      image: [site.url + "/assets/blog/usa-rosie-mia-shellac-agentie-marketing-bucuresti-cismigiu-og.jpg"],
      url: site.url + "/comunitate/#calendar",
      location: online ? { "@type": "VirtualLocation", url: site.url + "/comunitate/" } : {
        "@type": "Place", name: "MIA Shellac, Ușa Roșie",
        address: { "@type": "PostalAddress", streetAddress: "Strada Sfântul Constantin 24", addressLocality: "București", postalCode: "010219", addressCountry: "RO" },
      },
      offers: { "@type": "Offer", price: 0, priceCurrency: "RON", availability: "https://schema.org/InStock", url: site.url + "/comunitate/#inscriere", validFrom: "2026-12-07T00:00:00+02:00" },
      organizer: { "@type": "Organization", name: site.name, url: site.url },
      performer: { "@type": "Organization", name: site.name },
    };
  }));
  eleventyConfig.addFilter("byKey", (arr = [], key, val) => arr.filter((x) => (x.data ? x.data[key] : x[key]) === val));
  eleventyConfig.addFilter("otherThan", (arr = [], url, n = 3) => arr.filter((p) => p.url !== url).slice(0, n));
  eleventyConfig.addFilter("hasText", (cats = []) => cats.filter((c) => (c.text_ro || c.text_en || c.image)));
  // bilingual text: <span lang=ro> + <span lang=en>; English falls back to Romanian and the reverse
  eleventyConfig.addShortcode("t", (ro = "", en = "") => {
    ro = ro || en; en = en || ro;
    if (ro === en) return ro;
    return `<span class="t-ro" lang="ro">${ro}</span><span class="t-en" lang="en">${en}</span>`;
  });
  eleventyConfig.addShortcode("tmd", (ro = "", en = "") => {
    ro = ro || en; en = en || ro;
    if (ro === en) return md.render(ro);
    return `<div class="t-ro" lang="ro">${md.render(ro)}</div><div class="t-en" lang="en">${md.render(en)}</div>`;
  });

  eleventyConfig.addCollection("featured", (api) =>
    api.getFilteredByGlob("src/blog/posts/*.md").filter((p) => isLive(p.data) && p.data.featured)
      .sort((a, b) => (a.data.featured_order ?? 99) - (b.data.featured_order ?? 99)
        || new Date(b.data.date) - new Date(a.data.date)).slice(0, 3));

  // ---------- filters ----------
  eleventyConfig.addFilter("slugify", slugify);
  eleventyConfig.addFilter("md", (s = "") => md.render(s));
  eleventyConfig.addFilter("mdInline", (s = "") => md.renderInline(s));
  eleventyConfig.addFilter("roDateYear", () => now.getFullYear());
  eleventyConfig.addFilter("ytId", (u = "") => (String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1] || "");
  eleventyConfig.addFilter("head", (a = [], n) => a.slice(0, n));
  eleventyConfig.addFilter("map", (a = [], k) => a.map((x) => x[k]));
  eleventyConfig.addFilter("rssDate", (d) => new Date(d).toUTCString());
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString());
  eleventyConfig.addFilter("roDate", (d) => new Intl.DateTimeFormat("ro-RO",
    { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(d)));
  eleventyConfig.addFilter("enDate", (d) => new Intl.DateTimeFormat("en-GB",
    { day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(new Date(d)));
  eleventyConfig.addFilter("readingTime", (content = "", manual) => {
    if (manual) return manual;
    const words = content.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  });
  eleventyConfig.addFilter("absUrl", (u, base) => (!u ? "" : /^https?:/.test(u) ? u : base.replace(/\/$/, "") + u));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("striptags", (s = "") => s.replace(/<[^>]+>/g, ""));
  eleventyConfig.addFilter("truncate", (s = "", n = 160) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s));
  eleventyConfig.addFilter("catLabel", (key, cats) => (cats.find((c) => c.key === key) || {}).label || key);
  eleventyConfig.addFilter("isNewish", (d) => (now - new Date(d)) / 864e5 <= 14);

  // counts per category, from stories
  eleventyConfig.addFilter("catCounts", (stories) => {
    const c = {};
    for (const s of stories) {
      const k = s.data.kind === "press" ? "mia-in-the-press" : s.data.category;
      c[k] = (c[k] || 0) + 1;
    }
    return c;
  });

  // related: manual first, then same category, then most recent
  eleventyConfig.addFilter("related", (posts, page, manual = []) => {
    const others = posts.filter((p) => p.url !== page.url);
    const picked = [];
    for (const slug of manual || []) {
      const f = others.find((p) => p.data.slug === slug || p.fileSlug === slug);
      if (f && !picked.includes(f)) picked.push(f);
    }
    for (const p of others.filter((p) => p.data.category === page.data?.category)) if (!picked.includes(p)) picked.push(p);
    for (const p of others) if (!picked.includes(p)) picked.push(p);
    return picked.slice(0, 3);
  });

  // ---------- responsive images ----------
  // Every <img> pointing at /uploads/ is resized to several widths and served as WebP + JPEG.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    extensions: "html",
    formats: ["webp", "jpeg"],
    widths: [480, 800, 1200, 1800],
    urlPath: "/img/",
    outputDir: "_site/img/",
    failOnError: false,
    // the hash changes when the image changes, so browsers never keep an old picture (these files are cached for a year)
    filenameFormat: (id, src, width, format) => `${path.basename(src, path.extname(src))}-${String(id).slice(0, 8)}-${width}.${format}`,
    htmlOptions: { imgAttributes: { loading: "lazy", decoding: "async" } },
  });
  eleventyConfig.addShortcode("img", (src, alt = "", sizes = "100vw", cls = "", eager = false) => {
    if (!src) return "";
    const esc = (v) => String(v).replace(/"/g, "&quot;");
    return `<img src="${esc(src)}" alt="${esc(alt)}" sizes="${sizes}" class="${cls}" loading="${eager ? "eager" : "lazy"}" decoding="async"${eager ? ' fetchpriority="high"' : ""}>`;
  });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
  };
}
