import type { Metadata } from "next";
import "./globals.css";
import "./site.css";
import localFont from "next/font/local";
import { cn } from "@/lib/utils";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";

const bricolage = localFont({ src: "../public/fonts/bricolage-grotesque-latin.woff2", weight: "200 800", variable: "--font-display-family", display: "swap" });
const spaceGrotesk = localFont({ src: "../public/fonts/space-grotesk-latin.woff2", weight: "300 700", variable: "--font-heading-family", display: "swap" });
const dmSans = localFont({ src: "../public/fonts/dm-sans-latin.woff2", weight: "100 1000", variable: "--font-text-family", display: "swap" });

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
    <html lang="en" suppressHydrationWarning className={cn(bricolage.variable, spaceGrotesk.variable, dmSans.variable)}>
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
