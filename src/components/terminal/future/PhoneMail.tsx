"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneKeyboard } from "./PhoneKeyboard";
import { Attachments, MailActions, PhoneMailCompose } from "./PhoneMailCompose";
import {
  inMailbox,
  loadMail,
  mailDate,
  newMessage,
  respond,
  storeMail,
  type Mailbox,
  type MailRequest,
  type Message,
} from "./phoneMailData";
import styles from "./PhoneMail.module.css";

const boxes = {
  Inbox: "tray",
  Unread: "envelope.badge",
  Flagged: "flag",
  Drafts: "doc",
  Sent: "paperplane",
  Trash: "trash",
} as const;

function Tool({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: ComponentProps<typeof PhoneGlyph>["name"];
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button aria-label={label} disabled={disabled} onClick={onClick}>
      <PhoneGlyph name={icon} size={23} />
    </button>
  );
}

function SwipeRow({
  message,
  disabled,
  update,
  children,
}: {
  message: Message;
  disabled: boolean;
  update: (patch: Partial<Message>) => void;
  children: ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  const start = useRef<number | undefined>(undefined);
  const [revealed, setRevealed] = useState(false);
  if (disabled || message.trashed) return children;
  const apply = (patch: Partial<Message>) => {
    row.current!.scrollLeft = 0;
    update(patch);
  };
  return (
    <div
      className={styles.swipe}
      ref={row}
      onScroll={(event) => setRevealed(event.currentTarget.scrollLeft > 8)}
      onPointerDown={(event) => {
        // Touch and trackpads use native scrolling. Also support mouse drag
        // on the projected phone, whose screen may be smaller than 402px.
        start.current =
          event.pointerType === "mouse" && !event.button
            ? event.clientX
            : undefined;
      }}
      onClickCapture={(event) => {
        const target = event.currentTarget;
        if (
          event.detail &&
          start.current !== undefined &&
          Math.abs(event.clientX - start.current) >= 15
        ) {
          event.stopPropagation();
          target.scrollLeft =
            start.current > event.clientX ? target.scrollWidth : 0;
        } else if (
          target.scrollLeft > 0 &&
          target.firstElementChild?.contains(event.target as Node)
        ) {
          event.stopPropagation();
          target.scrollLeft = 0;
        }
        start.current = undefined;
      }}
    >
      {children}
      <div inert={!revealed} aria-hidden={!revealed}>
        {message.box !== "Drafts" && (
          <>
            <button onClick={() => apply({ unread: !message.unread })}>
              <PhoneGlyph
                name={message.unread ? "envelope.open" : "envelope"}
                size={24}
              />
              {message.unread ? "Read" : "Unread"}
            </button>
            <button onClick={() => apply({ flagged: !message.flagged })}>
              <PhoneGlyph name="flag.fill" size={23} />
              {message.flagged ? "Unflag" : "Flag"}
            </button>
          </>
        )}
        <button onClick={() => apply({ trashed: true })}>
          <PhoneGlyph name="trash" size={23} />
          Trash
        </button>
      </div>
    </div>
  );
}

function Letter({ message }: { message: Message }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <article className={styles.letter}>
      <button
        aria-label="Message details"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span
          className={styles.avatar}
          data-daniel={message.sender === "Daniel Boyle"}
        >
          {message.sender === "Daniel Boyle"
            ? ""
            : message.sender
                .split(" ")
                .map((n) => n[0])
                .join("")}
        </span>
        <span>
          <strong>{message.sender}</strong>
          <span>
            To:{" "}
            {message.box === "Inbox" ? "Guest" : message.to || "(No Recipient)"}{" "}
            <PhoneGlyph
              name={expanded ? "chevron.down" : "chevron.right"}
              size={12}
            />
          </span>
        </span>
        <time>{mailDate(message.date)}</time>
      </button>
      {expanded && (
        <div className={styles.details}>
          <p>From: {message.from}</p>
          <p>To: {message.to}</p>
          {message.cc && <p>Cc: {message.cc}</p>}
          {message.bcc && <p>Bcc: {message.bcc}</p>}
          <time>{mailDate(message.date, true)}</time>
        </div>
      )}
      <h2>{message.subject || "(No Subject)"}</h2>
      <p>{message.body}</p>
      <Attachments photos={message.photos} />
    </article>
  );
}

export function PhoneMail({
  contactEmail,
  request,
}: {
  contactEmail?: string;
  request?: MailRequest;
}) {
  const [account, setAccount] = useState(() =>
    loadMail(contactEmail ?? "daniel@portfolio.example", request),
  );
  const { messages, composing } = account;
  const [box, setBox] = useState<Mailbox | undefined>("Inbox");
  const [active, setActive] = useState<string>();
  const [readingOrder, setReadingOrder] = useState<string[]>([]);
  const [selection, setSelection] = useState<string[]>();
  const [filter, setFilter] = useState(false);
  const [search, setSearch] = useState<string>();
  const [action, setAction] = useState<"reply" | "delete">();

  // Persist edits before the phone can go Home or the surrounding frame reloads.
  useLayoutEffect(() => storeMail(account), [account]);

  const contacts = new Map(
    messages.filter((m) => m.box === "Inbox").map((m) => [m.from, m.sender]),
  );
  if (contactEmail) contacts.set(contactEmail, "Daniel Boyle");
  const current = messages.find((m) => m.id === active);
  const index = active ? readingOrder.indexOf(active) : -1;
  const query = search?.trim().toLowerCase();
  const list = messages.filter(
    (m) =>
      box &&
      inMailbox(m, box) &&
      (!filter || m.unread) &&
      (!query ||
        [m.from, m.sender, m.to, m.cc, m.bcc, m.subject, m.body].some((value) =>
          value.toLowerCase().includes(query),
        )),
  );
  const unread = list.filter((m) => m.unread).length;
  const chosen = current
    ? [current]
    : list.filter((m) => selection?.includes(m.id));
  const read = chosen.some((m) => m.unread);
  const flagged = chosen.length > 0 && chosen.every((m) => m.flagged);

  function navigate(mailbox?: Mailbox) {
    setActive(undefined);
    setSelection(undefined);
    setSearch(undefined);
    setFilter(false);
    setBox(mailbox);
  }

  function compose(draft: Message) {
    setAction(undefined);
    setAccount({ messages, composing: draft });
  }

  function finish(destination?: "Drafts" | "Sent") {
    if (!composing) return;
    const remaining = messages.filter((m) => m.id !== composing.id);
    if (destination) {
      remaining.unshift({ ...composing, box: destination, date: Date.now() });
      navigate(destination);
    }
    setAccount({ messages: remaining });
  }

  function open(id: string) {
    if (selection) {
      setSelection(
        selection.includes(id)
          ? selection.filter((key) => key !== id)
          : [...selection, id],
      );
      return;
    }
    const message = messages.find((m) => m.id === id);
    if (!message) return;
    if (message.box === "Drafts" && !message.trashed) return compose(message);
    // Capture the order before the newly read message drops out of Unread.
    if (!current) setReadingOrder(list.map((m) => m.id));
    setActive(id);
    if (message.unread)
      setAccount({
        messages: messages.map((m) =>
          m === message ? { ...m, unread: false } : m,
        ),
      });
  }

  function change(patch?: Partial<Message>, targets = chosen) {
    setAccount({
      messages: patch
        ? messages.map((m) => (targets.includes(m) ? { ...m, ...patch } : m))
        : messages.filter((m) => !targets.includes(m)),
    });
    setSelection(undefined);
    if (patch?.flagged === undefined) setActive(undefined);
    setAction(undefined);
  }

  const composeButton = (
    <Tool
      label="Compose"
      icon="square.and.pencil"
      onClick={() => compose(newMessage())}
    />
  );
  const deleteButton = (
    <Tool
      label={box === "Trash" ? "Delete Permanently" : "Delete"}
      icon="trash"
      disabled={!chosen.length}
      onClick={() =>
        box === "Trash" ? setAction("delete") : change({ trashed: true })
      }
    />
  );
  const markButton = (
    <Tool
      label={read ? "Mark as Read" : "Mark as Unread"}
      icon={read ? "envelope.open" : "envelope.badge"}
      disabled={!chosen.length}
      onClick={() => change({ unread: !read })}
    />
  );
  const flagButton = (
    <Tool
      label={flagged ? "Unflag" : "Flag"}
      icon={flagged ? "flag.fill" : "flag"}
      disabled={!chosen.length}
      onClick={() => change({ flagged: !flagged })}
    />
  );
  const recover = (
    <button
      disabled={!chosen.length}
      onClick={() => change({ trashed: false })}
    >
      Recover
    </button>
  );

  return (
    <section className={styles.mail} aria-label="Mail">
      <div
        className={styles.screen}
        inert={!!(composing ?? current ?? action)}
        aria-hidden={!!(composing ?? current ?? action)}
      >
        {box ? (
          <>
            {search === undefined && (
              <div className={styles.bar}>
                {selection ? (
                  <>
                    <button
                      onClick={() =>
                        setSelection(
                          selection.length === list.length
                            ? []
                            : list.map((m) => m.id),
                        )
                      }
                    >
                      {selection.length === list.length
                        ? "Deselect All"
                        : "Select All"}
                    </button>
                    <strong>
                      {selection.length ? selection.length + " Selected" : box}
                    </strong>
                    <button onClick={() => setSelection(undefined)}>
                      Done
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => navigate()}>
                      <PhoneGlyph name="chevron.left" size={23} />
                      Mailboxes
                    </button>
                    <button
                      disabled={!list.length}
                      onClick={() => setSelection([])}
                    >
                      Edit
                    </button>
                  </>
                )}
              </div>
            )}
            <div key={box} className={styles.list}>
              {!selection && search === undefined && <h1>{box}</h1>}
              {!selection && (
                <div className={styles.search}>
                  <label>
                    <PhoneGlyph name="magnifyingglass" size={19} />
                    <input
                      type="search"
                      placeholder="Search"
                      aria-label="Search Mail"
                      autoComplete="off"
                      value={search ?? ""}
                      onFocus={() => setSearch(search ?? "")}
                      onChange={(event) => setSearch(event.target.value)}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.nativeEvent.isComposing
                        )
                          event.currentTarget.blur();
                      }}
                    />
                  </label>
                  {search !== undefined && (
                    <button onClick={() => setSearch(undefined)}>Cancel</button>
                  )}
                </div>
              )}
              {!list.length && (
                <p className={styles.empty}>
                  {query ? "No Results" : filter ? "No Unread Mail" : "No Mail"}
                </p>
              )}
              {list.map((m) => (
                <SwipeRow
                  key={m.id}
                  message={m}
                  disabled={!!selection}
                  update={(patch) => change(patch, [m])}
                >
                  <button
                    className={styles.row}
                    onClick={() => open(m.id)}
                    aria-pressed={selection?.includes(m.id)}
                  >
                    <span className={styles.indicators}>
                      {selection ? (
                        <PhoneGlyph
                          name={
                            selection.includes(m.id)
                              ? "checkmark.circle.fill"
                              : "circle"
                          }
                          size={23}
                        />
                      ) : (
                        <>
                          {m.unread && (
                            <span
                              aria-label="Unread"
                              role="img"
                              className={styles.unread}
                            />
                          )}
                          {m.flagged && (
                            <span
                              aria-label="Flagged"
                              role="img"
                              className={styles.flag}
                            >
                              <PhoneGlyph name="flag.fill" size={14} />
                            </span>
                          )}
                        </>
                      )}
                    </span>
                    <span className={styles.summary}>
                      <span>
                        <strong>
                          {m.box === "Inbox"
                            ? m.sender
                            : (contacts.get(m.to) ??
                              (m.to || "(No Recipient)"))}
                        </strong>
                        {!!m.photos.length && (
                          <PhoneGlyph name="paperclip" size={16} />
                        )}
                        <time>{mailDate(m.date)}</time>
                        <PhoneGlyph name="chevron.right" size={14} />
                      </span>
                      <span>{m.subject || "(No Subject)"}</span>
                      <span>
                        {m.body || (m.photos.length ? "Photo" : "(No message)")}
                      </span>
                    </span>
                  </button>
                </SwipeRow>
              ))}
            </div>
          </>
        ) : (
          <div className={styles.boxes}>
            <h1>Mailboxes</h1>
            {(Object.keys(boxes) as Mailbox[]).map((folder) => {
              const count = messages.filter(
                (m) => inMailbox(m, folder) && (folder !== "Inbox" || m.unread),
              ).length;
              return (
                <button key={folder} onClick={() => navigate(folder)}>
                  <PhoneGlyph name={boxes[folder]} size={24} />
                  {folder}
                  <span>{count || ""}</span>
                  <PhoneGlyph name="chevron.right" size={15} />
                </button>
              );
            })}
          </div>
        )}
        {search === undefined && (
          <div className={styles.toolbar}>
            {selection ? (
              <>
                {box !== "Drafts" && box !== "Trash" && (
                  <>
                    {markButton}
                    {flagButton}
                  </>
                )}
                {box === "Trash" && recover}
                {deleteButton}
              </>
            ) : (
              <>
                {box &&
                box !== "Unread" &&
                box !== "Drafts" &&
                box !== "Sent" ? (
                  <button
                    aria-label="Filter Unread"
                    aria-pressed={filter}
                    onClick={() => setFilter(!filter)}
                  >
                    <PhoneGlyph
                      name={
                        filter
                          ? "line.3.horizontal.decrease.circle.fill"
                          : "line.3.horizontal.decrease.circle"
                      }
                      size={23}
                    />
                  </button>
                ) : (
                  <span />
                )}
                <span aria-live="polite">
                  {filter ? "Filtered by:" : "Updated Just Now"}
                  {filter ? (
                    <small>Unread</small>
                  ) : (
                    !!unread && <small>{unread} Unread</small>
                  )}
                </span>
                {composeButton}
              </>
            )}
          </div>
        )}
        <PhoneKeyboard />
      </div>
      {current && (
        <div
          className={styles.reader}
          inert={!!(action ?? composing)}
          aria-hidden={!!(action ?? composing)}
        >
          <div className={styles.bar}>
            <button onClick={() => setActive(undefined)}>
              <PhoneGlyph name="chevron.left" size={23} />
              {box}
            </button>
            <div>
              <Tool
                label="Previous Message"
                icon="chevron.up"
                disabled={index <= 0}
                onClick={() => open(readingOrder[index - 1]!)}
              />
              <Tool
                label="Next Message"
                icon="chevron.down"
                disabled={index >= readingOrder.length - 1}
                onClick={() => open(readingOrder[index + 1]!)}
              />
            </div>
          </div>
          <Letter key={current.id} message={current} />
          <div className={styles.toolbar}>
            {deleteButton}
            {box === "Trash" ? (
              recover
            ) : (
              <>
                {markButton}
                {flagButton}
              </>
            )}
            <Tool
              label="Reply"
              icon="arrowshape.turn.up.left"
              onClick={() => setAction("reply")}
            />
            {composeButton}
          </div>
        </div>
      )}
      {action === "reply" && current && (
        <MailActions
          title={current.subject || "(No Subject)"}
          onClose={() => setAction(undefined)}
        >
          <button onClick={() => compose(respond(current, false))}>
            Reply
            <PhoneGlyph name="arrowshape.turn.up.left" size={21} />
          </button>
          <button onClick={() => compose(respond(current, true))}>
            Forward
            <PhoneGlyph name="arrowshape.turn.up.right" size={21} />
          </button>
        </MailActions>
      )}
      {action === "delete" && (
        <MailActions
          title="Permanently delete the selected mail?"
          onClose={() => setAction(undefined)}
        >
          <button className={styles.destructive} onClick={() => change()}>
            Delete Permanently
          </button>
        </MailActions>
      )}
      {composing && (
        <PhoneMailCompose
          draft={composing}
          contacts={contacts}
          contactEmail={contactEmail}
          onChange={compose}
          onFinish={finish}
        />
      )}
    </section>
  );
}
