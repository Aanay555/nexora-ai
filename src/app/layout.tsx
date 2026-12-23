import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://nexora-ai-lemon-gamma.vercel.app"),
  title: {
    default: "Nexora AI | AI Automation, Agents & Social Media Workflows",
    template: "%s | Nexora AI",
  },
  description: "Explore practical AI agents, business workflow automation, chatbots, social media content workflows and web development with Nexora AI.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Nexora AI",
    title: "Nexora AI | AI Automation, Agents & Social Media Workflows",
    description: "Practical AI agents, business automation, chatbots and social media workflows for growing businesses.",
    url: "/",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Nexora AI automation platform" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nexora AI | AI Automation & Digital Services",
    description: "AI agents, workflow automation, chatbots and social media workflows.",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className="h-full antialiased"><body className="min-h-full flex flex-col">{children}</body></html>;
}
