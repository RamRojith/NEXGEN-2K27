import type { Metadata } from "next";
import "./globals.css";
import { Geist, Outfit, Space_Grotesk } from "next/font/google";
import { cn } from "@/lib/utils";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { getToken } from "@/lib/auth-server";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});
const outfit = Outfit({ subsets: ["latin"], variable: "--font-body-family" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-heading-family" });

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
    <html lang="en" className={cn("font-sans", geist.variable, outfit.variable, spaceGrotesk.variable)}>
      <body>
        <ConvexClientProvider initialToken={token}>
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}
