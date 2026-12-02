"use client";

import { useEffect, useState } from "react";
import { disablePush, currentPushState, enablePush, isInstalledApp, isIos, type PushState } from "@/lib/push";
import { useAuth } from "./AuthProvider";
import { Icon } from "./Icon";
import { useInstallPrompt } from "./PwaRegister";
import { ErrorBox } from "./ui";

/** On the Me page: put BEYI POWA on the home screen, and turn chat notifications on or off. */
export function AppAndAlertsCard() {
  const { user } = useAuth();
  const { canInstall, install } = useInstallPrompt();
  const [push, setPush] = useState<PushState | "loading">("loading");
  const [installed, setInstalled] = useState(true);
  const [ios, setIos] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInstalled(isInstalledApp());
    setIos(isIos());
    void currentPushState().then(setPush);
  }, []);

  if (!user) return null;

  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      if (push === "on") {
        await disablePush();
        setPush("off");
      } else {
        setPush(await enablePush(user.id));
      }
    } catch {
      setError("Could not change notifications. Make sure you are online and try again.");
    }
    setBusy(false);
  };

  const showInstall = !installed && (canInstall || ios);
  const showPush = push === "on" || push === "off" || push === "denied" || push === "needs-install";
  if (!showInstall && !showPush) return null;

  return (
    <section aria-label="App and notifications" className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      {showInstall && (
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Icon name="device" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-zinc-900">Put BEYI POWA on your home screen</p>
            {canInstall ? (
              <>
                <p className="text-sm text-zinc-500">Opens like a normal app, faster, with no browser bar.</p>
                <button onClick={install} className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                  Install app
                </button>
              </>
            ) : (
              <p className="text-sm text-zinc-500">In Safari, tap the Share button, then Add to Home Screen.</p>
            )}
          </div>
        </div>
      )}

      {showPush && (
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <Icon name="bell" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-zinc-900">Message notifications</p>
            {push === "needs-install" ? (
              <p className="text-sm text-zinc-500">On iPhone, add BEYI POWA to your home screen first. Then you can turn this on.</p>
            ) : push === "denied" ? (
              <p className="text-sm text-zinc-500">Notifications are blocked for this site. Allow them in your phone or browser settings.</p>
            ) : (
              <>
                <p className="text-sm text-zinc-500">
                  {push === "on" ? "You will be told when someone messages you." : "Get told when a buyer or seller messages you, even when the app is closed."}
                </p>
                <button
                  onClick={toggle}
                  disabled={busy}
                  className={`mt-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-60 ${
                    push === "on" ? "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50" : "bg-blue-600 text-white hover:bg-blue-700"
                  }`}
                >
                  {busy ? "Please wait..." : push === "on" ? "Turn off" : "Turn on notifications"}
                </button>
              </>
            )}
            <ErrorBox message={error} />
          </div>
        </div>
      )}
    </section>
  );
}
