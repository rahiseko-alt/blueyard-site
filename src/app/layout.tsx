import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["300", "500"],
  variable: "--font-geist-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BlueYard Capital - blueyard.com",
  description:
    "BlueYard backs founders building the fabric of our future: from breakthroughs in computation & software, engineering, biology to crypto networks - and whatever is next.",
};

export const viewport: Viewport = {
  themeColor: "#fff6f4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${geistMono.variable} lenis`}
    >
      <body className="antialiased bg-[#fff6f4] text-[#090b11]/80">
        {children}
      </body>
    </html>
  );
}
