import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Tandava Leela | Indian Classical Dance Academy",
  description:
    "Discover the beauty, grace, and tradition of Indian classical dance at Tandava Leela.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}