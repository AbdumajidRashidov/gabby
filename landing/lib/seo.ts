import { Metadata } from 'next';

export const baseMetadata: Metadata = {
  metadataBase: new URL('https://trygabby.ai'), // Replace with your actual domain
  title: {
    default: 'Gabby - AI Phone Assistant for Pizza Shops | Cambridge & London',
    template: '%s | Gabby',
  },
  description: 'Never miss another order. Gabby is an AI phone assistant that answers every call, takes orders perfectly, and sends them to your kitchen. Trusted by pizza shops in Cambridge and London.',
  keywords: [
    'AI phone assistant',
    'pizza shop phone system',
    'automated order taking',
    'restaurant AI assistant',
    'Cambridge pizza shops',
    'London pizza delivery',
    'phone answering service',
    'takeaway automation',
    '24/7 phone ordering',
    'UK pizza technology',
  ],
  authors: [{ name: 'Gabby' }],
  creator: 'Gabby',
  publisher: 'Gabby',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://trygabby.ai',
    siteName: 'Gabby',
    title: 'Gabby - AI Phone Assistant for Pizza Shops',
    description: 'Never miss another order. AI phone assistant for pizza shops in Cambridge and London.',
    images: [
      {
        url: '/og-image.png', // Create this image
        width: 1200,
        height: 630,
        alt: 'Gabby AI Phone Assistant',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gabby - AI Phone Assistant for Pizza Shops',
    description: 'Never miss another order. AI phone assistant for pizza shops.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: '', // Add your Google Search Console verification code
  },
};

// JSON-LD Schema.org structured data for SEO and LLMs
export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Gabby',
  description: 'AI phone assistant for restaurants and pizza shops',
  url: 'https://trygabby.ai',
  logo: 'https://trygabby.ai/logo.png',
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'Customer Service',
    areaServed: ['Cambridge', 'London', 'GB'],
    availableLanguage: ['English'],
  },
  areaServed: [
    {
      '@type': 'City',
      name: 'Cambridge',
      '@id': 'https://en.wikipedia.org/wiki/Cambridge',
    },
    {
      '@type': 'City',
      name: 'London',
      '@id': 'https://en.wikipedia.org/wiki/London',
    },
  ],
};

export const softwareApplicationSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Gabby',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  offers: {
    '@type': 'Offer',
    price: '99',
    priceCurrency: 'GBP',
    priceValidUntil: '2026-12-31',
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '45',
  },
  description: 'AI-powered phone assistant that answers calls, takes orders, and integrates with kitchen printers for pizza shops and restaurants.',
};

export const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'How does Gabby work?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Gabby is an AI phone assistant that answers your restaurant phone, takes orders through natural conversation, validates delivery addresses, and sends orders directly to your kitchen printer and dashboard.',
      },
    },
    {
      '@type': 'Question',
      name: 'What areas does Gabby serve?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Gabby currently serves pizza shops in Cambridge and is expanding to London. We support all UK postcodes for delivery validation.',
      },
    },
    {
      '@type': 'Question',
      name: 'How much does Gabby cost?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Gabby starts at £99/month for up to 200 calls, with a 14-day free trial and no credit card required.',
      },
    },
    {
      '@type': 'Question',
      name: 'Can Gabby handle busy hours?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! Gabby answers every call instantly, even during your busiest Friday and Saturday nights. It never gets overwhelmed or needs a break.',
      },
    },
  ],
};

export const localBusinessSchema = (location: 'cambridge' | 'london') => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  serviceType: 'AI Phone Assistant',
  provider: {
    '@type': 'Organization',
    name: 'Gabby',
  },
  areaServed: {
    '@type': 'City',
    name: location === 'cambridge' ? 'Cambridge' : 'London',
  },
  audience: {
    '@type': 'BusinessAudience',
    name: 'Pizza Shop Owners',
  },
});
