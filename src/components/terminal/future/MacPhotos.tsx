import {
  useContext,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type Ref,
} from "react";
import { DesktopIcon } from "./DesktopIcons";
import { MacContext } from "./mac";
import { PhoneGlyph } from "./PhoneGlyph";
import {
  allPhotos,
  readAlbums,
  saveAlbums,
  visiblePhotos,
  type Albums,
  type PhonePhoto,
} from "./phoneLibrary";
import styles from "./MacPhotos.module.css";

export interface MacPhotosHandle {
  find: () => void;
  trash: () => void;
  library: () => void;
  favorites: () => void;
}

interface Props {
  ref?: Ref<MacPhotosHandle>;
  active: boolean;
}

type SymbolName = ComponentProps<typeof PhoneGlyph>["name"];
const locations = [
  "Outer Banks",
  "Norfolk",
  "Shenandoah",
  "Blue Ridge Parkway",
];
const albumArt = (photo: PhonePhoto) => ({
  backgroundImage: 'url("' + photo.thumb + '")',
});
const dateLabel = (photo: PhonePhoto) =>
  new Date(photo.taken).toLocaleDateString("en-US", { dateStyle: "long" });

function Tool({
  name,
  icon,
  onClick,
  disabled,
  pressed,
}: {
  name: string;
  icon: SymbolName;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
}) {
  return (
    <button
      aria-label={name}
      title={name}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
    >
      <PhoneGlyph name={icon} />
    </button>
  );
}

function PhotoInfo({ photo, close }: { photo: PhonePhoto; close: () => void }) {
  return (
    <aside className={styles.info} aria-label="Photo information">
      <button aria-label="Close Info" onClick={close}>
        <PhoneGlyph name="xmark" size={11} />
      </button>
      <strong>{photo.caption}</strong>
      <p>
        {dateLabel(photo)} at{" "}
        {new Date(photo.taken).toLocaleTimeString("en-US")}
      </p>
      <p>{photo.place}</p>
      <hr />
      <p>
        {photo.film
          ? "35 mm film scan"
          : photo.id === "desk"
            ? "1992 workstation"
            : "Camera Roll"}
      </p>
      <small>
        {photo.film ? "CHRONOS_147_" : "IMG_"}
        {photo.id}.webp
      </small>
      {photo.credit && (
        <p>
          Photo by{" "}
          <a href={photo.source} target="_blank" rel="noreferrer">
            {photo.credit}
          </a>
        </p>
      )}
    </aside>
  );
}

export function MacPhotos({ ref, active }: Props) {
  const { phoneState } = useContext(MacContext)!;
  const [albums, setAlbums] = useState(readAlbums);
  const [album, setAlbum] = useState("Library");
  const [query, setQuery] = useState("");
  const [id, setId] = useState("");
  const [viewer, setViewer] = useState(false);
  const [showInfo, setInfo] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [size, setSize] = useState(1);
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const photoId = useId();
  const drag = useRef<{ x: number; y: number } | null>(null);

  const library = visiblePhotos(albums);
  const hidden = album === "Hidden";
  const trash = album === "Recently Deleted";
  const collection = () => {
    if (hidden)
      return allPhotos.filter(
        (p) => albums.hidden.includes(p.id) && !albums.deleted.includes(p.id),
      );
    if (trash) return allPhotos.filter((p) => albums.deleted.includes(p.id));
    if (album === "Favorites")
      return library.filter((p) => albums.favorites.includes(p.id));
    if (album === "Recently Saved") return library.slice(-6);
    if (album === "Library") return library;
    return library.filter((p) => p.place === album);
  };
  const needle = query.trim().toLowerCase();
  const photos = collection()
    .filter(
      (p) =>
        !needle ||
        [p.caption, p.place, dateLabel(p), p.taken].some((text) =>
          text.toLowerCase().includes(needle),
        ),
    )
    .reverse();
  const index = photos.findIndex((p) => p.id === id);
  const photo = photos[index];
  const open = viewer && !!photo;
  const liked = albums.favorites.includes(id);
  const magnification = open ? zoom : size;
  const adjust = open ? setZoom : setSize;

  function select(value = "") {
    setId(value);
    setZoom(1);
    if (!value) {
      setViewer(false);
      setInfo(false);
      setConfirm(false);
    }
  }
  function navigate(name: string) {
    setAlbum(name);
    setQuery("");
    select();
    root.current?.focus({ preventScroll: true });
    if (grid.current) grid.current.scrollTop = 0;
  }
  useImperativeHandle(ref, () => ({
    find: () => {
      navigate("Library");
      search.current?.focus({ preventScroll: true });
      search.current?.select();
    },
    library: () => navigate("Library"),
    favorites: () => navigate("Favorites"),
    trash: () => navigate("Recently Deleted"),
  }));
  useLayoutEffect(() => {
    if (!active || document.activeElement === search.current) return;
    (cancel.current ?? (open ? root.current : grid.current))?.focus({
      preventScroll: true,
    });
  }, [active, confirm, open]);
  useLayoutEffect(() => {
    if (!active || !photo) return;
    if (!open) {
      grid.current?.children[index]?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
      return;
    }
    const frame = stage.current;
    if (frame) {
      frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
      frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
    }
    const tape = strip.current;
    const item = tape?.children[index] as HTMLElement | undefined;
    if (tape && item)
      tape.scrollLeft =
        item.offsetLeft - (tape.clientWidth - item.offsetWidth) / 2;
  }, [active, open, index, photo, zoom, size]);

  function change(key: keyof Albums) {
    if (!photo) return;
    const entries = new Set(albums[key]);
    const remove = entries.has(id);
    if (remove) entries.delete(id);
    else entries.add(id);
    const next = { ...albums, [key]: [...entries] };
    saveAlbums(next);
    setAlbums(next);
    if (
      key !== "favorites" &&
      !remove &&
      phoneState.getSnapshot().wallpaper === photo.src
    )
      phoneState.setWallpaper("");
    if (key !== "favorites" || album === "Favorites") select();
    root.current?.focus({ preventScroll: true });
  }
  function move(next: number) {
    const item = photos[next];
    if (item) select(item.id);
  }
  function back() {
    if (showInfo) setInfo(false);
    else if (open) setViewer(false);
    else if (photo) select();
    else if (query) setQuery("");
    else if (album !== "Library") navigate("Library");
    else return false;
    return true;
  }
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const { key } = event;
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey
    )
      return;
    if (confirm) {
      if (key !== "Escape") return;
      setConfirm(false);
    } else if (event.target === search.current) {
      if (key === "Escape") setQuery("");
      else if (key === "ArrowDown" || key === "Enter") move(0);
      else return;
      root.current?.focus({ preventScroll: true });
    } else if (key === "Escape") {
      if (!back()) return;
    } else if (key.startsWith("Arrow")) {
      const upDown = key === "ArrowUp" || key === "ArrowDown";
      const columns = grid.current
        ? getComputedStyle(grid.current).gridTemplateColumns.split(" ").length
        : 1;
      const step = upDown && !open ? columns : 1;
      const delta = key === "ArrowLeft" || key === "ArrowUp" ? -step : step;
      move(
        index < 0 ? 0 : Math.min(photos.length - 1, Math.max(0, index + delta)),
      );
    } else if (key === "+" || key === "=")
      adjust(Math.min(3, magnification + 1));
    else if (key === "-") adjust(Math.max(open ? 1 : 0, magnification - 1));
    else if (photo && !event.repeat) {
      if (
        (key === "Enter" || key === " ") &&
        !(event.target as Element).closest("button,a")
      )
        setViewer(!open);
      else if (key === "i") setInfo(!showInfo);
      else if (key === "f" && !trash) change("favorites");
      else if ((key === "Backspace" || key === "Delete") && !trash)
        setConfirm(true);
      else return;
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function place(name: string, icon: SymbolName | PhonePhoto) {
    return (
      <button
        key={name}
        aria-current={name === album}
        title={name}
        onClick={() => navigate(name)}
      >
        {typeof icon === "string" ? (
          <PhoneGlyph name={icon} size={17} />
        ) : (
          <i style={albumArt(icon)} />
        )}
        <span>{name}</span>
      </button>
    );
  }
  return (
    <div
      className={styles.photos}
      tabIndex={-1}
      ref={root}
      onKeyDown={handleKeys}
      data-viewing-photo={open}
    >
      <div className={styles.page} inert={confirm}>
        <aside className={styles.sidebar}>
          <div data-window-drag />
          <div>
            {place("Library", "photo.fill.on.rectangle.fill")}
            {place("Favorites", "heart.fill")}
            {place("Recently Saved", "arrow.down.to.line")}
            <h2>Utilities</h2>
            {place("Hidden", "eye.slash")}
            {place("Recently Deleted", "trash")}
            <h2>Albums</h2>
            {locations.map((name) => {
              const cover = library.filter((p) => p.place === name).at(-1);
              return cover && place(name, cover);
            })}
          </div>
        </aside>
        <header data-window-drag>
          {open && (
            <div className={styles.tools}>
              <Tool
                name="Back to photos"
                icon="chevron.left"
                onClick={() => setViewer(false)}
              />
            </div>
          )}
          <div className={styles.label}>
            <strong>{open ? photo.place : album}</strong>
            <span>
              {open
                ? dateLabel(photo)
                : photos.length + (photos.length === 1 ? " Photo" : " Photos")}
            </span>
          </div>
          <div className={styles.tools}>
            <Tool
              name="Zoom Out"
              icon="minus.magnifyingglass"
              onClick={() => adjust(magnification - 1)}
              disabled={magnification === (open ? 1 : 0)}
            />
            <Tool
              name="Zoom In"
              icon="plus.magnifyingglass"
              onClick={() => adjust(magnification + 1)}
              disabled={magnification === 3}
            />
          </div>
          <div className={styles.tools}>
            <Tool
              name="Show Info"
              icon="info.circle"
              disabled={!photo}
              pressed={showInfo}
              onClick={() => setInfo(!showInfo)}
            />
            {trash ? (
              <Tool
                name="Recover"
                icon="arrow.uturn.backward"
                disabled={!photo}
                onClick={() => change("deleted")}
              />
            ) : (
              <>
                <Tool
                  name={liked ? "Remove from Favorites" : "Add to Favorites"}
                  icon={liked ? "heart.fill" : "heart"}
                  disabled={!photo}
                  pressed={liked}
                  onClick={() => change("favorites")}
                />
                <Tool
                  name={hidden ? "Unhide" : "Hide"}
                  icon={hidden ? "lock.open.fill" : "eye.slash"}
                  disabled={!photo}
                  onClick={() => change("hidden")}
                />
                <Tool
                  name="Delete"
                  icon="trash"
                  disabled={!photo}
                  onClick={() => setConfirm(true)}
                />
              </>
            )}
          </div>
          <label className={styles.search} data-filled={!!query}>
            <PhoneGlyph name="magnifyingglass" size={17} />
            <input
              aria-label="Search Photos"
              type="search"
              ref={search}
              value={query}
              placeholder="Search"
              onChange={(e) => {
                setQuery(e.target.value);
                select();
              }}
            />
          </label>
        </header>
        <div className={styles.main}>
          <div
            className={styles.grid}
            data-size={size}
            ref={grid}
            role="listbox"
            inert={open}
            tabIndex={0}
            aria-label={album}
            aria-activedescendant={photo ? photoId + id : undefined}
            onClick={(e) => {
              if (e.target === e.currentTarget) select();
            }}
          >
            {photos.map((item) => (
              <div
                key={item.id}
                id={photoId + item.id}
                role="option"
                aria-label={item.caption}
                title={item.caption}
                aria-selected={item === photo}
                onClick={() => {
                  select(item.id);
                  grid.current?.focus({ preventScroll: true });
                }}
                onDoubleClick={() => setViewer(true)}
                style={albumArt(item)}
              >
                {albums.favorites.includes(item.id) && (
                  <PhoneGlyph name="heart.fill" size={16} />
                )}
              </div>
            ))}
          </div>
          {!photos.length && (
            <div className={styles.empty}>
              <PhoneGlyph
                name={needle ? "magnifyingglass" : trash ? "trash" : "photo"}
                size={38}
              />
              <strong>{needle ? "No Results" : "No Photos"}</strong>
              {trash && !needle && (
                <span>Deleted photos appear here until you recover them.</span>
              )}
            </div>
          )}
          {open && (
            <div className={styles.viewer}>
              <div
                ref={stage}
                className={styles.stage}
                data-zoomed={zoom > 1}
                onPointerDown={(event) => {
                  if (zoom === 1 || event.button || !event.isPrimary) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  drag.current = { x: event.clientX, y: event.clientY };
                }}
                onPointerMove={(event) => {
                  const view = event.currentTarget;
                  if (!drag.current || !view.hasPointerCapture(event.pointerId))
                    return;
                  const rect = view.getBoundingClientRect();
                  view.scrollLeft +=
                    ((drag.current.x - event.clientX) * view.clientWidth) /
                    rect.width;
                  view.scrollTop +=
                    ((drag.current.y - event.clientY) * view.clientHeight) /
                    rect.height;
                  drag.current = { x: event.clientX, y: event.clientY };
                }}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
              >
                <div
                  role="img"
                  aria-label={photo.caption}
                  onDoubleClick={() => setViewer(false)}
                  style={{
                    backgroundImage: 'url("' + photo.src + '")',
                    width: zoom * 100 + "%",
                    height: zoom * 100 + "%",
                  }}
                />
              </div>
              <div className={styles.strip} ref={strip}>
                {photos.map((item, i) => (
                  <button
                    key={item.id}
                    title={item.caption}
                    aria-label={item.caption}
                    aria-current={photo === item}
                    onClick={() => move(i)}
                    style={albumArt(item)}
                  />
                ))}
              </div>
              <button
                className={styles.prev}
                aria-label="Previous photo"
                disabled={index === 0}
                onClick={() => move(index - 1)}
              >
                <PhoneGlyph name="chevron.left" />
              </button>
              <button
                className={styles.next}
                aria-label="Next photo"
                disabled={index + 1 === photos.length}
                onClick={() => move(index + 1)}
              >
                <PhoneGlyph name="chevron.right" />
              </button>
            </div>
          )}
          {showInfo && photo && (
            <PhotoInfo photo={photo} close={() => setInfo(false)} />
          )}
        </div>
      </div>
      {confirm && photo && (
        <div className={styles.shade}>
          <div
            role="alertdialog"
            aria-label="Delete Photo"
            aria-modal
            className={styles.confirm}
          >
            <DesktopIcon name="photos" />
            <strong>Delete this photo?</strong>
            <p>
              You can recover it from Recently Deleted on this Mac or iPhone.
            </p>
            <div>
              <button ref={cancel} onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button onClick={() => change("deleted")}>Delete Photo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
