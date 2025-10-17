import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
