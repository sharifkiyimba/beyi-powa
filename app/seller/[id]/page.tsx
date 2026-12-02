import type { Metadata } from "next";
import { SellerView } from "@/components/SellerView";
import { sellerPreview } from "@/lib/preview";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = await sellerPreview(id);
  return {
    title: p.title,
    description: p.description,
    openGraph: { title: p.title, description: p.description, type: "website", siteName: "BEYI POWA", images: p.image ? [p.image] : undefined },
    twitter: { card: p.image ? "summary_large_image" : "summary", title: p.title, description: p.description, images: p.image ? [p.image] : undefined },
  };
}

export default function SellerPage() {
  return <SellerView />;
}
