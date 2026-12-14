import { profile } from "../lib/profile";
import "./exhibits.css";
import "./update.css";

const description =
  "Walk around a tiny planet to explore " +
  profile.name +
  "’s software: AI, cybersecurity and full-stack projects, experience at DRDO and Incture, and hackathon wins.";
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata = {
  ...(site ? { metadataBase: new URL("https://" + site) } : {}),
  title: profile.name + "’s World — Software Engineering Portfolio",
  description,
  openGraph: {
    title: profile.name + "’s World",
    description,
    type: "website",
  },
  twitter: { card: "summary_large_image", title: profile.name + "’s World", description },
};
export default function Layout({ children }) {
  return (
    // Browser extensions such as Grammarly add attributes to <body> before React
    // loads; suppressing the warning keeps the Next.js error badge from appearing.
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
