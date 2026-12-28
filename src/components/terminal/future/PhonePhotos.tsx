import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import type { PhoneControls } from "./phone";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneKeyboard } from "./PhoneKeyboard";
import {
  allPhotos,
  readAlbums,
  visiblePhotos,
  saveAlbums,
  type Albums,
  type PhonePhoto,
} from "./phoneLibrary";
import { PhotoViewer } from "./PhotoViewer";
import styles from "./PhonePhotos.module.css";

type Tab = "Library" | "Collections" | "Search";
type Icon = ComponentProps<typeof PhoneGlyph>["name"];
const tabs: [Tab, Icon][] = [
  ["Library", "photo.fill.on.rectangle.fill"],
  ["Collections", "square.grid.2x2.fill"],
];
const trips = ["Outer Banks", "Norfolk", "Shenandoah", "Blue Ridge Parkway"];
const taken = (photo: PhonePhoto) => new Date(photo.taken);
const albumName = (photo: PhonePhoto, byYear: boolean) =>
  taken(photo).toLocaleDateString("en-US", {
    year: "numeric",
    month: byYear ? undefined : "long",
  });
const tile = (photo: PhonePhoto | undefined, full = false) => ({
  backgroundImage: photo
    ? 'url("' + (full ? photo.src : photo.thumb) + '")'
    : undefined,
});

function Collections({
  albums,
  library,
  open,
}: {
  albums: Albums;
  library: PhonePhoto[];
  open: (name: string) => void;
}) {
  const favorites = library.filter((p) => albums.favorites.includes(p.id));
  const groups: [string, Icon, PhonePhoto[]][] = [
    ["Favorites", "heart.fill", favorites],
    ["Recently Saved", "arrow.down.to.line", library.slice(-6)],
    [
      "Trips",
      "globe.americas.fill",
      library.filter((p) => trips.includes(p.place)),
    ],
  ];
  return (
    <>
      <h2>Pinned</h2>
      <div className={styles.pinned}>
        {groups.map(([name, icon, photos]) => (
          <button key={name} onClick={() => open(name)}>
            <span style={tile(photos.at(-1))}>
              <PhoneGlyph name={icon} size={22} />
            </span>
            {name}
          </button>
        ))}
      </div>
      <h2>Albums</h2>
      <div className={styles.albums}>
        {trips.map((name) => {
          const photos = library.filter((p) => p.place === name);
          if (!photos.length) return null;
          return (
            <button key={name} onClick={() => open(name)}>
              <span style={tile(photos.at(-1))} />
              {name}
              <small>{photos.length}</small>
            </button>
          );
        })}
      </div>
      <h2>Utilities</h2>
      <div className={styles.utilities}>
        {(["Hidden", "Recently Deleted"] as const).map((name) => (
          <button key={name} onClick={() => open(name)}>
            <PhoneGlyph
              name={name === "Hidden" ? "eye.slash" : "trash"}
              size={21}
            />
            {name}
            {name === "Recently Deleted" && (
              <small>{albums.deleted.length || ""}</small>
            )}
            <PhoneGlyph name="chevron.right" size={14} />
          </button>
        ))}
      </div>
    </>
  );
}

function Periods({
  photos,
  span,
  open,
}: {
  photos: PhonePhoto[];
  span: "Years" | "Months";
  open: (photo: PhonePhoto) => void;
}) {
  const covers = new Map<string, PhonePhoto>();
  for (const photo of photos)
    covers.set(albumName(photo, span === "Years"), photo);
  return (
    <div className={styles.periods}>
      {Array.from(covers, ([name, photo]) => (
        <button
          key={name}
          data-id={photo.id}
          onClick={() => open(photo)}
          style={tile(photo, true)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function PhonePhotos({
  controls,
  onMail,
}: {
  controls: PhoneControls;
  onMail: (photos: string[]) => void;
}) {
  const [tab, setTab] = useState<Tab>("Library");
  const [album, setAlbum] = useState("");
  const [albums, setAlbums] = useState(readAlbums);
  const [id, setId] = useState("");
  const [selection, setSelection] = useState<string[]>();
  const [query, setQuery] = useState("");
  const [columns, setColumns] = useState(3);
  const [reverse, setReverse] = useState(false);
  const [period, setPeriod] = useState<"Years" | "Months" | "All">("All");
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const target = useRef("");
  const library = visiblePhotos(albums);
  const deleted = album === "Recently Deleted";
  const secret = album === "Hidden";
  const browsing = tab === "Collections" && !album;
  const search = tab === "Search";
  const home = tab === "Library";
  const normal = !menu && !confirm && !id;
  const isGrid = !browsing && (!home || period === "All");
  const photos = (() => {
    if (secret)
      return allPhotos.filter(
        (p) => albums.hidden.includes(p.id) && !albums.deleted.includes(p.id),
      );
    if (deleted) return allPhotos.filter((p) => albums.deleted.includes(p.id));
    if (album === "Favorites")
      return library.filter((p) => albums.favorites.includes(p.id));
    if (album === "Recently Saved") return library.slice(-6);
    if (album === "Trips")
      return library.filter((p) => trips.includes(p.place));
    if (album) return library.filter((p) => p.place === album);
    if (search)
      return library.filter((p) =>
        [p.caption, p.place, albumName(p, false), p.taken].some((t) =>
          t.toLowerCase().includes(query.trim().toLowerCase()),
        ),
      );
    return reverse ? library.slice().reverse() : library;
  })();
  const current = photos.find((p) => p.id === id);
  const chosen = selection ?? (current ? [current.id] : []);
  const liked =
    chosen.length > 0 && chosen.every((key) => albums.favorites.includes(key));

  // The library opens at its newest end. Returning from a photo keeps the
  // exact scroll position, including when viewing a search result or album.
  useLayoutEffect(() => {
    const container = scroll.current;
    if (!container || !home) return;
    if (target.current) {
      const item = container.querySelector<HTMLElement>(
        '[data-id="' + target.current + '"]',
      );
      if (item)
        container.scrollTop =
          item.offsetTop -
          container.offsetTop -
          (container.clientHeight - item.offsetHeight) / 2;
      target.current = "";
    } else container.scrollTop = reverse ? 0 : container.scrollHeight;
  }, [home, period, reverse, columns]);

  function navigate(next: Tab, name = "") {
    setTab(next);
    setAlbum(name);
    setMenu(false);
    setSelection(undefined);
    setQuery("");
    setPeriod("All");
  }
  function change(collection: keyof Albums) {
    const entries = new Set(albums[collection]);
    const remove = chosen.every((key) => entries.has(key));
    for (const key of chosen) {
      if (remove) entries.delete(key);
      else entries.add(key);
    }
    const next = { ...albums, [collection]: [...entries] };
    setAlbums(next);
    saveAlbums(next);
    if (!remove && collection !== "favorites") {
      const { wallpaper } = controls.state.getSnapshot();
      if (photos.some((p) => p.src === wallpaper && chosen.includes(p.id)))
        controls.state.setWallpaper("");
    }
    if (collection !== "favorites" || album === "Favorites") setId("");
    setSelection(undefined);
    setConfirm(false);
  }
  function pick(key: string) {
    if (!selection) {
      setId(key);
      return;
    }
    setSelection(
      selection.includes(key)
        ? selection.filter((value) => value !== key)
        : [...selection, key],
    );
  }
  function trash() {
    if (deleted) change("deleted");
    else setConfirm(true);
  }
  const controlsRow = (
    <nav className={styles.actions} aria-label="Selection">
      {!deleted && (
        <>
          <button
            disabled={!chosen.length}
            onClick={() =>
              onMail(
                photos.filter((p) => chosen.includes(p.id)).map((p) => p.src),
              )
            }
            aria-label="Mail"
          >
            <PhoneGlyph name="envelope" size={23} />
          </button>
          <button
            disabled={!chosen.length}
            onClick={() => change("favorites")}
            aria-label={liked ? "Remove from Favorites" : "Add to Favorites"}
          >
            <PhoneGlyph name={liked ? "heart.fill" : "heart"} size={23} />
          </button>
          <button disabled={!chosen.length} onClick={() => change("hidden")}>
            <PhoneGlyph
              name={secret ? "lock.open.fill" : "eye.slash"}
              size={21}
            />
            {secret ? "Unhide" : "Hide"}
          </button>
        </>
      )}
      <button
        disabled={!chosen.length}
        onClick={trash}
        aria-label={deleted ? "Recover" : "Delete"}
      >
        {deleted && "Recover"}
        <PhoneGlyph
          name={deleted ? "arrow.uturn.backward" : "trash"}
          size={22}
        />
      </button>
    </nav>
  );
  return (
    <section
      className={styles.photos}
      aria-label="Photos"
      data-viewing-photo={!!current}
    >
      <div className={styles.page} inert={!normal}>
        <header>
          {album && (
            <button
              aria-label="Back to Collections"
              onClick={() => navigate("Collections")}
            >
              <PhoneGlyph name="chevron.left" size={19} />
            </button>
          )}
          <h1>
            {selection
              ? selection.length
                ? selection.length + " Selected"
                : "Select Items"
              : album || tab}
          </h1>
          {isGrid && !search && (
            <button
              className={styles.select}
              onClick={() => setSelection(selection ? undefined : [])}
            >
              {selection ? "Cancel" : "Select"}
            </button>
          )}
          {browsing && (
            <button
              aria-label="Search Photos"
              onClick={() => navigate("Search")}
            >
              <PhoneGlyph name="magnifyingglass" size={21} />
            </button>
          )}
          {search && (
            <button
              aria-label="Close Search"
              onClick={() => navigate("Library")}
            >
              <PhoneGlyph name="xmark" size={16} />
            </button>
          )}
        </header>
        {search && (
          <label className={styles.search}>
            <PhoneGlyph name="magnifyingglass" size={19} />
            <input
              type="search"
              autoFocus
              placeholder="Photos, Places, Dates"
              aria-label="Search Photos"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <div
          className={styles.scroll}
          key={album || tab}
          ref={scroll}
          data-collections={browsing}
        >
          {browsing ? (
            <Collections
              albums={albums}
              library={library}
              open={(name) => navigate("Collections", name)}
            />
          ) : !photos.length ? (
            <div className={styles.empty}>
              {search ? "No Results" : "No Photos"}
            </div>
          ) : home && period !== "All" ? (
            <Periods
              span={period}
              photos={photos}
              open={(p) => {
                target.current = p.id;
                setPeriod(period === "Years" ? "Months" : "All");
              }}
            />
          ) : (
            <>
              <div
                className={styles.grid}
                style={{ gridTemplateColumns: "repeat(" + columns + ",1fr)" }}
              >
                {photos.map((photo) => (
                  <button
                    data-id={photo.id}
                    key={photo.id}
                    style={tile(photo)}
                    onClick={() => pick(photo.id)}
                    aria-label={photo.caption}
                    aria-pressed={selection?.includes(photo.id)}
                  >
                    {albums.favorites.includes(photo.id) && (
                      <PhoneGlyph name="heart.fill" size={14} />
                    )}
                    {selection?.includes(photo.id) && (
                      <i>
                        <PhoneGlyph name="checkmark" size={13} />
                      </i>
                    )}
                  </button>
                ))}
              </div>
              <p className={styles.count}>
                {photos.length} {photos.length === 1 ? "Photo" : "Photos"}
              </p>
            </>
          )}
        </div>
        {selection
          ? controlsRow
          : !album &&
            !search && (
              <nav className={styles.navigation} aria-label="Photos tabs">
                {home && (
                  <button
                    aria-label="Sort and View Options"
                    onClick={() => setMenu(true)}
                  >
                    <PhoneGlyph name="arrow.up.arrow.down" size={21} />
                  </button>
                )}
                <div>
                  {tabs.map(([name, icon]) => (
                    <button
                      key={name}
                      aria-current={tab === name ? "page" : undefined}
                      onClick={() => navigate(name)}
                    >
                      <PhoneGlyph name={icon} size={23} />
                      {name}
                    </button>
                  ))}
                </div>
                <button aria-label="Search" onClick={() => navigate("Search")}>
                  <PhoneGlyph name="magnifyingglass" size={22} />
                </button>
              </nav>
            )}
        {search && <PhoneKeyboard />}
      </div>
      {menu && (
        <div className={styles.overlay} onClick={() => setMenu(false)}>
          <div
            role="dialog"
            aria-label="View Options"
            className={styles.options}
          >
            {(["Years", "Months", "All"] as const).map((name) => (
              <button key={name} onClick={() => setPeriod(name)}>
                {name}
                {period === name && <PhoneGlyph name="checkmark" />}
              </button>
            ))}
            <button onClick={() => setReverse(!reverse)}>
              {reverse ? "Oldest First" : "Newest First"}
              <PhoneGlyph name="arrow.up.arrow.down" />
            </button>
            <button
              disabled={columns === 2}
              onClick={() => {
                setPeriod("All");
                setColumns(columns - 1);
              }}
            >
              Zoom In
              <PhoneGlyph name="plus.magnifyingglass" />
            </button>
            <button
              disabled={columns === 5}
              onClick={() => {
                setPeriod("All");
                setColumns(columns + 1);
              }}
            >
              Zoom Out
              <PhoneGlyph name="minus.magnifyingglass" />
            </button>
          </div>
        </div>
      )}
      {current && (
        <PhotoViewer
          controls={controls}
          photos={photos}
          photo={current}
          onOpen={setId}
          onMail={() => onMail([current.src])}
          favorite={liked}
          onFavorite={() => change("favorites")}
          hidden={secret}
          onHide={() => change("hidden")}
          onTrash={trash}
          deleted={deleted}
          confirming={confirm}
        />
      )}
      {confirm && (
        <div className={styles.overlay} onClick={() => setConfirm(false)}>
          <div
            className={styles.confirm}
            role="dialog"
            aria-label="Delete photos"
          >
            <p>These photos will move to Recently Deleted.</p>
            <button onClick={() => change("deleted")}>
              {chosen.length === 1
                ? "Delete Photo"
                : "Delete " + chosen.length + " Photos"}
            </button>
            <button onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}
