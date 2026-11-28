import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'CS2 Player Integrity Hub | Multi-Source Player Analytics',
  description: 'All-in-one Counter-Strike 2 player analytics, multi-provider identity resolution, canonical statistics normalization, rank prediction, alternate-account pattern score, and integrity anomaly analysis.',
  openGraph: {
    title: 'CS2 Player Integrity Hub | Multi-Source Player Analytics',
    description: 'All-in-one Counter-Strike 2 player analytics, multi-provider identity resolution, canonical statistics normalization, rank prediction, alternate-account pattern score, and integrity anomaly analysis.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CS2 Player Integrity Hub | Multi-Source Player Analytics',
    description: 'All-in-one Counter-Strike 2 player analytics, multi-provider identity resolution, canonical statistics normalization, rank prediction, alternate-account pattern score, and integrity anomaly analysis.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
