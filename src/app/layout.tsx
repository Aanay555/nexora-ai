import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://nexora-ai-lemon-gamma.vercel.app"),
  title: "Nexora AI | Facebook & Instagram Post Scheduling for Online Shops",
  description: "Turn product photos into captions and reels, schedule Facebook and Instagram posts, and review customer enquiries. Try the English or Urdu guided tour.",
  alternates: {canonical:"/"},
  twitter: {card:"summary_large_image"},
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className="h-full antialiased"><body className="min-h-full flex flex-col">{children}</body></html>;
}
