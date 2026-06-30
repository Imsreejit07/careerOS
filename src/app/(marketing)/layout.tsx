import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CareerOS — Free AI Career Intelligence Platform",
  description:
    "An elite, 100% free AI-driven career optimization assistant. Map skill cavities, upload PDF resumes, and consult your interactive AI Coach instantly.",
  openGraph: {
    title: "CareerOS — Free AI Career Intelligence Platform",
    description:
      "An elite, 100% free AI-driven career optimization assistant. Map skill cavities, upload PDF resumes, and consult your interactive AI Coach instantly.",
    type: "website",
  },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
