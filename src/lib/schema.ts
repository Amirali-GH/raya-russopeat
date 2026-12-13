import { site, type Product } from "../data/site";
import { bagPhotoId } from "../data/photo-alts";
export function originOf(siteUrl: URL | undefined): string {
  return (siteUrl ?? new URL("https://russopeat.com")).origin;
}

export function abs(siteUrl: URL | undefined, path: string): string {
  return new URL(path, siteUrl ?? "https://russopeat.com").href;
}

export function storeNode(siteUrl: URL | undefined) {
  const origin = originOf(siteUrl);
  return {
    "@type": ["LocalBusiness", "Store"],
    "@id": `${origin}/#store`,
    name: site.brand.name,
    legalName: site.brand.legalName,
    description: site.brand.shortDescription,
    url: origin + "/",
    telephone: site.contact.people.map((person) => person.mobileTel),
    contactPoint: site.contact.people.map((person) => ({
      "@type": "ContactPoint",
      telephone: person.mobileTel,
      name: person.name,
      contactType: "sales",
      availableLanguage: ["fa"],
      url: abs(siteUrl, "/sefaresh"),
    })),
    image: abs(siteUrl, site.images.og),
    logo: abs(siteUrl, "/brand/lockup.png"),
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.address,
      addressLocality: site.contact.city,
      addressRegion: site.contact.province,
      addressCountry: "IR",
    },
    areaServed: { "@type": "Country", "name": "IR" },
    currenciesAccepted: "IRR",
    paymentAccepted: "Telephone",
    inLanguage: "fa",
  };
}

export function websiteNode(siteUrl: URL | undefined) {
  const origin = originOf(siteUrl);
  return {
    "@type": "WebSite",
    "@id": `${origin}/#website`,
    url: origin + "/",
    name: site.brand.name,
    inLanguage: "fa-IR",
    publisher: { "@id": `${origin}/#store` },
  };
}

export function graph(siteUrl: URL | undefined, nodes: Record<string, unknown>[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [storeNode(siteUrl), websiteNode(siteUrl), ...nodes],
  };
}

export function breadcrumbNode(
  siteUrl: URL | undefined,
  crumbs: { name: string; path: string }[],
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: abs(siteUrl, crumb.path),
    })),
  };
}

export function productNode(siteUrl: URL | undefined, product: Product) {
  return {
    "@type": "Product",
    name: product.name,
    description: product.seoDescription,
    sku: product.sku,
    image: abs(siteUrl, `/images/rusopeat/${bagPhotoId(product.volumeLiters)}-1280.webp`),
    brand: { "@type": "Brand", name: site.brand.name },
    category: "پیت ماس",
    material: "پیت ماس",
    additionalProperty: [
      { "@type": "PropertyValue", name: "حجم", value: `${product.volumeLiters} لیتر` },
      { "@type": "PropertyValue", name: "گرید", value: product.grade },
      { "@type": "PropertyValue", name: "رنگ", value: product.color },
      { "@type": "PropertyValue", name: "فرآوری", value: product.treatment },
    ],
    offers: {
      "@type": "Offer",
      url: abs(siteUrl, "/sefaresh"),
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": `${originOf(siteUrl)}/#store` },
      areaServed: "IR",
    },
  };
}

export function faqNode(items: { q: string; a: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
