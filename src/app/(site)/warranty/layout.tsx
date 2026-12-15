import localFont from "next/font/local";
import "./type-trial.css";

// TRIAL: Cosentino-style type on the warranty pages only (see
// type-trial.css). Albert Sans stands in for Diagramm until we license it.
// Self-hosted (SIL Open Font License, variable 100-900, latin): the Google
// fetch at build time failed on Vercel on 2026-12-15 and broke the deploy.
const trialFont = localFont({
  src: [
    {
      path: "./fonts/AlbertSans-Latin.woff2",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "./fonts/AlbertSans-Latin-Italic.woff2",
      weight: "100 900",
      style: "italic",
    },
  ],
  variable: "--font-trial",
  display: "swap",
});

/** /warranty and /warranty/registration share the type trial and the light skin. */
export default function WarrantyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-light-page
      data-header-light
      data-font-trial
      className={trialFont.variable}
    >
      {children}
    </div>
  );
}
