import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HomeFinder Live — 실시간 맞춤형 아파트 탐색기",
  description:
    "부부 직장 2곳·어린이집 등하원·예산·전용면적 조건으로 실시간 적합 아파트와 BEST 5 지역 / BEST 20 단지를 탐색하고 엑셀로 내보내는 무료 웹앱",
};

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem("homefinder_theme_v1");
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "dark" || (!saved && prefersDark)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
