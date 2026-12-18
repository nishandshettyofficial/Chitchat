import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-18T00:00:00.000Z');
  return [
    {
      url: 'https://chitzi.sitenet.in',
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: 'https://chitzi.sitenet.in/privacy',
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];
}
