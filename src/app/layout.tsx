import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CustomerMobileNavWrapper } from "./components/CustomerMobileNavWrapper";
import { LocaleProvider } from "./components/LocaleProvider";
import { ThemeProvider } from "./components/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MyShop POS",
  description: "MyShop POS & Store",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){document.documentElement.classList.add("dark");var L=localStorage.getItem("myshop-locale");var lang=L==="en"?"en":"ar";var dir=lang==="ar"?"rtl":"ltr";document.documentElement.setAttribute("lang",lang);document.documentElement.setAttribute("dir",dir);})();`,
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[rgb(var(--bg))] text-[rgb(var(--text))] overflow-x-hidden min-w-0`}
      >
        <ThemeProvider>
          <LocaleProvider>
            <CustomerMobileNavWrapper>{children}</CustomerMobileNavWrapper>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
