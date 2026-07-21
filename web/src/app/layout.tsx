import type { Metadata } from "next";
import { vazirmatn } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "داشبورد جامع مدیریتی",
  description: "سیستم گزارش‌گیری مدیریتی چندحوزه‌ای شرکت بازرسی",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
