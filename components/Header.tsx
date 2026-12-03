"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { LogoMark, Wordmark } from "./Brand";

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="BEYI POWA home">
      <LogoMark className="h-9 w-9" />
      <Wordmark tone={tone} className="text-[17px]" />
    </Link>
  );
}

export function Header({ sticky = false }: { sticky?: boolean }) {
  const { user, profile, loading, signOut } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className={`bg-deep ${sticky ? "sticky top-0 z-10" : ""}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <nav className="flex items-center gap-3 text-sm font-medium sm:gap-4">
          {loading ? null : user ? (
            <>
              {/* On phones these live in the bottom tab bar instead. */}
              <div className="hidden items-center gap-4 md:flex">
                <Link href="/" className="text-white/75 hover:text-white">Shop</Link>
                <Link href="/inbox" className="text-white/75 hover:text-white">Chats</Link>
                {profile?.role === "seller" && (
                  <Link href="/communities" className="text-white/75 hover:text-white">Communities</Link>
                )}
                <Link href="/dashboard" className="text-white/75 hover:text-white">Me</Link>
                {profile?.is_admin && (
                  <Link href="/admin" className="text-signal hover:text-white">Admin</Link>
                )}
                <button onClick={handleSignOut} className="text-white/60 hover:text-white">
                  Log out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="text-white/75 hover:text-white">Log in</Link>
              <Link href="/signup" className="rounded-lg bg-signal px-4 py-2 font-bold text-deep hover:bg-signal-dark">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
