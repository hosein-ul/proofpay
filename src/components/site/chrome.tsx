import Link from "next/link";
import { Logo } from "@/components/brand/mark";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { Button } from "@/components/ui/button";
import { BETA_LABEL, PRIMUS_DOCS, PRODUCT_NAME } from "@/lib/config";

const NAV = [
  ["Product", "/product"],
  ["Use cases", "/use-cases"],
  ["Security", "/security"],
  ["Developers", "/developers"],
] as const;

export function SiteHeader() {
  return (
    <header className="fixed top-4 right-0 left-0 z-50 mx-auto max-w-[1160px] px-4">
      <div className="lg-dock flex h-14 items-center justify-between gap-3 rounded-full px-3 sm:px-4">
        <Link href="/" aria-label={`${PRODUCT_NAME} home`} className="pl-2"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map(([l, h]) => (
            <Link key={h} href={h} className="rounded-full px-3.5 py-1.5 text-[13.5px] font-medium text-text-2 transition hover:text-text">
              {l}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="secondary" size="sm" asChild className="hidden sm:inline-flex"><Link href="/app">Launch App</Link></Button>
          <Button variant="primary" size="sm" asChild><Link href="/request-access">Early access</Link></Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const cols: [string, [string, string][]][] = [
    ["Product", [["Overview", "/product"], ["Use cases", "/use-cases"], ["Launch App", "/app"], ["Changelog", "/changelog"]]],
    ["Developers", [["Docs", "/developers"], ["API reference", "/developers/api"], ["Status", "/status"], ["Brand assets", "/brand"]]],
    ["Company", [["About", "/about"], ["Security", "/security"], ["Request access", "/request-access"]]],
    ["Legal", [["Terms", "/legal/terms"], ["Privacy", "/legal/privacy"], ["Network notice", "/legal/testnet"]]],
  ];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1160px] gap-10 px-5 py-14 md:grid-cols-[1.3fr_repeat(4,1fr)]">
        <div className="grid content-start gap-3">
          <Logo />
          <p className="max-w-[260px] text-[13.5px] text-text-2">Pay when it’s proven. Escrow that releases funds when a Primus zkTLS proof says so.</p>
          <p className="text-[12.5px] text-text-3">{BETA_LABEL} · Base Mainnet &amp; Base Sepolia · Native Circle USDC.</p>
        </div>
        {cols.map(([t, ls]) => (
          <nav key={t} aria-label={t} className="grid content-start gap-2 text-[13.5px]">
            <p className="font-semibold">{t}</p>
            {ls.map(([l, h]) => <Link key={h} href={h} className="text-text-2 transition hover:text-text">{l}</Link>)}
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-[1160px] px-5 py-5 text-[12.5px] text-text-3">
          Proofs by <a href={PRIMUS_DOCS} className="underline underline-offset-2 hover:text-text" rel="noreferrer">Primus zkTLS</a>. {PRODUCT_NAME} is independent software built on it.
        </p>
      </div>
    </footer>
  );
}
