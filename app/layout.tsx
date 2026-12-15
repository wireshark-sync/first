import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL('https://tiwariayush.in'),
  title: 'Ayush Tiwari | Computer Vision & Full-Stack Engineer',
  description: 'Ayush Tiwari is a computer vision and full-stack engineer building intelligent, production-ready software. Explore his projects, technical expertise, and contact information.',
  alternates: {
    canonical: '/',
  },
  keywords: [
    'Ayush Tiwari',
    'computer vision engineer',
    'full-stack developer',
    'software engineer',
    'computer vision projects',
  ],
  authors: [{ name: 'Ayush Tiwari', url: 'https://tiwariayush.in/' }],
  creator: 'Ayush Tiwari',
  publisher: 'Ayush Tiwari',
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/favicon.png',
    other: [
      { rel: 'icon', url: '/favicon-16.png' },
      { rel: 'icon', url: '/favicon-32.png' }
    ]
  },
  openGraph: {
    title: 'Ayush Tiwari | Computer Vision & Full-Stack Engineer',
    description: 'Computer vision and full-stack engineering projects by Ayush Tiwari.',
    url: '/',
    siteName: 'Ayush Tiwari',
    images: [
      {
        url: '/IMG_5812.jpg',
        width: 4284,
        height: 5712,
        alt: 'Portrait of Ayush Tiwari'
      }
    ],
    locale: 'en_US',
    type: 'website'
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ayush Tiwari | Computer Vision & Full-Stack Engineer',
    description: 'Computer vision and full-stack engineering projects by Ayush Tiwari.',
    images: ['/IMG_5812.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true
    }
  }
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://tiwariayush.in/#website',
      url: 'https://tiwariayush.in/',
      name: 'Ayush Tiwari',
      inLanguage: 'en-US',
      publisher: { '@id': 'https://tiwariayush.in/#person' },
    },
    {
      '@type': 'WebPage',
      '@id': 'https://tiwariayush.in/#webpage',
      url: 'https://tiwariayush.in/',
      name: 'Ayush Tiwari | Computer Vision & Full-Stack Engineer',
      isPartOf: { '@id': 'https://tiwariayush.in/#website' },
      about: { '@id': 'https://tiwariayush.in/#person' },
      inLanguage: 'en-US',
    },
    {
      '@type': 'Person',
      '@id': 'https://tiwariayush.in/#person',
      name: 'Ayush Tiwari',
      url: 'https://tiwariayush.in/',
      image: 'https://tiwariayush.in/IMG_5812.jpg',
      sameAs: [
        'https://github.com/wireshark-sync',
        'https://www.linkedin.com/in/ayushtiwari/',
      ],
      jobTitle: 'Computer Vision & Full Stack Developer',
      knowsAbout: [
        'Computer vision',
        'Full-stack development',
        'Software engineering',
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground overflow-x-hidden">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
            {/* JSON-LD for SEO */}
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />
            {children}
            {process.env.NODE_ENV === 'production' && <Analytics />}
            <a
              href="#home"
              className="fixed left-4 top-4 z-50 rounded-full overflow-hidden ring-2 ring-primary/40 shadow-md hidden sm:inline-block transform transition-transform duration-200 hover:scale-105 focus:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
              aria-label="Go to home"
            >
              <img src="/IMG_5812.jpg" alt="Ayush" className="w-12 h-12 object-cover block" />
            </a>
        </ThemeProvider>
      </body>
    </html>
  )
}
