import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";

const inter = localFont({
  src: [
    {
      path: "../../../../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../../../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2",
      weight: "500",
    },
    {
      path: "../../../../node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2",
      weight: "600",
    },
    {
      path: "../../../../node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--font-inter",
  display: "swap",
});
const thai = localFont({
  src: [
    {
      path: "../../../../node_modules/@fontsource/noto-sans-thai/files/noto-sans-thai-thai-400-normal.woff2",
      weight: "400",
    },
    {
      path: "../../../../node_modules/@fontsource/noto-sans-thai/files/noto-sans-thai-thai-500-normal.woff2",
      weight: "500",
    },
    {
      path: "../../../../node_modules/@fontsource/noto-sans-thai/files/noto-sans-thai-thai-600-normal.woff2",
      weight: "600",
    },
    {
      path: "../../../../node_modules/@fontsource/noto-sans-thai/files/noto-sans-thai-thai-700-normal.woff2",
      weight: "700",
    },
  ],
  variable: "--font-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NaiLa Backoffice",
  description: "NaiLa workplace management",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={`${inter.variable} ${thai.variable}`}>
      <body style={{ fontFamily: "var(--font-inter), var(--font-thai), sans-serif" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
