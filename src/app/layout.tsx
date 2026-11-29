import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Hotel Annpurna | Digital QR Menu & POS',
  description: 'Fast QR Menu, Live KOT Dashboard, and Dynamic UPI Billing Management System',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-orange-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
