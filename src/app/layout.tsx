import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { SITE_URL } from "@/lib/config";
import "./globals.css";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-var",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Nexora - AI companions that remember you", template: "%s | Nexora" },
  description:
    "Chat with AI characters who remember you. Friends, flirty chats and story scenes in Hindi, English and more. 18+ only.",
  applicationName: "Nexora",
  openGraph: {
    title: "Nexora - AI companions that remember you",
    description: "Chat with AI characters who remember you. Friends, flirty chats and story scenes. 18+ only.",
    type: "website",
    siteName: "Nexora",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#07090f",
  colorScheme: "dark",
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
