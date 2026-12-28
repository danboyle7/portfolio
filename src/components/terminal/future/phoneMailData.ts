import { generateId } from "@/lib/terminal/utils";

export const guestAddress = "guest@icloud.example";

export interface Message {
  id: string;
  box: "Inbox" | "Drafts" | "Sent";
  trashed: boolean;
  unread: boolean;
  flagged: boolean;
  date: number;
  sender: string;
  from: string;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  photos: string[];
}

export type Mailbox = Message["box"] | "Unread" | "Flagged" | "Trash";

export interface MailAccount {
  messages: Message[];
  composing?: Message;
}

export function inMailbox(message: Message, mailbox: Mailbox) {
  if (message.trashed) return mailbox === "Trash";
  if (mailbox === "Flagged") return message.flagged;
  if (mailbox === "Unread") return message.unread;
  return mailbox === message.box;
}

export function newMessage(to = ""): Message {
  return {
    id: generateId(),
    box: "Drafts",
    trashed: false,
    unread: false,
    flagged: false,
    date: Date.now(),
    sender: "Guest",
    from: guestAddress,
    to,
    cc: "",
    bcc: "",
    subject: "",
    body: "",
    photos: [],
  };
}

function inbox(daniel: string): Message[] {
  const letters = [
    {
      sender: "Daniel Boyle",
      from: daniel,
      subject: "I listened to the tape again",
      body: "Three ticks, then the click of the power switch. Put headphones on and you can hear a fourth.\n\nI went back through my CHRONOS notebook. That’s the sound your watch made when you set it down on the keyboard. The microphone was on the other side of the room.\n\nDid you hear it from your side?\n\nDaniel",
      unread: true,
      minutes: 7,
    },
    {
      sender: "Maya Chen",
      from: "maya@riverlight.example",
      subject: "Saturday at the waterfront",
      body: "The light on the river was so good this morning. Want to try the same spot with the film camera on Saturday?\n\nI’ll bring the tripod if you bring coffee. See you by the boats at six.\n\nMaya",
      unread: true,
      minutes: 48,
    },
    {
      sender: "The Better Page",
      from: "studio@betterpage.example",
      subject: "First look at the new site",
      body: "The bakery sent over the last few photos. I put the flour-covered workbench on the home page and moved the opening hours above the map.\n\nCould you take a look on your phone before we show them tomorrow?",
      flagged: true,
      minutes: 215,
    },
    {
      sender: "Overseer",
      from: "jobs@overseer.example",
      subject: "Overnight replay finished",
      body: "The Rust engine finished its run. All recorded events replayed in order and the Python test suite passed.\n\nThe new run includes the slowest minute of each session so you can compare it with yesterday’s results.",
      minutes: 806,
    },
    {
      sender: "Eli Foster",
      from: "eli@fieldclub.example",
      subject: "Trail maps for Sunday",
      body: "Let’s take the boardwalk out and the long loop back. The trail by the creek is open again.\n\nWe’ll meet at the north entrance after breakfast. Bring binoculars if you have a pair.\n\nEli",
      unread: true,
      minutes: 1520,
    },
    {
      sender: "Daniel Boyle",
      from: daniel,
      subject: "A spare key for the desk",
      body: "I left it under the lamp. You’ll find the project folders on the desktop, and I put my notes on building the terminal in Books.\n\nIf you’re curious about anything in there, drop me a line.\n\nDaniel",
      minutes: 2510,
    },
    {
      sender: "Harbor Books",
      from: "orders@harborbooks.example",
      subject: "Your book is ready to pick up",
      body: "The paperback you asked about came in with the morning shipment. We’ll hold it behind the counter until Friday.\n\nWe’re open until eight on Thursdays.",
      minutes: 4280,
    },
    {
      sender: "CHRONOS Lab",
      from: "recorder@chronos.example",
      subject: "Entry 147",
      body: "The recorder picked up a signal on the serial port. It lasted less than a second.\n\nI’ve put a copy of the entry in the notebook on your desk.\n\nD. Boyle",
      minutes: 9150,
    },
  ];
  return letters.map(({ minutes, ...letter }) => ({
    ...newMessage(guestAddress),
    ...letter,
    id: "inbox-" + minutes,
    box: "Inbox",
    date: Date.now() - minutes * 60000,
  }));
}

export function mailDate(timestamp: number, full = false) {
  const date = new Date(timestamp);
  const now = new Date();
  if (full)
    return date.toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  if (date.toDateString() === now.toDateString())
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  now.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return "Yesterday";
  now.setDate(now.getDate() - 5);
  return date.toLocaleDateString(
    "en-US",
    date >= now ? { weekday: "long" } : { month: "short", day: "numeric" },
  );
}

export function respond(message: Message, forward: boolean): Message {
  const reply = newMessage(
    forward ? "" : message.box === "Inbox" ? message.from : message.to,
  );
  const who = message.sender + " <" + message.from + ">";
  reply.subject =
    (forward ? "Fwd: " : /^Re:/i.test(message.subject) ? "" : "Re: ") +
    message.subject;
  if (forward) {
    reply.photos = message.photos;
    reply.body = `\n\nBegin forwarded message:\n\nFrom: ${who}\nDate: ${mailDate(message.date, true)}\nSubject: ${message.subject}\nTo: ${message.to}\n\n${message.body}`;
  } else {
    reply.body = `\n\nOn ${mailDate(message.date, true)}, ${who} wrote:\n> ${message.body.replaceAll("\n", "\n> ")}`;
  }
  return reply;
}

export function isBlank(message: Message) {
  return (
    !message.photos.length &&
    ![message.to, message.cc, message.bcc, message.subject, message.body].some(
      (value) => value.trim(),
    )
  );
}

const key = "portfolio.phone.mail.v1";
let memory: MailAccount | undefined;

function validMessage(message: Message) {
  return (
    !!message &&
    ["Inbox", "Drafts", "Sent"].includes(message.box) &&
    Number.isFinite(message.date) &&
    Array.isArray(message.photos) &&
    [
      message.id,
      message.sender,
      message.from,
      message.to,
      message.cc,
      message.bcc,
      message.subject,
      message.body,
      ...message.photos,
    ].every((value) => typeof value === "string")
  );
}

const listeners = new Set<() => void>();

export function subscribeMail(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function storeMail(account: MailAccount) {
  memory = account;
  listeners.forEach((notify) => notify());
  try {
    sessionStorage.setItem(key, JSON.stringify(account));
  } catch {
    // Keep drafts through Home even when storage is blocked.
  }
}

export type MailRequest = { to: string } | { photos: string[] };

export function loadMail(daniel: string, request?: MailRequest): MailAccount {
  let account = memory;
  if (!account) {
    try {
      const saved = JSON.parse(
        sessionStorage.getItem(key) ?? "null",
      ) as MailAccount | null;
      if (
        saved &&
        Array.isArray(saved.messages) &&
        saved.messages.every(validMessage)
      ) {
        account = {
          messages: saved.messages,
          composing:
            saved.composing && validMessage(saved.composing)
              ? saved.composing
              : undefined,
        };
      }
    } catch {
      // A missing or unreadable session starts with the original inbox.
    }
  }
  account ??= { messages: inbox(daniel) };
  memory = account;
  const { messages, composing } = account;
  if (!request || ("to" in request && composing?.to === request.to))
    return account;
  // Sharing from Photos or Contacts saves any unfinished message as a draft.
  return {
    messages:
      composing && !isBlank(composing)
        ? [composing, ...messages.filter((m) => m.id !== composing.id)]
        : messages,
    composing: { ...newMessage(), ...request },
  };
}
