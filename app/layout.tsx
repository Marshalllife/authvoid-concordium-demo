import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AuthvoidProvider from "@/components/AuthvoidProvider";
import Nav from "@/components/Nav";
import TechLayerOverlay from "@/components/TechLayerOverlay";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Authvoid — Loginless Identity on Concordium",
  description:
    "Privacy-first authentication SDK. No signup, no passwords. Identity anchored on Concordium.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-[family-name:var(--font-geist-sans)] antialiased bg-void-bg text-auth-light min-h-screen`}
      >
        <AuthvoidProvider>
          <Nav />
          <main>{children}</main>
          <TechLayerOverlay />
        </AuthvoidProvider>
      </body>
    </html>
  );
}
