import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Private Room',
  description: 'Temporary encrypted chat room on Chitzi.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function RoomLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
