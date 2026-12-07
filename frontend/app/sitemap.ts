import type { MetadataRoute } from 'next';
import { catalog } from '@/lib/api';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

type SitemapRecord = {
  slug: string;
  updated_at?: string | null;
};

type ProductIndex = {
  data: SitemapRecord[];
  last_page: number;
};

function sitemapEntry(path: string, updatedAt?: string | null): MetadataRoute.Sitemap[number] {
  return {
    url: new URL(path, SITE_URL).toString(),
    ...(updatedAt ? { lastModified: new Date(updatedAt) } : {}),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const firstProductPage = await catalog<ProductIndex>('/products?per_page=60&page=1', 3600);
  const remainingProductPages = await Promise.all(
    Array.from({ length: firstProductPage.last_page - 1 }, (_, index) =>
      catalog<ProductIndex>(`/products?per_page=60&page=${index + 2}`, 3600),
    ),
  );
  const [collections, pages] = await Promise.all([
    catalog<SitemapRecord[]>('/collections', 3600),
    catalog<SitemapRecord[]>('/pages', 3600),
  ]);
  const products = [
    ...firstProductPage.data,
    ...remainingProductPages.flatMap((page) => page.data),
  ];

  return [
    sitemapEntry('/'),
    sitemapEntry('/products'),
    sitemapEntry('/collections'),
    sitemapEntry('/custom-order'),
    ...products.map((product) => sitemapEntry(`/products/${product.slug}`, product.updated_at)),
    ...collections.map((collection) => sitemapEntry(`/collections/${collection.slug}`, collection.updated_at)),
    ...pages.map((page) => sitemapEntry(`/pages/${page.slug}`, page.updated_at)),
  ];
}
