import { site } from "../data/site";

/** Public catalog embedded in each page so the cart can price lines without a second request. */
export function clientCatalog() {
  return {
    storageKey: site.commerce.storageKey,
    pricesAreSample: site.pricesAreSample,
    products: site.products.map((product) => ({
      id: product.id,
      slug: product.slug,
      name: product.name,
      priceToman: product.priceToman,
      volumeLiters: product.volumeLiters,
      grade: product.grade,
      color: product.color,
      treatment: product.treatment,
    })),
  };
}

export type ClientProduct = ReturnType<typeof clientCatalog>["products"][number];
