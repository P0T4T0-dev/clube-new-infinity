import type { Metadata } from 'next';
import './globals.css';

const badgeUrl = 'https://cdn.brawlify.com/club-badges/regular/8000025.png';

export const metadata: Metadata = {
  title: 'Clube New Infinity ⚡ | Brawl Stars',
  description: 'Portal oficial da família New Infinity — Clubes, Eventos, Score e Estatísticas ao vivo.',
  icons: {
    icon: badgeUrl,
    apple: badgeUrl,
  },
  openGraph: {
    title: 'Clube New Infinity ⚡ | Brawl Stars',
    description: 'Portal oficial da família New Infinity — Clubes, Eventos, Score e Estatísticas ao vivo.',
    images: [badgeUrl],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
