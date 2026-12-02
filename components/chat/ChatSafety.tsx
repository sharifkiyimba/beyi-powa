"use client";

import { useState } from "react";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase/client";
import { BottomSheet } from "../BottomSheet";
import { Icon } from "../Icon";
import { ErrorBox, NoticeBox, inputClass, primaryButton } from "../ui";

/** A short reminder shown at the top of every chat, like WhatsApp's notice. */
export function MeetingTips() {
  return (
    <div className="mx-auto mb-3 mt-1 max-w-sm rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900 shadow-sm">
      <p className="flex items-center gap-1.5 font-semibold">
        <Icon name="shield" className="h-4 w-4" />
        Stay safe
      </p>
      <p className="mt-1">
        Meet in a public place in daytime, such as a shop. Check the phone and its IMEI (dial *#06#) before you pay. Never pay in advance.
      </p>
    </div>
  );
}

const CHAT_REASONS = [
  "Scam or asking for advance payment",
  "Abusive or threatening messages",
  "Spam or unwanted messages",
  "Suspected stolen phone",
  "Something else",
];

/** The three-dot menu of a chat: view shop, report chat, block or unblock. */
export function ChatMenuSheet({
  open,
  onClose,
  otherName,
  otherId,
  otherIsSeller,
  blocked,
  onReport,
  onBlockChange,
}: {
  open: boolean;
  onClose: () => void;
  otherName: string;
  otherId: string;
  otherIsSeller: boolean;
  blocked: boolean;
  onReport: () => void;
  onBlockChange: (blocked: boolean) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const row = "flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left text-base font-medium hover:bg-zinc-50";

  const toggle = async () => {
    if (!blocked && !window.confirm(`Block ${otherName}? They will not be able to message you.`)) return;
    setBusy(true);
    await onBlockChange(!blocked);
    setBusy(false);
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={otherName}>
      <div className="space-y-1 pb-2">
        {otherIsSeller && (
          <Link href={`/seller/${otherId}`} className={`${row} text-zinc-900`}>
            <Icon name="shop" className="h-5 w-5 text-zinc-500" />
            View shop
          </Link>
        )}
        <button onClick={onReport} className={`${row} text-zinc-900`}>
          <Icon name="flag" className="h-5 w-5 text-zinc-500" />
          Report this chat
        </button>
        <button onClick={toggle} disabled={busy} className={`${row} ${blocked ? "text-zinc-900" : "text-red-600"} disabled:opacity-60`}>
          <Icon name="block" className="h-5 w-5" />
          {blocked ? `Unblock ${otherName}` : `Block ${otherName}`}
        </button>
      </div>
    </BottomSheet>
  );
}

/** Sends a report about one chat to the BEYI POWA team. */
export function ReportChatSheet({
  open,
  onClose,
  conversationId,
  reporterId,
  reportedId,
  reportedName,
}: {
  open: boolean;
  onClose: () => void;
  conversationId: string;
  reporterId: string;
  reportedId: string;
  reportedName: string;
}) {
  const [reason, setReason] = useState(CHAT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: insertError } = await getSupabase().from("reports").insert({
      reporter_id: reporterId,
      seller_id: reportedId,
      conversation_id: conversationId,
      reason,
      details: details.trim() || null,
    });
    setBusy(false);
    if (insertError) {
      setError("Could not send your report. Check your connection and try again.");
      return;
    }
    setDone(true);
  };

  const close = () => {
    onClose();
    setTimeout(() => {
      setDone(false);
      setDetails("");
      setError("");
    }, 200);
  };

  return (
    <BottomSheet open={open} onClose={close} title="Report this chat">
      {done ? (
        <div className="space-y-4 pb-2">
          <NoticeBox tone="green">Thank you. The BEYI POWA team can now read this chat and will look into it.</NoticeBox>
          <button onClick={close} className={`w-full py-3 ${primaryButton}`}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4 pb-2">
          <p className="text-sm text-zinc-500">
            About {reportedName}. Only the BEYI POWA team will be able to read this chat, and only because you reported it.
          </p>
          <fieldset className="space-y-2">
            <legend className="sr-only">Reason</legend>
            {CHAT_REASONS.map((r) => (
              <label
                key={r}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
                  reason === r ? "border-blue-600 bg-blue-50" : "border-zinc-200 bg-white"
                }`}
              >
                <input type="radio" name="chat-reason" checked={reason === r} onChange={() => setReason(r)} className="h-4 w-4 accent-blue-600" />
                {r}
              </label>
            ))}
          </fieldset>
          <div>
            <label htmlFor="chat-report-details" className="mb-1 block text-sm font-medium text-zinc-900">More details (optional)</label>
            <textarea id="chat-report-details" rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} className={`${inputClass} text-base`} />
          </div>
          <ErrorBox message={error} />
          <button type="submit" disabled={busy} className={`w-full py-3 ${primaryButton}`}>
            {busy ? "Sending..." : "Send report"}
          </button>
        </form>
      )}
    </BottomSheet>
  );
}
