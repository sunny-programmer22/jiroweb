import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jiroweb — Digital work with a point of view",
  description: "An independent digital studio in Dhaka making websites with intention.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
