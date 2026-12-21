import type { Metadata } from "next";
import type { ReactNode } from "react";
import { OG_IMAGE, pagePath } from "@/lib/constants/site";

export function infoMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: pagePath(path) },
    openGraph: {
      title: `${title} | CarMetric`,
      description,
      url: pagePath(path),
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  };
}

export function InfoPage({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-6">
      <h1 className="font-display max-w-[22ch] text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.02] font-semibold tracking-tight text-ink">
        {title}
      </h1>
      {lead && <div className="mt-4 max-w-[62ch] text-[1.15rem] text-muted">{lead}</div>}
      <div className="prose-cm mt-8">{children}</div>
    </div>
  );
}
