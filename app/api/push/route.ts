import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";

// Called by the sender's phone right after a message is saved. It checks that the
// message is really theirs, then notifies the other person's phones once.

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };

export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  if (!url || !serviceKey || !vapidPublic || !vapidPrivate) {
    // Notifications are not set up yet. Chat itself works without them.
    return NextResponse.json({ ok: false, reason: "not configured" }, { status: 200 });
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  let messageId: string | undefined;
  try {
    messageId = ((await request.json()) as { messageId?: string }).messageId;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!token || !messageId || !/^[0-9a-f-]{36}$/i.test(messageId)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData } = await admin.auth.getUser(token);
  const me = userData.user?.id;
  if (!me) return NextResponse.json({ ok: false }, { status: 401 });

  const { data: msg } = await admin
    .from("messages")
    .select("id, body, sender_id, conversation_id, created_at")
    .eq("id", messageId)
    .maybeSingle();
  if (!msg || msg.sender_id !== me) return NextResponse.json({ ok: false }, { status: 403 });
  // Only fresh messages (a queued message may be a few minutes old, never days).
  if (Date.now() - new Date(msg.created_at).getTime() > 60 * 60 * 1000) return NextResponse.json({ ok: true, skipped: "old" });

  const { data: conv } = await admin
    .from("conversations")
    .select("initiator_id, recipient_id")
    .eq("id", msg.conversation_id)
    .maybeSingle();
  if (!conv) return NextResponse.json({ ok: false }, { status: 404 });
  const otherId = conv.initiator_id === me ? conv.recipient_id : conv.initiator_id;

  // One notification per message, even if the phone retries.
  const { error: logError } = await admin.from("push_log").insert({ message_id: msg.id });
  if (logError) return NextResponse.json({ ok: true, skipped: "already sent" });

  const [{ data: subs }, { data: sender }] = await Promise.all([
    admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", otherId),
    admin.from("profiles").select("full_name, shop_name").eq("id", me).maybeSingle(),
  ]);
  if (!subs || subs.length === 0) return NextResponse.json({ ok: true, sent: 0 });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", vapidPublic, vapidPrivate);
  const name = sender?.shop_name?.trim() || sender?.full_name?.trim() || "New message";
  const payload = JSON.stringify({
    title: name,
    body: msg.body.length > 120 ? msg.body.slice(0, 117) + "..." : msg.body,
    url: `/inbox?c=${msg.conversation_id}`,
    tag: `chat-${msg.conversation_id}`,
  });

  let sent = 0;
  const dead: string[] = [];
  await Promise.all(
    (subs as Sub[]).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) dead.push(s.id); // the phone removed the app or the permission
      }
    })
  );
  if (dead.length) await admin.from("push_subscriptions").delete().in("id", dead);

  return NextResponse.json({ ok: true, sent });
}
