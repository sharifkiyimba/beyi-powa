import type { Metadata } from "next";
import { ListingView } from "@/components/ListingView";
import { listingPreview } from "@/lib/preview";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await listingPreview(id);
  return {
    title: p.title,
    description: p.description,
    openGraph: { title: p.title, description: p.description, type: "website", siteName: "BEYI POWA", images: p.image ? [p.image] : undefined },
    twitter: { card: p.image ? "summary_large_image" : "summary", title: p.title, description: p.description, images: p.image ? [p.image] : undefined },
  };
}

export default function ListingPage() {
  return <ListingView />;
}
