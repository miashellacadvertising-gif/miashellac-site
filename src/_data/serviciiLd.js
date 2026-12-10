// JSON-LD helpers for the service and city pages.
const ORG = "https://miashellac.com/#org";
const BASE = "https://miashellac.com";
const area = (city) => city === "România"
  ? { "@type": "Country", name: "România" }
  : { "@type": "City", name: city, containedInPlace: { "@type": "Country", name: "România" } };

export default {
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
