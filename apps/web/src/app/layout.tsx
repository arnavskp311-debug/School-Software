import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'QR-RMS | Real-Time Restaurant Management System',
  description: 'Table-side QR ordering, real-time Kitchen Display System (KDS), and waiter alerts.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen bg-brand-cream text-brand-dark selection:bg-brand-yellow selection:text-brand-dark">
        {children}
      </body>
    </html>
  );
}
