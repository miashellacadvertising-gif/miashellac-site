const now = new Date();
const live = (d) => d.status !== "draft" && d.status !== "Draft" && new Date(d.date) <= now;

export default {
  layout: "layouts/post.njk",
  kind: "post",
  status: "draft",
  ogType: "article",
  eleventyComputed: {
    seoTitle: (d) => (d.seo && d.seo.seo_title) || `${d.title} | MIA Blog & Media`,
    metaDescription: (d) => (d.seo && d.seo.meta_description) || d.excerpt || d.subtitle || "",
    ogImage: (d) => (d.seo && d.seo.og_image) || d.cover || "",
    canonicalUrl: (d) => (d.seo && d.seo.canonical) || "",
    noindex: (d) => !!(d.seo && d.seo.noindex),
    permalink: (d) => (live(d) ? `/blog/${d.slug || d.page.fileSlug}/` : false),
    readingMinutes: (d) => d.reading_time || Math.max(1, Math.round(
      String(d.page.rawInput || "").replace(/---[\s\S]*?---/, "").replace(/<[^>]+>|[#*_>`\[\]()!-]/g, " ")
        .split(/\s+/).filter(Boolean).length / 200)),
  },
};
