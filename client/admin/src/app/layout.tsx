import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Hotel Booking Platform | Management Portal',
    template: '%s | Hotel Booking Platform',
  },
  description: 'Multi-hotel booking, management, and operations platform.',
  applicationName: 'Hotel Booking Platform',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
