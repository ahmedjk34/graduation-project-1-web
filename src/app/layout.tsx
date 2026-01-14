import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { LayoutWrapper } from "@/components/layout/LayoutWrapper";

export const metadata: Metadata = {
  title: "CircuitAI: Hardware Learning Platform ",
  description:
    "An interactive platform to learn and experiment with hardware design and embedded systems using AI-powered tools.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthProvider>
      <html lang="en">
        <body>
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
          />
          <LayoutWrapper>{children}</LayoutWrapper>
        </body>
      </html>
    </AuthProvider>
  );
}
