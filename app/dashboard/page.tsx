"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { CONDITION_LABEL, daysUntil, formatDate, formatUGX, sellerStatus } from "@/lib/format";
import { mediaUrl } from "@/lib/listings";
import type { Listing, ListingMedia } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { AppAndAlertsCard } from "@/components/AppAndAlertsCard";
import { BecomeSellerCard } from "@/components/BecomeSellerCard";
import { BottomNav } from "@/components/BottomNav";
import { Avatar } from "@/components/Avatar";
import { Header } from "@/components/Header";
import { Icon, type IconName } from "@/components/Icon";
import { Photo } from "@/components/Photo";
import { VerifiedPill } from "@/components/VerifiedBadge";
import { VerificationCard } from "@/components/VerificationCard";
import { NoticeBox, PageLoading } from "@/components/ui";

type MyListing = Listing & {
  listing_media: ListingMedia[];
  stats?: { views: number } | { views: number }[] | null;
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, profile, loading, signOut } = useAuth();
  const [myListings, setMyListings] = useState<MyListing[]>([]);
  const [chatCounts, setChatCounts] = useState<Record<string, number>>({});
  const [listingsLoaded, setListingsLoaded] = useState(false);

  const loadListings = useCallback(async () => {
    if (!user) return;
    const supabase = getSupabase();
    let res = await supabase
      .from("listings")
      .select("*, listing_media (path, kind, position), stats:listing_stats (views)")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false });
    if (res.error) {
      // The views table may not exist yet: still show the phones.
      res = await supabase
        .from("listings")
        .select("*, listing_media (path, kind, position)")
        .eq("seller_id", user.id)
        .order("created_at", { ascending: false });
    }
    const rows = (res.data ?? []) as unknown as MyListing[];
    setMyListings(rows);

    if (rows.length) {
      const { data: convs } = await supabase
        .from("conversations")
        .select("listing_id")
        .in("listing_id", rows.map((r) => r.id));
      const counts: Record<string, number> = {};
      for (const c of (convs ?? []) as { listing_id: string }[]) counts[c.listing_id] = (counts[c.listing_id] ?? 0) + 1;
      setChatCounts(counts);
    }
    setListingsLoaded(true);
  }, [user]);

  useEffect(() => {
    if (profile?.role === "seller") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadListings();
    }
  }, [profile?.role, loadListings]);

  // The proxy already redirects signed-out visitors; this is a safety net.
  useEffect(() => {
    if (!loading && !user) router.replace("/login?next=/dashboard");
  }, [loading, user, router]);

  const setSold = async (listing: Listing, sold: boolean) => {
    const message = sold
      ? `Mark "${listing.title}" as sold? Use this when it was sold outside the app. If a buyer from a chat bought it, tap Mark as sold inside that chat so they can review you.`
      : `Put "${listing.title}" back on sale?`;
    if (!window.confirm(message)) return;
    await getSupabase().from("listings").update({ status: sold ? "sold" : "available" }).eq("id", listing.id);
    await loadListings();
  };

  const deleteListing = async (listing: Listing) => {
    if (!window.confirm(`Delete "${listing.title}"? This cannot be undone.`)) return;
    const supabase = getSupabase();
    const { data: media } = await supabase.from("listing_media").select("path").eq("listing_id", listing.id);
    const paths = ((media ?? []) as { path: string }[]).map((m) => m.path);
    if (paths.length) await supabase.storage.from("listing-media").remove(paths);
    await supabase.from("listings").delete().eq("id", listing.id);
    await loadListings();
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-paper">
        <Header />
        <PageLoading />
      </div>
    );
  }

  // Signed in, but no profile row could be read (for example an account made before the database was set up).
  if (!profile) {
    return (
      <div className="min-h-screen bg-paper">
        <Header />
        <main className="mx-auto max-w-lg px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-zinc-900">We could not load your profile</h1>
          <p className="mt-2 text-zinc-600">Check your connection and refresh. If this keeps happening, log out and sign up again with a new account.</p>
        </main>
      </div>
    );
  }

  const isSeller = profile.role === "seller";
  const status = isSeller ? sellerStatus(profile) : null;
  const daysLeft = profile.paid_until ? daysUntil(profile.paid_until) : null;

  return (
    <div className="min-h-screen bg-paper">
      <Header />

      <section className="bg-deep px-4 pb-8 pt-2 text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <Avatar name={profile.full_name || "Me"} seed={profile.id} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-2xl font-extrabold leading-tight">{profile.full_name || "Welcome"}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70">
              <span className="capitalize">{profile.role}</span>
              {profile.location && <span>&middot; {profile.location}</span>}
              {status === "active" && <VerifiedPill label="Verified seller" />}
            </p>
          </div>
        </div>
        {isSeller && listingsLoaded && (
          <dl className="mx-auto mt-5 grid max-w-6xl grid-cols-3 gap-px overflow-hidden rounded-xl bg-white/15 text-center">
            {[
              ["On sale", myListings.filter((l) => l.status !== "sold").length],
              ["Views", myListings.reduce((n, l) => n + ((Array.isArray(l.stats) ? l.stats[0] : l.stats)?.views ?? 0), 0)],
              ["Chats", Object.values(chatCounts).reduce((n, c) => n + c, 0)],
            ].map(([label, value]) => (
              <div key={label as string} className="bg-deep px-2 py-3">
                <dd className="font-display text-xl font-extrabold">{value as number}</dd>
                <dt className="text-xs text-white/65">{label as string}</dt>
              </div>
            ))}
          </dl>
        )}
      </section>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        {status === "suspended" && (
          <div className="mb-6">
            <NoticeBox tone="amber">
              Your seller account is suspended, so your phones are hidden. Contact BEYI POWA support if you think this is a mistake.
            </NoticeBox>
          </div>
        )}

        {status === "active" && daysLeft !== null && daysLeft <= 7 && (
          <div className="mb-6">
            <NoticeBox tone="amber">
              Your blue tick ends on {formatDate(profile.paid_until!)} ({Math.max(daysLeft, 0)} days left). Renew on WhatsApp to keep your phones visible.
            </NoticeBox>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {!isSeller && (
            <div className="lg:col-span-2">
              <BecomeSellerCard />
            </div>
          )}

          <div className="lg:col-span-2">
            <AppAndAlertsCard />
          </div>

          {(status === "unverified" || status === "expired") && (
            <div className="lg:col-span-2">
              <VerificationCard profile={profile} renewal={status === "expired"} />
            </div>
          )}

          <div className="lg:col-span-2">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([
                isSeller
                  ? status === "active"
                    ? { href: "/dashboard/add-listing", label: "Sell a phone", icon: "plus", main: true }
                    : null
                  : { href: "/", label: "Browse phones", icon: "shop", main: true },
                { href: "/inbox", label: "Chats", icon: "chat" },
                status === "active" ? { href: "/communities", label: "Communities", icon: "users" } : null,
                isSeller ? { href: `/seller/${profile.id}`, label: "My shop page", icon: "user" } : null,
                profile.is_admin ? { href: "/admin", label: "Admin", icon: "shield" } : null,
              ].filter(Boolean) as { href: string; label: string; icon: IconName; main?: boolean }[]).map((t) => (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    className={`flex h-full flex-col gap-3 rounded-2xl p-4 shadow-sm transition active:scale-[.985] ${
                      t.main ? "bg-signal text-deep" : "bg-white text-zinc-900 ring-1 ring-zinc-200"
                    }`}
                  >
                    <span className={`flex h-10 w-10 items-center justify-center rounded-full ${t.main ? "bg-deep text-signal" : "bg-blue-50 text-blue-700"}`}>
                      <Icon name={t.icon} className="h-5 w-5" />
                    </span>
                    <span className="font-display text-[15px] font-bold">{t.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {isSeller && status !== "active" && (
              <p className="mt-3 text-sm text-zinc-500">Posting phones unlocks once you have the blue tick. Follow the steps below to get verified.</p>
            )}
          </div>

          {status === "active" && (
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-zinc-900">Your blue tick</h2>
              <p className="mt-2 text-sm text-zinc-600">
                {profile.paid_until
                  ? `Active until ${formatDate(profile.paid_until)}.`
                  : "Active. You are a founding seller with no expiry date."}
              </p>
              <p className="mt-2 text-xs text-zinc-500">
                Verified sellers see wholesale prices and can create and join communities.
              </p>
            </div>
          )}
        </div>

        {isSeller && (
          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-zinc-900">My phones</h2>
              {status === "active" && (
                <Link href="/dashboard/add-listing" className="text-sm font-semibold text-blue-600 hover:underline">
                  Sell a phone
                </Link>
              )}
            </div>
            {!listingsLoaded ? (
              <PageLoading text="Loading your phones..." />
            ) : myListings.length === 0 ? (
              <p className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500">You have not listed any phones yet.</p>
            ) : (
              <ul className="space-y-3">
                {myListings.map((l) => {
                  const photo = [...l.listing_media].sort((a, b) => a.position - b.position).find((m) => m.kind === "image");
                  const stats = Array.isArray(l.stats) ? l.stats[0] : l.stats;
                  const sold = l.status === "sold";
                  return (
                    <li key={l.id} className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm">
                      <div className="flex gap-3">
                        <Link href={`/listing/${l.id}`} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                          <Photo src={photo ? mediaUrl(photo.path) : null} alt={l.title} className="h-full w-full object-cover" />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/listing/${l.id}`} className="truncate font-semibold text-zinc-900 hover:text-blue-600">
                              {l.title}
                            </Link>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${sold ? "bg-zinc-200 text-zinc-700" : "bg-emerald-50 text-emerald-700"}`}>
                              {sold ? "Sold" : "Available"}
                            </span>
                          </div>
                          <p className="text-sm text-zinc-600">
                            {formatUGX(l.retail_price)} • {CONDITION_LABEL[l.condition]}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {stats?.views ?? 0} {(stats?.views ?? 0) === 1 ? "view" : "views"} • {chatCounts[l.id] ?? 0}{" "}
                            {(chatCounts[l.id] ?? 0) === 1 ? "chat" : "chats"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
                        <Link href={`/dashboard/edit/${l.id}`} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-paper">
                          Edit
                        </Link>
                        <button onClick={() => setSold(l, !sold)} className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-paper">
                          {sold ? "Put back on sale" : "Mark as sold"}
                        </button>
                        <button onClick={() => deleteListing(l)} className="ml-auto rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                          Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}

        <button
          onClick={handleSignOut}
          className="mt-10 flex w-full items-center justify-center rounded-xl bg-white py-3.5 text-[15px] font-semibold text-red-600 ring-1 ring-zinc-200 hover:bg-red-50"
        >
          Log out
        </button>
      </main>
      <BottomNav active="me" />
    </div>
  );
}
