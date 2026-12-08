import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Grace Hotel | Management Portal',
    template: '%s | Grace Hotel',
  },
  description: 'Grace Hotel staff and hotel operations management portal.',
  applicationName: 'Grace Hotel Management Portal',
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
