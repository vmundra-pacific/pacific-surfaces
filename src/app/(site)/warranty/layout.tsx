import { Albert_Sans } from "next/font/google";
import "./type-trial.css";

// TRIAL: Cosentino-style type on the warranty pages only (see
// type-trial.css). Albert Sans stands in for Diagramm until we license it.
const trialFont = Albert_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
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
