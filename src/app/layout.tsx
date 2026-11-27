import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeFinder Live — 실시간 맞춤형 아파트 탐색기",
  description:
    "부부 직장 2곳·어린이집 등하원·예산·전용면적 조건으로 실시간 적합 아파트와 BEST 5 지역 / BEST 20 단지를 탐색하고 엑셀로 내보내는 무료 웹앱",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
