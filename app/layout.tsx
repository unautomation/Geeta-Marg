import type { ReactNode } from "react";
import PwaRegister from "@/components/PwaRegister";

export const metadata = {
  title: "Geeta Marg",
  description: "Life questions answered with the Bhagavad Gita, with chapter and verse.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/apple-icon.png" },
};

export const viewport = { themeColor: "#8A4B2A", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ overscrollBehavior: "none" }}>
      <body style={{ margin: 0, background: "#FFF4E3", overscrollBehavior: "none" }}>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
