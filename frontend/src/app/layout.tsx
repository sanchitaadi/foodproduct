import type { Metadata } from "next";
import "@/styles/globals.css";
import { StorefrontChrome } from "@/components/floof/StorefrontChrome";
import ToastContainer from "@/components/common/ToastContainer";

export const metadata: Metadata = {
  title: "FLOOF™ by M/s Primova Foods — Big Flavour. Zero Fuss.",
  description:
    "Floof™ is a consumer food brand by M/s Primova Foods. Discover instant pancake mixes, milkshake mixes, zero-proof mocktail & summer mixes, and snack seasonings crafted for Indian kitchens.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,600;0,9..144,800;0,9..144,900;1,9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Shrikhand&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen bg-floof-cream text-floof-brown font-sans">
        <StorefrontChrome>{children}</StorefrontChrome>
        <ToastContainer />
      </body>
    </html>
  );
}
