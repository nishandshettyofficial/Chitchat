import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';

const SITE_URL = 'https://chitzi.sitenet.in';
const SITE_TITLE = 'Chitzi – Anonymous Chat Rooms Without Sign Up';
const SITE_DESCRIPTION =
  'Create private chat rooms instantly with Chitzi. Share a room link or code and enjoy temporary online conversations.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: '%s | Chitzi',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'Chitzi',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'Chitzi',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: 'en_US',
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Chitzi — Anonymous Temporary Chat Rooms',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/opengraph-image'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
