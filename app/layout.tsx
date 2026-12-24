import type { Metadata } from "next";
import "./globals.css";
import "./site.css";
import localFont from "next/font/local";
import { cn } from "@/lib/utils";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";

const geist = localFont({ src: "../public/fonts/geist-latin.woff2", weight: "100 900", variable: "--font-geist-family", display: "swap" });
const outfit = localFont({ src: "../public/fonts/outfit-latin.woff2", weight: "100 900", variable: "--font-body-family", display: "swap" });
const spaceGrotesk = localFont({ src: "../public/fonts/space-grotesk-latin.woff2", weight: "300 700", variable: "--font-heading-family", display: "swap" });
const unbounded = localFont({ src: "../public/fonts/unbounded-latin.woff2", weight: "500 800", variable: "--font-display-family", display: "swap" });
const instrumentSans = localFont({ src: "../public/fonts/instrument-sans-latin.woff2", weight: "400 700", variable: "--font-text-family", display: "swap" });
// Accent face, used only for taglines (see --accent in site.css).
const bricolage = localFont({ src: "../public/fonts/bricolage-grotesque-latin.woff2", weight: "600 700", variable: "--font-accent-family", display: "swap" });

export const metadata: Metadata = {
  title: "NEXGEN AI 2K27 — National Level Technical Symposium",
  description: "NEXGEN AI 2K27: The Intelligent Era. A national level symposium by the Department of Artificial Intelligence and Data Science, Ramco Institute of Technology.",
  icons: {
    icon: "/page_logo.png",
    shortcut: "/page_logo.png",
    apple: "/page_logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn(geist.variable, outfit.variable, spaceGrotesk.variable, unbounded.variable, instrumentSans.variable, bricolage.variable)}>
      <head>
        {/* Play the intro on the first home visit and hard refreshes, but not when browser history returns. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var d=document.documentElement,n=performance.getEntriesByType('navigation')[0],seen=false;try{seen=sessionStorage.getItem('nx-paper-intro-seen')==='1'}catch(e){}var firstLoad=!n||n.type==='navigate';if(location.pathname==='/'&&!location.hash&&!location.search&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&((n&&n.type==='reload')||(!seen&&firstLoad))){d.dataset.intro='play';window.__nxPaperIntroSeen=true;try{sessionStorage.setItem('nx-paper-intro-seen','1')}catch(e){}history.scrollRestoration='manual';scrollTo(0,0);setTimeout(function(){if(!window.__nxIntro&&d.dataset.intro==='play')d.dataset.intro='done'},8000)}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ConvexClientProvider>
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
