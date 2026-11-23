import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { ThemeToaster } from "@/components/theme";
import { DARK_MODE_QUERY, THEME_STORAGE_KEY } from "@/lib/theme";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "CoSpread POS",
  description: "Offline-first point of sale for CoSpread businesses.",
  applicationName: "CoSpread POS",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

// Set the palette before the browser renders the app, including offline reloads.
const initializeTheme = `(() => {
  const root = document.documentElement;
  let preference = "system";
  try {
    const saved = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    if (saved === "light" || saved === "dark") preference = saved;
  } catch {}
  root.dataset.themePreference = preference;
  root.dataset.theme = preference === "system"
    ? (matchMedia(${JSON.stringify(DARK_MODE_QUERY)}).matches ? "dark" : "light")
    : preference;
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <ThemeToaster />
        <ServiceWorker />
      </body>
    </html>
  );
}
