import Link from "next/link";
import type { ListingWithRelations } from "@/lib/types";
import { CONDITION_LABEL, formatUGX, isActiveSeller, sellerName } from "@/lib/format";
import { firstPhotoUrl, hasImei, wholesalePriceOf } from "@/lib/listings";
import { Icon } from "./Icon";
import { Photo } from "./Photo";
import { PriceTag } from "./PriceTag";
import { VerifiedTick } from "./VerifiedBadge";

const CONDITION_STYLE = {
  new: "bg-emerald-50 text-emerald-800",
  clean_piece: "bg-sky-50 text-sky-800",
  has_issues: "bg-amber-50 text-amber-900",
} as const;

/** A compact phone card made for a two-column grid on a phone: photo, price tag, name, condition, seller. */
export function ListingCard({ listing }: { listing: ListingWithRelations }) {
  const wholesale = wholesalePriceOf(listing);
  const verified = isActiveSeller(listing.seller);

  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(10,46,37,.08),0_0_0_1px_rgba(10,46,37,.06)] transition active:scale-[.985]"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-[#eceee9]">
        <Photo src={firstPhotoUrl(listing)} alt={listing.title} className="h-full w-full object-contain p-2" />
        <PriceTag amount={listing.retail_price} className="absolute bottom-2.5 left-0" />
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-zinc-900">{listing.title}</h3>
        {wholesale !== null && (
          <p className="mt-0.5 text-xs font-semibold text-blue-600">Wholesale {formatUGX(wholesale)}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${CONDITION_STYLE[listing.condition]}`}>
            {CONDITION_LABEL[listing.condition]}
          </span>
          {hasImei(listing) && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600">
              <Icon name="shield" className="h-3 w-3" />
              IMEI
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center gap-1 pt-2.5 text-xs text-zinc-500">
          <span className="truncate">{sellerName(listing.seller)}</span>
          {verified && <VerifiedTick />}
          {listing.location && <span className="ml-auto shrink-0 truncate text-zinc-400">{listing.location}</span>}
        </div>
      </div>
    </Link>
  );
}
