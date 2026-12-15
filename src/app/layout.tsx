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
  title: { default: "Nexora - Interesting profiles who match your vibe", template: "%s | Nexora" },
  description:
    "Chat with interesting profiles who match your vibe. Friends, flirty chats and realistic scenes in Hindi, English and more. 18+ only.",
  applicationName: "Nexora",
  openGraph: {
    title: "Nexora - Interesting profiles who match your vibe",
    description: "Chat with interesting profiles who match your vibe. Friends, flirty chats and realistic scenes. 18+ only.",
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
