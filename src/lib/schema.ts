import { site, type Product } from "../data/site";
import { bagPhotoId } from "../data/photo-alts";
import { productPath } from "./format";

export function originOf(siteUrl: URL | undefined): string {
  return (siteUrl ?? new URL("https://rusopeat.example")).origin;
}

export function abs(siteUrl: URL | undefined, path: string): string {
  return new URL(path, siteUrl ?? "https://rusopeat.example").href;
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
    telephone: site.contact.mobileTel,
    email: site.contact.email,
    image: abs(siteUrl, site.images.og),
    logo: abs(siteUrl, "/brand/logo.svg"),
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.address,
      addressLocality: site.contact.city,
      addressRegion: site.contact.province,
      addressCountry: "IR",
    },
    areaServed: { "@type": "Country", "name": "IR" },
    currenciesAccepted: "IRR",
    paymentAccepted: "Zarinpal, Telephone",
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
  const url = abs(siteUrl, productPath(product.slug));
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
      url,
      priceCurrency: "IRR",
      price: String(product.priceToman * 10),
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
