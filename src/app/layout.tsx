import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BreakTheIce — Find your next hello",
  description:
    "Find your next gathering, meet a few friendly faces, and arrive feeling like you belong. A warmer way to network.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
