import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { LogoMark, Wordmark } from "./Brand";
import { PriceTag } from "./PriceTag";

/** The frame shared by login and signup: a green brand panel on top (side on laptops), the form on paper. */
export function AuthShell({
  tagline,
  children,
}: {
  tagline: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      <div className="relative overflow-hidden bg-deep px-6 pb-14 pt-8 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:p-12">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <Wordmark className="text-xl" />
        </Link>
        <div className="mt-8 lg:mt-0">
          <PriceTag amount={1450000} size="lg" swing className="mb-5 rotate-0" />
          <h1 className="font-display max-w-md text-2xl font-extrabold leading-tight sm:text-3xl lg:text-5xl">{tagline}</h1>
        </div>
        <p className="mt-6 hidden text-sm text-white/50 lg:block">&copy; {new Date().getFullYear()} {APP_NAME}</p>
      </div>

      <div className="-mt-6 flex flex-1 justify-center rounded-t-3xl bg-paper px-6 pb-12 pt-8 lg:mt-0 lg:w-1/2 lg:items-center lg:rounded-none lg:py-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
