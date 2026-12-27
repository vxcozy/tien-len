import type { Metadata } from "next";
import { Baloo_2, Geist } from "next/font/google";
import "./globals.css";
import "./menus.css";
import "../components/game/avatar.css";
import "../components/game/play-effects.css";
import "../components/game/standings.css";
import "../components/collection/themes.css";
import "../components/collection/collection-screen.css";
import "../components/collection/rewards.css";
import "../components/collection/daily-board.css";
import "../components/collection/challenge-progress.css";
import "../components/game/solo-series.css";
import "../components/game/rival-reactions.css";
import "../components/game/rival-effects.css";
import "../components/gift/moonlit-scene.css";
import "../components/gift/harbor-gift.css";
import "../components/gift/together.css";
import "../components/game/table-hearts.css";
import "../components/game/date-night.css";
import "../components/game/adventure.css";
import "../components/collection/keepsakes.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const display = Baloo_2({
  variable: "--font-display",
  subsets: ["latin", "vietnamese"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tien-len-ruby.vercel.app';

export const metadata: Metadata = {
  title: {
    default: 'Tien Len — Vietnamese Card Game',
    template: '%s | Tien Len',
  },
  description: 'Play Tien Len (Tiến Lên), the most popular Vietnamese card game. Solo vs AI or multiplayer with 2-8 friends. Twos are highest. Bombs beat twos. First to empty wins.',
  keywords: ['tien len', 'tiến lên', 'vietnamese card game', 'card game', 'multiplayer', 'online game'],
  authors: [{ name: 'vxcozy' }],
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Tien Len',
    title: 'Tien Len — Vietnamese Card Game',
    description: 'Play the most popular Vietnamese card game. Solo vs AI or multiplayer with 2-8 friends online.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tien Len — Vietnamese Card Game',
    description: 'Play the most popular Vietnamese card game. Solo vs AI or multiplayer with 2-8 friends online.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${geistSans.variable} ${display.variable} antialiased bg-background text-foreground`}>
        {children}
      </body>
    </html>
  );
}
