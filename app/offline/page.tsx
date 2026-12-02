import Link from "next/link";

export const metadata = { title: "Offline - BEYI POWA" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 text-center">
      <h1 className="text-2xl font-bold text-zinc-900">You are offline</h1>
      <p className="mt-2 max-w-sm text-zinc-500">
        BEYI POWA needs the internet to show new phones and chats. Messages you write will be sent when you are back online.
      </p>
      <Link href="/" className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white">
        Try again
      </Link>
    </main>
  );
}
