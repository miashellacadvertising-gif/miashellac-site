// English versions of blog articles: same layout as the Romanian ones, at /en/blog/<slug>/.
// They are not listed on /blog/ or in the Romanian feed; they are linked from their Romanian version (hreflang).
const now = new Date();
const live = (d) => d.status !== "draft" && d.status !== "Draft" && new Date(d.date) <= now;

export default {
  layout: "layouts/post.njk",
  kind: "post-en",
  lang: "en",
  status: "draft",
  ogType: "article",
  eleventyComputed: {
    seoTitle: (d) => (d.seo && d.seo.seo_title) || `${d.title} | MIA Blog & Media`,
    metaDescription: (d) => (d.seo && d.seo.meta_description) || d.excerpt || d.subtitle || "",
    ogImage: (d) => (d.seo && d.seo.og_image) || d.cover || "",
    canonicalUrl: (d) => (d.seo && d.seo.canonical) || "",
    noindex: (d) => !!(d.seo && d.seo.noindex),
    permalink: (d) => (live(d) ? `/en/blog/${d.slug || d.page.fileSlug}/` : false),
    readingMinutes: (d) => d.reading_time || Math.max(1, Math.round(
      String(d.page.rawInput || "").replace(/---[\s\S]*?---/, "").replace(/<[^>]+>|[#*_>`\[\]()!-]/g, " ")
        .split(/\s+/).filter(Boolean).length / 200)),
  },
};
