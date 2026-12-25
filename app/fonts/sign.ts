import localFont from "next/font/local";

// Headings on /welcome and /login only. The signed-in app stays on Geist.
export const signFont = localFont({
  src: "./barlow-condensed-700-latin.woff2",
  variable: "--font-sign",
  weight: "700",
});
