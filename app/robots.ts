import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/beta', '/auth/login', '/auth/sign-up', '/legal/', '/contact'],
        disallow: [
          '/dashboard/',
          '/wallet/',
          '/social/',
          '/settings/',
          '/reports/new',
          '/api/',
          '/onboarding/',
        ],
      },
    ],
    sitemap: 'https://rlyehwallet.com/sitemap.xml',
  }
}
