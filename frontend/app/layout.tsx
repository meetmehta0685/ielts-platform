import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { LinkGuard } from "@/components/link-guard";
import { Toasts } from "@/components/ui/toasts";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], variable: "--font-hanken" });

export const metadata: Metadata = {
  title: { default: `${BRAND}: timed IELTS practice, properly marked`, template: `%s · ${BRAND}` },
  description: "Sit timed IELTS papers in Listening, Reading, Writing and Speaking. Get a band and see what cost you marks, straight away.",
};

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" data-scroll-behavior="smooth" className={hanken.variable}>
      <body>
        {children}
        <Toasts />
        <LinkGuard />
      </body>
    </html>
  );
}
