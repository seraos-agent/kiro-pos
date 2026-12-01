import type { Metadata } from "next";
import { Creepster, Inter, Mystery_Quest, Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  // latin-ext carries the dotless "ı" used by the brand wordmark (sparkle replaces the dot).
  subsets: ["latin", "latin-ext"],
  weight: ["800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

const creepster = Creepster({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-creepster",
  display: "swap",
});

// Playful spooky handwriting for parchment text in Dark mode (chat bubbles, examples popup, input).
const mysteryQuest = Mystery_Quest({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-mystery-quest",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KIRO POS",
  description: "Professional Point of Sale System",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${inter.variable} ${nunito.variable} ${creepster.variable} ${mysteryQuest.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
