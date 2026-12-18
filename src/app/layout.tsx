import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  title: 'ChitChat — Temporary Private Rooms',
  description:
    'Create a temporary room with a unique code, share the link, and chat without signing up.',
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
