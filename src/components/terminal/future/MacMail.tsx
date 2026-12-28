import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type Ref,
} from "react";
import { PanelLeft } from "lucide-react";
import { getContentData } from "@/lib/terminal/file-system";
import type { ContactInfo } from "@/lib/terminal/types";
import { PhoneGlyph } from "./PhoneGlyph";
import { allPhotos, visiblePhotos } from "./phoneLibrary";
import {
  inMailbox,
  isBlank,
  loadMail,
  mailDate,
  newMessage,
  respond,
  storeMail,
  type Message,
  type Mailbox,
} from "./phoneMailData";
import styles from "./MacMail.module.css";

const boxes = {
  Inbox: "tray",
  Unread: "envelope.badge",
  Flagged: "flag",
  Drafts: "doc",
  Sent: "paperplane",
  Trash: "trash",
} as const;

export interface MacMailHandle {
  compose: () => void;
  trash: () => void;
  find: () => void;
}

function Tool({
  label,
  icon,
  run,
  disabled,
  lit,
}: {
  label: string;
  icon: ComponentProps<typeof PhoneGlyph>["name"];
  run: () => void;
  disabled?: boolean;
  lit?: boolean;
}) {
  return (
    <button
      title={label}
      aria-label={label}
      onClick={run}
      data-lit={lit}
      disabled={disabled}
    >
      <PhoneGlyph name={icon} size={18} />
    </button>
  );
}

function Letter({ message: m }: { message: Message }) {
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
          data-profile={m.sender === "Daniel Boyle"}
        >
          {m.sender === "Daniel Boyle"
            ? ""
            : m.sender
                .split(" ")
                .slice(0, 2)
                .map((x) => x[0])
                .join("")}
        </span>
        <span>
          <span className={styles.line}>
            <strong>{m.sender}</strong>
            <time>{mailDate(m.date)}</time>
          </span>
          <b>{m.subject || "(No Subject)"}</b>
          <span>
            To: {m.box === "Inbox" ? "Guest" : m.to || "(No Recipient)"}{" "}
            <PhoneGlyph
              name={expanded ? "chevron.down" : "chevron.right"}
              size={10}
            />
          </span>
        </span>
      </button>
      {expanded && (
        <div className={styles.details}>
          <p>From: {m.from}</p>
          <p>To: {m.to}</p>
          {m.cc && <p>Cc: {m.cc}</p>}
          {m.bcc && <p>Bcc: {m.bcc}</p>}
          <time>{mailDate(m.date, true)}</time>
        </div>
      )}
      <p>{m.body}</p>
      {m.photos.map((src) => {
        const photo = allPhotos.find((p) => p.src === src);
        return (
          photo && (
            <div
              key={src}
              role="img"
              aria-label={photo.caption}
              className={styles.photo}
              style={{ backgroundImage: 'url("' + photo.src + '")' }}
            />
          )
        );
      })}
    </article>
  );
}

function Compose({
  draft,
  active,
  contacts,
  update,
  finish,
}: {
  draft: Message;
  active: boolean;
  contacts: Map<string, string>;
  update: (m: Message) => void;
  finish: (destination?: "Sent" | "Drafts") => void;
}) {
  const [more, setMore] = useState(!!(draft.cc || draft.bcc));
  const [picking, setPicking] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [discard, setDiscard] = useState(false);
  const compose = useRef<HTMLDivElement>(null);
  const [target] = useState(
    !draft.to ? "to" : draft.subject || draft.body ? "body" : "subject",
  );
  const fields = more
    ? (["to", "cc", "bcc", "subject"] as const)
    : (["to", "subject"] as const);
  const labels = { to: "To", cc: "Cc", bcc: "Bcc", subject: "Subject" };
  const modal = picking || discard;
  useLayoutEffect(() => {
    if (!active || modal) return;
    const input = compose.current?.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >('[name="' + target + '"]');
    input?.focus({ preventScroll: true });
    if (input?.value.startsWith("\n\n")) input.setSelectionRange(0, 0);
  }, [target, active, modal]);
  function send() {
    const addresses = [draft.to, draft.cc, draft.bcc].flatMap((v) =>
      v
        .split(/[,;]/)
        .map((a) => a.trim())
        .filter(Boolean),
    );
    if (
      !draft.to.replace(/[,;\s]/g, "") ||
      addresses.some((a) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a))
    )
      return setInvalid(true);
    finish("Sent");
  }
  return (
    <div
      className={styles.compose}
      role="dialog"
      aria-label="New Message"
      ref={compose}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          if (modal) {
            setPicking(false);
            setDiscard(false);
          } else finish(isBlank(draft) ? undefined : "Drafts");
        } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !modal) {
          e.preventDefault();
          send();
        }
      }}
    >
      <div className={styles.form} inert={modal}>
        <header data-window-drag>
          <strong>{draft.subject || "New Message"}</strong>
          <div className={styles.tools}>
            <Tool
              label="Attach Photos"
              icon="paperclip"
              run={() => setPicking(true)}
            />
            <Tool
              label="Discard Draft"
              icon="trash"
              run={() => (isBlank(draft) ? finish() : setDiscard(true))}
            />
          </div>
          <button onClick={() => finish(isBlank(draft) ? undefined : "Drafts")}>
            {isBlank(draft) ? "Cancel" : "Save Draft"}
          </button>
          <button
            className={styles.primary}
            disabled={!draft.to.trim()}
            onClick={send}
          >
            <PhoneGlyph name="paperplane" size={16} />
            Save to Sent
          </button>
        </header>
        <div className={styles.fields}>
          {fields.map((key, i) => (
            <label key={key}>
              {labels[key]}:
              <input
                name={key}
                aria-label={labels[key]}
                autoComplete="off"
                list={key === "subject" ? undefined : "mail-contacts"}
                value={draft[key]}
                onChange={(event) => {
                  setInvalid(false);
                  update({ ...draft, [key]: event.target.value });
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.nativeEvent.isComposing &&
                    !event.ctrlKey &&
                    !event.metaKey
                  ) {
                    event.preventDefault();
                    compose.current
                      ?.querySelector<HTMLElement>(
                        '[name="' + (fields[i + 1] ?? "body") + '"]',
                      )
                      ?.focus();
                  }
                }}
              />
              {key === "to" && (
                <button aria-expanded={more} onClick={() => setMore(!more)}>
                  Cc/Bcc
                </button>
              )}
            </label>
          ))}
          <datalist id="mail-contacts">
            {[...contacts].map(([email, name]) => (
              <option key={email} value={email}>
                {name}
              </option>
            ))}
          </datalist>
          {!!draft.photos.length && (
            <div className={styles.attached}>
              {draft.photos.map((src) => {
                const p = allPhotos.find((photo) => photo.src === src);
                return (
                  p && (
                    <button
                      key={src}
                      aria-label={"Remove " + p.caption}
                      style={{ backgroundImage: 'url("' + p.thumb + '")' }}
                      onClick={() =>
                        update({
                          ...draft,
                          photos: draft.photos.filter((s) => s !== src),
                        })
                      }
                    >
                      <PhoneGlyph name="xmark.circle.fill" size={17} />
                    </button>
                  )
                );
              })}
            </div>
          )}
          <textarea
            name="body"
            aria-label="Message body"
            value={draft.body}
            onChange={(e) => update({ ...draft, body: e.target.value })}
          />
        </div>
        <footer role="status" data-error={invalid}>
          {invalid
            ? "Check the email addresses and try again."
            : "Saved in this tab only. No email will be delivered."}
        </footer>
      </div>
      {modal && (
        <div
          className={styles.popup}
          role="dialog"
          aria-label={picking ? "Choose Photos" : "Discard Draft"}
        >
          <div>
            <header>
              <strong>{picking ? "Photos" : "Discard this draft?"}</strong>
              {discard && (
                <button onClick={() => setDiscard(false)} autoFocus>
                  Cancel
                </button>
              )}
              <button
                className={styles.primary}
                autoFocus={picking}
                onClick={() => (picking ? setPicking(false) : finish())}
              >
                {picking ? "Done" : "Discard"}
              </button>
            </header>
            {picking && (
              <div className={styles.photos}>
                {visiblePhotos()
                  .reverse()
                  .map(({ src, thumb, caption }) => {
                    const checked = draft.photos.includes(src);
                    return (
                      <button
                        key={src}
                        aria-label={caption}
                        aria-pressed={checked}
                        style={{ backgroundImage: 'url("' + thumb + '")' }}
                        onClick={() =>
                          update({
                            ...draft,
                            photos: checked
                              ? draft.photos.filter((s) => s !== src)
                              : [...draft.photos, src],
                          })
                        }
                      >
                        {checked && (
                          <PhoneGlyph name="checkmark.circle.fill" size={21} />
                        )}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function macAccount() {
  return loadMail(
    (getContentData("contact") as ContactInfo | undefined)?.email ??
      "daniel@portfolio.example",
  );
}

export function macMessages() {
  return macAccount().messages;
}

export function MacMail({
  ref,
  active,
}: {
  ref?: Ref<MacMailHandle>;
  active: boolean;
}) {
  const [account, setAccount] = useState(macAccount);
  const { messages, composing } = account;
  const [box, setBox] = useState<Mailbox>("Inbox");
  const [selection, setSelection] = useState<string>();
  const [query, setQuery] = useState<string>();
  const [toggle, setToggle] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const contacts = new Map(
    messages.filter((m) => m.box === "Inbox").map((m) => [m.from, m.sender]),
  );
  const unread = messages.filter(
    (m) => !m.trashed && m.unread && m.box === "Inbox",
  ).length;
  const term = query?.trim().toLowerCase();
  const visible = messages.filter(
    (m) =>
      (inMailbox(m, box) ||
        (box === "Unread" && m.id === selection && !m.trashed)) &&
      (!term ||
        [m.from, m.to, m.sender, m.cc, m.bcc, m.subject, m.body].some((v) =>
          v.toLowerCase().includes(term),
        )),
  );
  const current = visible.find((m) => m.id === selection) ?? visible[0];
  const searching = query !== undefined;
  useLayoutEffect(() => storeMail(account), [account]);
  useLayoutEffect(() => {
    if (!active || composing) return;
    if (searching) search.current?.select();
    else list.current?.focus({ preventScroll: true });
  }, [active, composing, searching]);
  useLayoutEffect(() => {
    list.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [current?.id]);
  function navigate(next: Mailbox, id?: string) {
    setBox(next);
    setSelection(id);
    setQuery(undefined);
    setToggle(false);
  }
  function finish(destination?: "Drafts" | "Sent") {
    if (!composing) return;
    const remaining = messages.filter((m) => m.id !== composing.id);
    if (destination) {
      remaining.unshift({ ...composing, box: destination, date: Date.now() });
      navigate(destination, composing.id);
    }
    setAccount({ messages: remaining });
  }
  function suspend() {
    return composing && !isBlank(composing)
      ? [composing, ...messages.filter((m) => m.id !== composing.id)]
      : messages;
  }
  function compose(draft = newMessage()) {
    setAccount({ messages: suspend(), composing: draft });
  }
  function find() {
    if (composing) setAccount({ messages: suspend() });
    setQuery(query ?? "");
    search.current?.select();
  }
  useImperativeHandle(ref, () => ({
    compose: () => compose(),
    find,
    trash: () => {
      setAccount({ messages: suspend() });
      navigate("Trash");
    },
  }));
  function change(m: Message, patch: Partial<Message>) {
    setAccount({
      messages: messages.map((item) =>
        item === m ? { ...item, ...patch } : item,
      ),
    });
  }
  function open(m: Message) {
    if (m.box === "Drafts" && !m.trashed) {
      compose(m);
      return;
    }
    setSelection(m.id);
    if (m.unread) change(m, { unread: false });
  }
  function reply(m: Message, forward: boolean) {
    setSelection(m.id);
    setAccount({
      messages: m.unread
        ? messages.map((item) =>
            item === m ? { ...item, unread: false } : item,
          )
        : messages,
      composing: respond(m, forward),
    });
  }
  const sidebar = (
    <button
      aria-label="Toggle Mailboxes"
      title="Toggle Mailboxes"
      onClick={() => setToggle(!toggle)}
    >
      <PanelLeft size={18} strokeWidth={1.75} />
    </button>
  );
  const draft = current?.box === "Drafts";
  return (
    <div
      className={styles.mail}
      data-active={active}
      onKeyDown={(e) => {
        if (composing || e.nativeEvent.isComposing || e.defaultPrevented)
          return;
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
          e.preventDefault();
          find();
        }
        if (e.key === "Escape" && searching) {
          e.preventDefault();
          e.stopPropagation();
          setQuery(undefined);
        }
        if (e.target instanceof HTMLInputElement || !current) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const next =
            visible[
              visible.indexOf(current) + (e.key === "ArrowDown" ? 1 : -1)
            ];
          if (next) {
            setSelection(next.id);
            if (next.unread) change(next, { unread: false });
          }
        } else if (
          (e.key === "Delete" || e.key === "Backspace") &&
          !current.trashed
        ) {
          e.preventDefault();
          change(current, { trashed: true });
        }
      }}
    >
      <div className={styles.panes} data-toggle={toggle} inert={!!composing}>
        <aside className={styles.folders}>
          <header data-window-drag>{sidebar}</header>
          <h3>Favorites</h3>
          {(Object.keys(boxes) as Mailbox[]).map((folder) => {
            const count =
              folder === "Inbox"
                ? unread
                : messages.filter((m) => inMailbox(m, folder)).length;
            return (
              <button
                key={folder}
                aria-label={folder}
                aria-current={box === folder}
                onClick={() => navigate(folder)}
              >
                <PhoneGlyph name={boxes[folder]} size={17} />
                {folder}
                {!!count && folder !== "Sent" && <small>{count}</small>}
              </button>
            );
          })}
        </aside>
        <div className={styles.collection}>
          <header data-window-drag>
            {sidebar}
            <div>
              <strong>{box}</strong>
              <small>
                {visible.length} {visible.length === 1 ? "message" : "messages"}
              </small>
            </div>
            <Tool
              label="Compose"
              icon="square.and.pencil"
              run={() => compose()}
            />
          </header>
          <div
            className={styles.list}
            ref={list}
            key={box}
            tabIndex={-1}
            aria-label={box}
          >
            {!visible.length && <p>{term ? "No Results" : "No Mail"}</p>}
            {visible.map((m) => (
              <button
                key={m.id}
                aria-current={m === current}
                onClick={() => open(m)}
              >
                <span className={styles.indicators}>
                  {m.unread && <i role="img" aria-label="Unread" />}
                  {m.flagged && <PhoneGlyph name="flag.fill" size={10} />}
                </span>
                <span className={styles.line}>
                  <strong>
                    {m.box === "Inbox"
                      ? m.sender
                      : (contacts.get(m.to) ?? (m.to || "(No Recipient)"))}
                  </strong>
                  {!!m.photos.length && (
                    <PhoneGlyph name="paperclip" size={13} />
                  )}
                  <time>{mailDate(m.date)}</time>
                </span>
                <b>{m.subject || "(No Subject)"}</b>
                <span>
                  {m.body.trim() ||
                    (m.photos.length ? "Photo" : "(No message)")}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className={styles.reader}>
          <header data-window-drag>
            <div className={styles.tools}>
              <Tool
                label={current?.trashed ? "Recover" : "Move to Trash"}
                icon={current?.trashed ? "arrow.uturn.backward" : "trash"}
                disabled={!current}
                run={() =>
                  current && change(current, { trashed: !current.trashed })
                }
              />
              <Tool
                label={current?.unread ? "Mark as Read" : "Mark as Unread"}
                icon={current?.unread ? "envelope.open" : "envelope"}
                disabled={!current || draft}
                run={() =>
                  current && change(current, { unread: !current.unread })
                }
              />
              <Tool
                label={current?.flagged ? "Unflag" : "Flag"}
                icon={current?.flagged ? "flag.fill" : "flag"}
                lit={current?.flagged}
                disabled={!current || draft}
                run={() =>
                  current && change(current, { flagged: !current.flagged })
                }
              />
            </div>
            <div className={styles.tools}>
              <Tool
                label={draft ? "Edit Draft" : "Reply"}
                icon={draft ? "square.and.pencil" : "arrowshape.turn.up.left"}
                disabled={!current || (draft && current.trashed)}
                run={() =>
                  current && (draft ? compose(current) : reply(current, false))
                }
              />
              <Tool
                label="Forward"
                icon="arrowshape.turn.up.right"
                disabled={!current || draft}
                run={() => current && reply(current, true)}
              />
            </div>
            {searching ? (
              <div className={styles.search}>
                <PhoneGlyph name="magnifyingglass" size={15} />
                <input
                  ref={search}
                  placeholder="Search"
                  aria-label="Search Mail"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      current &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      open(current);
                      list.current?.focus({ preventScroll: true });
                    }
                  }}
                />
                <button
                  aria-label="Close Search"
                  onClick={() => setQuery(undefined)}
                >
                  <PhoneGlyph name="xmark.circle.fill" size={15} />
                </button>
              </div>
            ) : (
              <Tool label="Search Mail" icon="magnifyingglass" run={find} />
            )}
          </header>
          {current ? (
            <Letter key={current.id} message={current} />
          ) : (
            <p>No Message Selected</p>
          )}
        </div>
      </div>
      {composing && (
        <Compose
          active={active}
          key={composing.id}
          draft={composing}
          contacts={contacts}
          update={(draft) => setAccount({ messages, composing: draft })}
          finish={finish}
        />
      )}
    </div>
  );
}
