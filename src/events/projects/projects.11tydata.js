const now = new Date();
const live = (d) => d.status !== "draft" && d.status !== "Draft" && new Date(d.date || 0) <= now;

export default {
  layout: "layouts/event.njk",
  kind: "event",
  status: "draft",
  bilingual: true,
  ogType: "article",
  eleventyComputed: {
    permalink: (d) => (live(d) ? `/events/${d.slug || d.page.fileSlug}/` : false),
    title: (d) => d.title_ro || d.title_en || "",
    seoTitle: (d) => `${d.title_en || d.title_ro} | MIA Events & Experiences`,
    metaDescription: (d) => d.summary_ro || d.summary_en || "",
    ogImage: (d) => d.cover || "",
  },
};
