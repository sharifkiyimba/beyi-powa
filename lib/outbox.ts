// Messages written while offline wait here (on this phone) and are sent when the
// internet is back. Each one keeps its client_id, so a retry can never double-post.

const KEY = "bp_outbox_v1";

export type QueuedMessage = { client_id: string; conversation_id: string; sender_id: string; body: string; created_at: string };

export function readOutbox(): QueuedMessage[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as QueuedMessage[];
  } catch {
    return [];
  }
}

function write(list: QueuedMessage[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked: the message simply stays on screen as failed.
  }
}

export function queueMessage(m: QueuedMessage) {
  const list = readOutbox();
  if (!list.some((x) => x.client_id === m.client_id)) write([...list, m]);
}

export function unqueueMessage(clientId: string) {
  write(readOutbox().filter((m) => m.client_id !== clientId));
}
