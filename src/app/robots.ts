import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/privacy'],
        disallow: ['/room/', '/api/'],
      },
    ],
    sitemap: 'https://chitzi.sitenet.in/sitemap.xml',
  };
}
