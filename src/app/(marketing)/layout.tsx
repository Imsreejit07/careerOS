import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Proxima — Career Intelligence Workspace",
  description:
    "Optimize resumes, match roles, practice interviews, polish LinkedIn, and manage applications in Orbit Pipeline — all in one fast workspace.",
  openGraph: {
    title: "Proxima — Career Intelligence Workspace",
    description:
      "Optimize resumes, match roles, practice interviews, polish LinkedIn, and manage applications in Orbit Pipeline — all in one fast workspace.",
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
