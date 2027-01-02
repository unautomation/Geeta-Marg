import type { ReactNode } from "react";
import "@fontsource/marcellus/400.css";
import "@fontsource/tiro-devanagari-hindi/400.css";
import "./theme.css";
import PwaRegister from "@/components/PwaRegister";

export const metadata = {
  title: "Geeta Marg",
  description: "Life questions answered with the Bhagavad Gita, with chapter and verse.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/apple-icon.png" },
};

export const viewport = { themeColor: "#0A3B40", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ overscrollBehavior: "none" }}>
      <body style={{ margin: 0, background: "#FFF8EC", overscrollBehavior: "none" }}>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
