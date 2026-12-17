import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Play, Public_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PRODUCT_NAME, SITE_URL, TAGLINE } from "@/lib/config";

const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans", display: "swap" });
const play = Play({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-play", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${PRODUCT_NAME} — ${TAGLINE}`, template: `%s · ${PRODUCT_NAME}` },
  description: "Non-custodial Circle USDC escrow on Base Mainnet & Base Sepolia powered by Primus zkTLS.",
  applicationName: PRODUCT_NAME,
  openGraph: { type: "website", siteName: PRODUCT_NAME },
  twitter: { card: "summary_large_image" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4eee4" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

const themeScript = `try{var t=localStorage.getItem('pp-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;else document.documentElement.dataset.theme='dark'}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${publicSans.variable} ${play.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
