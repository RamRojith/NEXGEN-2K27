import type { Metadata } from "next";
import "./globals.css";
import "./site.css";
import { Geist, Outfit, Space_Grotesk, Unbounded, Instrument_Sans, Bricolage_Grotesque } from "next/font/google";
import { cn } from "@/lib/utils";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { getToken } from "@/lib/auth-server";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});
const outfit = Outfit({ subsets: ["latin"], variable: "--font-body-family" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-heading-family" });
const unbounded = Unbounded({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display-family" });
const instrumentSans = Instrument_Sans({ subsets: ["latin"], variable: "--font-text-family" });
// Accent face, used only for taglines (see --accent in site.css).
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-accent-family" });

export const metadata: Metadata = {
  title: "NEXGEN AI 2K27 — National Level Technical Symposium",
  description: "NEXGEN AI 2K27: The Intelligent Era. A national level technical symposium by the Department of Artificial Intelligence and Data Science, Ramco Institute of Technology.",
  icons: {
    icon: "/page_logo.png",
    shortcut: "/page_logo.png",
    apple: "/page_logo.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const token = await getToken();
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", geist.variable, outfit.variable, spaceGrotesk.variable, unbounded.variable, instrumentSans.variable, bricolage.variable)}>
      <head>
        {/* Decides before first paint whether the home page opening sequence plays: every load of the home
            page, except with reduced motion or a deep link (#section, ?register=1). It starts at the top of
            the page; if the app never starts it, the page is shown after 8s. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var d=document.documentElement;if(location.pathname==='/'&&!location.hash&&!location.search&&!matchMedia('(prefers-reduced-motion: reduce)').matches){d.dataset.intro='play';history.scrollRestoration='manual';scrollTo(0,0);setTimeout(function(){if(!window.__nxIntro&&d.dataset.intro==='play')d.dataset.intro='done'},8000)}}catch(e){}`,
          }}
        />
      </head>
      <body>
        <ConvexClientProvider initialToken={token}>
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
