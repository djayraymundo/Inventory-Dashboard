import localFont from "next/font/local";

// Headings on /welcome and /login; page titles, dashboard figures and the item panel balance in the app. Everything else is Geist.
export const signFont = localFont({
  src: "./barlow-condensed-700-latin.woff2",
  variable: "--font-sign",
  weight: "700",
});
