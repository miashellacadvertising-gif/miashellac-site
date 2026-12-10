// JSON-LD helpers for the service and city pages.
const ORG = "https://miashellac.com/#org";
const BASE = "https://miashellac.com";
const area = (city) => city === "România"
  ? { "@type": "Country", name: "România" }
  : { "@type": "City", name: city, containedInPlace: { "@type": "Country", name: "România" } };

const intlFaq = (c) => [
  { q: `Do you work with ${c.city} brands if your team is in Bucharest?`, a: `Yes. Strategy, editing and campaign management are done remotely, and we come to ${c.city} for shoot days and key meetings, or work with local creators we brief and direct. Communication is in English.` },
  { q: "How much does MIA cost?", a: "Monthly packages start at €1,500 (MIA Essential), €2,900 (MIA Signature) and €4,500 (MIA 360°). One-off projects are quoted individually in MIA Atelier, and the first brand assessment is free." },
  { q: "Which platforms do you cover?", a: "Instagram, TikTok, LinkedIn, Facebook, YouTube Shorts, plus Meta, Google and TikTok ads, websites and SEO." },
  { q: "How fast can we start?", a: "After a first call and a free assessment, we usually start within two weeks, with a 90-day plan." }
];

export default {
  intlFaq,
  intl(c, url, faq) {
    return JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Service", "@id": BASE + url + "#service", name: c.h1, description: c.meta, url: BASE + url, serviceType: "Marketing agency",
          provider: { "@id": ORG, "@type": ["Organization", "ProfessionalService"], name: "MIA Shellac | Marketing in Action", telephone: "+40755108889", email: "contact@miashellac.com",
            address: { "@type": "PostalAddress", streetAddress: "Strada Sfântul Constantin 24", addressLocality: "Bucharest", postalCode: "010219", addressCountry: "RO" } },
          areaServed: [{ "@type": "City", name: c.city }, { "@type": "Place", name: c.region }],
          availableLanguage: ["en", "ro"] },
        { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
        { "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "MIA Shellac", item: BASE + "/" },
          { "@type": "ListItem", position: 2, name: "Services", item: BASE + "/en/services/" },
          { "@type": "ListItem", position: 3, name: c.h1, item: BASE + url } ] }
      ]
    }).replace(/</g, "\\u003c");
  },
  page(p, url, city, serviceName) {
    const crumbs = [
      { "@type": "ListItem", position: 1, name: "MIA Shellac", item: BASE + "/" },
      { "@type": "ListItem", position: 2, name: "Servicii", item: BASE + "/servicii/" },
      { "@type": "ListItem", position: 3, name: p.h1, item: BASE + url }
    ];
    return JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Service",
          "@id": BASE + url + "#service",
          name: serviceName || p.h1,
          description: p.meta,
          url: BASE + url,
          serviceType: serviceName || "Marketing",
          provider: {
            "@type": ["Organization", "ProfessionalService"], "@id": ORG,
            name: "MIA Shellac | Marketing in Action", telephone: "+40755108889", email: "contact@miashellac.com",
            address: { "@type": "PostalAddress", streetAddress: "Strada Sfântul Constantin 24", addressLocality: "București", postalCode: "010219", addressRegion: "Sector 1", addressCountry: "RO" }
          },
          areaServed: [area(city), area("România")]
        },
        p.faq && p.faq.length ? {
          "@type": "FAQPage",
          mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }))
        } : null,
        { "@type": "BreadcrumbList", itemListElement: crumbs }
      ].filter(Boolean)
    }).replace(/</g, "\\u003c");
  }
};
