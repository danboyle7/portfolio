import { useEffect, useRef, useState, type ReactNode } from "react";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneKeyboard } from "./PhoneKeyboard";
import { allPhotos, visiblePhotos } from "./phoneLibrary";
import { guestAddress, isBlank, type Message } from "./phoneMailData";
import styles from "./PhoneMail.module.css";

export function MailActions({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <div
      className={styles.scrim}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={styles.actions}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div>
          <p>{title}</p>
          {children}
        </div>
        <button autoFocus onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}

function PhotoPicker({
  photos,
  onAdd,
  onClose,
}: {
  photos: string[];
  onAdd: (photos: string[]) => void;
  onClose: () => void;
}) {
  const [selection, select] = useState(photos);
  const [library] = useState(() => visiblePhotos().reverse());
  return (
    <section
      className={styles.picker}
      role="dialog"
      aria-label="Choose photos"
      aria-modal="true"
    >
      <div className={styles.bar}>
        <button onClick={onClose}>Cancel</button>
        <strong>Photos</strong>
        <button onClick={() => onAdd(selection)}>
          Add{selection.length ? " (" + selection.length + ")" : ""}
        </button>
      </div>
      <div className={styles.photoGrid}>
        {!library.length && <p>No Photos</p>}
        {library.map(({ src, thumb, caption }) => {
          const checked = selection.includes(src);
          return (
            <button
              key={src}
              style={{ backgroundImage: 'url("' + thumb + '")' }}
              aria-label={caption}
              aria-pressed={checked}
              onClick={() =>
                select(
                  checked
                    ? selection.filter((s) => s !== src)
                    : [...selection, src],
                )
              }
            >
              <PhoneGlyph
                name={checked ? "checkmark.circle.fill" : "circle"}
                size={22}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function Attachments({
  photos,
  remove,
}: {
  photos: string[];
  remove?: (src: string) => void;
}) {
  return photos.map((src) => {
    const photo = allPhotos.find((item) => item.src === src);
    if (!photo) return null;
    return (
      <div key={src} className={styles.attachment}>
        <div
          role="img"
          aria-label={photo.caption}
          style={{
            backgroundImage:
              'url("' + (remove ? photo.thumb : photo.src) + '")',
          }}
        />
        {remove && (
          <button
            aria-label={"Remove " + photo.caption}
            onClick={() => remove(src)}
          >
            <PhoneGlyph name="xmark.circle.fill" size={20} />
          </button>
        )}
      </div>
    );
  });
}

type Address = "to" | "cc" | "bcc";
const labels = { to: "To", cc: "Cc", bcc: "Bcc" };
const split = /[,;]/;
const email = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

interface ComposeProps {
  draft: Message;
  contacts: Map<string, string>;
  contactEmail?: string;
  onChange: (next: Message) => void;
  onFinish: (box?: "Drafts" | "Sent") => void;
}

export function PhoneMailCompose({
  draft,
  contacts,
  contactEmail,
  onChange,
  onFinish,
}: ComposeProps) {
  const [expanded, expand] = useState(!!(draft.cc || draft.bcc));
  const [address, setAddress] = useState<Address>();
  const [showAll, setShowAll] = useState(false);
  const [sheet, setSheet] = useState<
    "send" | "cancel" | "photos" | "invalid"
  >();
  const fields = useRef<HTMLDivElement>(null);
  const [initial] = useState(
    !draft.to ? "to" : draft.subject || draft.body ? "body" : "subject",
  );
  const [focused, setFocused] = useState<string>(initial);
  const order = expanded
    ? ["to", "cc", "bcc", "subject", "body"]
    : ["to", "subject", "body"];
  function moveFocus(step: number) {
    const name = order[order.indexOf(focused) + step];
    fields.current
      ?.querySelector<HTMLElement>('[name="' + name + '"]')
      ?.focus();
  }

  useEffect(() => {
    const field = fields.current?.querySelector<
      HTMLInputElement | HTMLTextAreaElement
    >('[name="' + initial + '"]');
    field?.focus({ preventScroll: true });
    if (field?.value.startsWith("\n\n")) field.setSelectionRange(0, 0);
  }, [initial]);

  function send() {
    const entries = [draft.to, draft.cc, draft.bcc].flatMap((value) =>
      value
        .split(split)
        .map((s) => s.trim())
        .filter(Boolean),
    );
    setSheet(
      draft.to.split(split).some((value) => value.trim()) &&
        entries.length &&
        entries.every((value) => email.test(value))
        ? "send"
        : "invalid",
    );
  }

  function recipient(key: Address) {
    const value = draft[key];
    const query = value.split(split).at(-1)!.trim().toLowerCase();
    const matches =
      address === key && (showAll || (query && !email.test(query)))
        ? [...contacts].filter(
            ([mail, name]) =>
              showAll || (name + " " + mail).toLowerCase().includes(query),
          )
        : [];
    const next =
      key === "to" && expanded ? "cc" : key === "cc" ? "bcc" : "subject";
    function choose(mail: string) {
      const entries = value.split(split).map((s) => s.trim());
      if (!email.test(entries.at(-1)!)) entries.pop();
      onChange({
        ...draft,
        [key]: [...new Set([...entries, mail])].filter(Boolean).join(", "),
      });
      setAddress(undefined);
      setShowAll(false);
      fields.current
        ?.querySelector<HTMLInputElement>('[name="' + next + '"]')
        ?.focus();
    }
    return (
      <div
        className={styles.address}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setAddress(undefined);
            setShowAll(false);
          }
        }}
      >
        <div className={styles.field}>
          <label htmlFor={"mail-" + key}>{labels[key]}:</label>
          <input
            id={"mail-" + key}
            name={key}
            aria-label={labels[key]}
            inputMode="email"
            enterKeyHint="next"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            onFocus={() => setAddress(key)}
            onChange={(event) => {
              setAddress(key);
              setShowAll(false);
              onChange({ ...draft, [key]: event.target.value });
            }}
            onKeyDown={(event) => {
              if (
                event.key !== "Enter" ||
                event.nativeEvent.isComposing ||
                event.metaKey ||
                event.ctrlKey
              )
                return;
              event.preventDefault();
              if (matches[0]) choose(matches[0][0]);
              else
                fields.current
                  ?.querySelector<HTMLInputElement>('[name="' + next + '"]')
                  ?.focus();
            }}
          />
          <button
            aria-label={"Add " + labels[key] + " recipient"}
            onClick={() => {
              setShowAll(address !== key || !showAll);
              setAddress(key);
            }}
          >
            <PhoneGlyph name="plus.circle" size={23} />
          </button>
        </div>
        {!!matches.length && (
          <div className={styles.suggestions}>
            {matches.map(([mail, name]) => (
              <button
                key={mail}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(mail)}
              >
                <span
                  className={styles.avatar}
                  data-daniel={name === "Daniel Boyle"}
                >
                  {name === "Daniel Boyle" ? "" : name.charAt(0)}
                </span>
                <span>
                  {name}
                  <small>{mail}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const handoff =
    contactEmail &&
    draft.to.trim() === contactEmail &&
    !draft.cc &&
    !draft.bcc &&
    !draft.photos.length;
  return (
    <div className={styles.cover}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="New Message"
        className={styles.compose}
        inert={!!sheet}
        aria-hidden={!!sheet}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            send();
          }
        }}
      >
        <div className={styles.bar}>
          <button
            onClick={() => (isBlank(draft) ? onFinish() : setSheet("cancel"))}
          >
            Cancel
          </button>
          <strong>{draft.subject || "New Message"}</strong>
          <button
            className={styles.send}
            aria-label="Send"
            disabled={!draft.to.trim()}
            onClick={send}
          >
            <PhoneGlyph name="arrow.up.circle.fill" size={31} />
          </button>
        </div>
        <div
          className={styles.fields}
          ref={fields}
          onFocusCapture={(event) => {
            const name = event.target.getAttribute("name");
            if (name) setFocused(name);
          }}
        >
          {recipient("to")}
          {expanded ? (
            <>
              {recipient("cc")}
              {recipient("bcc")}
              <div className={styles.field}>From: {guestAddress}</div>
            </>
          ) : (
            <button className={styles.field} onClick={() => expand(true)}>
              Cc/Bcc, From: {guestAddress}
            </button>
          )}
          <label className={styles.field}>
            Subject:
            <input
              name="subject"
              aria-label="Subject"
              autoComplete="off"
              enterKeyHint="next"
              value={draft.subject}
              onChange={(event) =>
                onChange({ ...draft, subject: event.target.value })
              }
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.nativeEvent.isComposing &&
                  !event.ctrlKey &&
                  !event.metaKey
                ) {
                  event.preventDefault();
                  fields.current?.querySelector("textarea")?.focus();
                }
              }}
            />
          </label>
          {!!draft.photos.length && (
            <div className={styles.attached}>
              <Attachments
                photos={draft.photos}
                remove={(src) =>
                  onChange({
                    ...draft,
                    photos: draft.photos.filter((s) => s !== src),
                  })
                }
              />
            </div>
          )}
          <textarea
            name="body"
            aria-label="Message body"
            value={draft.body}
            onChange={(event) =>
              onChange({ ...draft, body: event.target.value })
            }
          />
        </div>
        <div
          className={styles.composeTools}
          onPointerDown={(event) => event.preventDefault()}
        >
          <button aria-label="Attach photos" onClick={() => setSheet("photos")}>
            <PhoneGlyph name="photo" size={24} />
          </button>
          <button
            aria-label="Previous field"
            disabled={focused === "to"}
            onClick={() => moveFocus(-1)}
          >
            <PhoneGlyph name="chevron.up" size={20} />
          </button>
          <button
            aria-label="Next field"
            disabled={focused === "body"}
            onClick={() => moveFocus(1)}
          >
            <PhoneGlyph name="chevron.down" size={20} />
          </button>
        </div>
        <PhoneKeyboard />
      </section>
      {sheet === "photos" && (
        <PhotoPicker
          photos={draft.photos}
          onClose={() => setSheet(undefined)}
          onAdd={(photos) => {
            onChange({ ...draft, photos });
            setSheet(undefined);
          }}
        />
      )}
      {sheet === "cancel" && (
        <MailActions
          title="Keep this message?"
          onClose={() => setSheet(undefined)}
        >
          <button className={styles.destructive} onClick={() => onFinish()}>
            Delete Draft
          </button>
          <button onClick={() => onFinish("Drafts")}>Save Draft</button>
        </MailActions>
      )}
      {sheet === "send" && (
        <MailActions
          title="Saving to Sent keeps a copy in this tab. It won’t deliver an email."
          onClose={() => setSheet(undefined)}
        >
          <button onClick={() => onFinish("Sent")}>Save to Sent</button>
          {handoff && (
            <a
              href={
                "mailto:" +
                encodeURIComponent(contactEmail).replace("%40", "@") +
                "?subject=" +
                encodeURIComponent(draft.subject) +
                "&body=" +
                encodeURIComponent(draft.body)
              }
              onClick={() => setSheet(undefined)}
            >
              Open in Mail App
            </a>
          )}
        </MailActions>
      )}
      {sheet === "invalid" && (
        <MailActions
          title="Check the email addresses and try again."
          onClose={() => setSheet(undefined)}
        />
      )}
    </div>
  );
}
