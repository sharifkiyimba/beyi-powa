"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "./AuthProvider";
import { LogoMark, Wordmark } from "./Brand";
import { Icon } from "./Icon";
import { PriceTag } from "./PriceTag";

const KEY = "bp_welcomed_v1";

function useWelcomed(): [boolean, () => void] {
  const subscribe = (cb: () => void) => {
    window.addEventListener("bp-welcomed", cb);
    return () => window.removeEventListener("bp-welcomed", cb);
  };
  const welcomed = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(KEY) === "1";
      } catch {
        return true; // Storage blocked: never trap the visitor in the welcome screen.
      }
    },
    () => true
  );
  const done = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event("bp-welcomed"));
  };
  return [welcomed, done];
}

const SLIDES = [
  {
    title: "Kampala's phones, priced straight.",
    text: "Real phones from verified sellers. The price on the tag is the price you pay.",
  },
  {
    title: "Talk to sellers inside the app.",
    text: "No numbers to hand out. Every chat stays in BEYI POWA, so you always have a record.",
  },
  {
    title: "Check before you pay.",
    text: "Sellers can put the IMEI on record. Meet in a public place, check the phone, then pay.",
  },
];

function Art({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="flex h-44 items-center justify-center">
        <div className="origin-left scale-125">
          <PriceTag amount={1450000} size="lg" swing />
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="flex h-44 flex-col justify-center gap-2.5 px-2" aria-hidden="true">
        <div className="max-w-[78%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-2.5 text-sm text-white/90">Is the iPhone 13 still available?</div>
        <div className="ml-auto max-w-[78%] rounded-2xl rounded-br-md bg-signal px-4 py-2.5 text-sm font-semibold text-deep">Yes. Come to Kikuubo today.</div>
        <div className="max-w-[60%] rounded-2xl rounded-bl-md bg-white/10 px-4 py-2.5 text-sm text-white/90">On my way.</div>
      </div>
    );
  }
  return (
    <div className="flex h-44 items-center justify-center" aria-hidden="true">
      <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-white/10">
        <Icon name="shield" className="h-20 w-20 text-signal" />
        <span className="absolute -bottom-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-deep">*#06#</span>
      </div>
    </div>
  );
}

/**
 * The first screen. For a few moments it is a green splash while the app checks who is signed in.
 * A first-time visitor then gets three short cards before the shop; everyone else goes straight in.
 */
export function WelcomeGate() {
  const { user, loading } = useAuth();
  const [welcomed, markWelcomed] = useWelcomed();
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  const showWelcome = !loading && !user && !welcomed;
  const covering = loading || showWelcome;

  useEffect(() => {
    if (covering) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLeaving(false);
      setGone(false);
      return;
    }
    setLeaving(true);
    const t = setTimeout(() => setGone(true), 350);
    return () => clearTimeout(t);
  }, [covering]);

  if (gone && !covering) return null;

  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const goTo = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  return (
    <div
      role={showWelcome ? "dialog" : undefined}
      aria-label={showWelcome ? "Welcome to BEYI POWA" : undefined}
      aria-hidden={showWelcome ? undefined : true}
      className={`fixed inset-0 z-[80] flex flex-col bg-deep text-white transition-opacity duration-300 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      {showWelcome ? (
        <>
          <div className="flex items-center justify-between px-5 pt-5">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-9 w-9" />
              <Wordmark className="text-[17px]" />
            </div>
            <button onClick={markWelcomed} className="rounded-lg px-3 py-2 text-sm font-semibold text-white/70 hover:text-white">
              Skip
            </button>
          </div>

          <div
            ref={track}
            onScroll={onScroll}
            className="mt-6 flex flex-1 snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {SLIDES.map((s, i) => (
              <section key={s.title} className="flex w-full shrink-0 snap-center flex-col justify-center px-7" aria-label={`${i + 1} of ${SLIDES.length}`}>
                <Art index={i} />
                <h1 className="font-display mt-6 text-[32px] font-extrabold leading-[1.1]">{s.title}</h1>
                <p className="mt-3 max-w-sm text-base leading-relaxed text-white/75">{s.text}</p>
              </section>
            ))}
          </div>

          <div className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
            <div className="mb-5 flex justify-center gap-2" role="tablist" aria-label="Welcome steps">
              {SLIDES.map((s, i) => (
                <button
                  key={s.title}
                  role="tab"
                  aria-selected={index === i}
                  aria-label={`Step ${i + 1}`}
                  onClick={() => goTo(i)}
                  className={`h-2 rounded-full transition-all ${index === i ? "w-6 bg-signal" : "w-2 bg-white/30"}`}
                />
              ))}
            </div>
            <button onClick={markWelcomed} className="w-full rounded-xl bg-signal py-3.5 text-base font-bold text-deep hover:bg-signal-dark">
              Browse phones
            </button>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href="/signup" onClick={markWelcomed} className="rounded-xl py-3 text-center text-[15px] font-semibold ring-1 ring-inset ring-white/30 hover:bg-white/10">
                Create account
              </Link>
              <Link href="/login" onClick={markWelcomed} className="rounded-xl py-3 text-center text-[15px] font-semibold ring-1 ring-inset ring-white/30 hover:bg-white/10">
                Log in
              </Link>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <LogoMark className="h-16 w-16 animate-pulse" />
        </div>
      )}
    </div>
  );
}
