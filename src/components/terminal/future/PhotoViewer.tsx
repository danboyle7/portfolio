import { useLayoutEffect, useRef, useState } from "react";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneIcon } from "./DesktopIcons";
import type { PhoneControls } from "./phone";
import type { PhonePhoto } from "./phoneLibrary";
import styles from "./PhonePhotos.module.css";

interface ViewerProps {
  controls: PhoneControls;
  photos: PhonePhoto[];
  photo: PhonePhoto;
  onOpen: (id: string) => void;
  onMail: () => void;
  favorite: boolean;
  onFavorite: () => void;
  hidden: boolean;
  onHide: () => void;
  onTrash: () => void;
  deleted: boolean;
  confirming: boolean;
}

export function PhotoViewer({
  controls,
  photos,
  photo,
  onOpen,
  onMail,
  favorite,
  onFavorite,
  hidden,
  onHide,
  onTrash,
  deleted,
  confirming,
}: ViewerProps) {
  const [panel, setPanel] = useState<"info" | "actions" | "share">();
  const [immersive, setImmersive] = useState(false);
  const [zoom, setZoom] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; pointer: number }>(null);
  const i = photos.indexOf(photo);
  const date = new Date(photo.taken);
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
  const label = date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const file = (photo.film ? "CHRONOS_147_" : "IMG_") + photo.id + ".webp";
  const state = controls.state;
  const snapshot = state.getSnapshot();
  const wallpaper =
    photo.id === "desk" ? snapshot.photo : snapshot.wallpaper === photo.src;
  const info = panel === "info";

  useLayoutEffect(() => {
    const tape = strip.current;
    const frame = tape?.querySelector<HTMLElement>('[aria-current="true"]');
    if (tape && frame)
      tape.scrollLeft =
        frame.offsetLeft - (tape.clientWidth - frame.offsetWidth) / 2;
    viewer.current?.focus({ preventScroll: true });
  }, [photo, immersive, info]);

  function move(next: number) {
    const picture = photos[next];
    if (!picture) return;
    setZoom(false);
    onOpen(picture.id);
  }

  return (
    <div
      ref={viewer}
      role="dialog"
      aria-label="Photo viewer"
      className={styles.viewer}
      tabIndex={-1}
      data-clean={immersive}
      data-info={info}
      inert={confirming}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(i + 1);
        if (event.key === "ArrowLeft") move(i - 1);
      }}
    >
      <header>
        <button aria-label="Back to photos" onClick={() => onOpen("")}>
          <PhoneGlyph name="chevron.left" size={20} />
        </button>
        <div>
          <strong>{photo.place}</strong>
          <small>
            {label} · {time}
          </small>
        </div>
        <button aria-label="More" onClick={() => setPanel("actions")}>
          <PhoneGlyph name="ellipsis" size={21} />
        </button>
      </header>
      <button
        className={styles.stage}
        aria-label={photo.caption}
        onPointerDown={(event) => {
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            pointer: event.pointerId,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const point = drag.current;
          if (point?.pointer !== event.pointerId) return;
          const el = event.currentTarget;
          const rect = el.getBoundingClientRect();
          if (zoom) {
            el.style.setProperty(
              "--origin",
              ((event.clientX - rect.left) / rect.width) * 100 +
                "% " +
                ((event.clientY - rect.top) / rect.height) * 100 +
                "%",
            );
          } else {
            el.style.setProperty(
              "--offset",
              ((event.clientX - point.x) / rect.width) * 100 + "%",
            );
          }
        }}
        onPointerCancel={(event) => {
          drag.current = null;
          event.currentTarget.style.removeProperty("--offset");
        }}
        onPointerUp={(event) => {
          const point = drag.current;
          if (point?.pointer !== event.pointerId) return;
          drag.current = null;
          const el = event.currentTarget;
          el.style.removeProperty("--offset");
          const dx = event.clientX - point.x,
            dy = event.clientY - point.y;
          if (Math.hypot(dx, dy) < 8) {
            if (info) setPanel(undefined);
            else if (zoom) {
              setZoom(false);
              setImmersive(false);
            } else setImmersive(!immersive);
          } else if (!zoom) {
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 24)
              move(i + Math.sign(-dx));
            else if (dy < -35) {
              setImmersive(false);
              setPanel("info");
            } else if (dy > 45) {
              if (info) setPanel(undefined);
              else onOpen("");
            }
          }
        }}
        onDoubleClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          event.currentTarget.style.setProperty(
            "--origin",
            ((event.clientX - rect.left) / rect.width) * 100 +
              "% " +
              ((event.clientY - rect.top) / rect.height) * 100 +
              "%",
          );
          setZoom(true);
          setImmersive(true);
          setPanel(undefined);
        }}
        onClick={(event) => {
          if (event.detail === 0) setImmersive(!immersive);
        }}
      >
        {(zoom ? [photo] : photos.slice(Math.max(0, i - 1), i + 2)).map(
          (item) => (
            <span
              role="img"
              aria-label={item.caption}
              key={item.id}
              style={{
                backgroundImage: 'url("' + item.src + '")',
                translate: `calc(${(photos.indexOf(item) - i) * 100}% + var(--offset, 0px)) 0`,
                transform: zoom ? "scale(2.4)" : "none",
              }}
            />
          ),
        )}
      </button>
      {info ? (
        <div className={styles.info}>
          <p>{photo.caption}</p>
          <strong>
            {label} at {time}
          </strong>
          <small>{file}</small>
          <div>
            <b>
              {photo.film
                ? "35 mm film scan"
                : photo.id === "desk"
                  ? "1992 workstation"
                  : photo.place}
            </b>
            {photo.film && (
              <span>CHRONOS · Roll 147 · Frame {photo.id.slice(-1)} of 6</span>
            )}
            {photo.source && (
              <a href={photo.source} target="_blank" rel="noreferrer">
                Photo by {photo.credit} on Unsplash ↗
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.strip} ref={strip}>
          {photos.map((picture, index) => (
            <button
              key={picture.id}
              aria-label={"Photo " + (index + 1) + " of " + photos.length}
              aria-current={photo === picture}
              onClick={() => move(index)}
              style={{ backgroundImage: 'url("' + picture.thumb + '")' }}
            />
          ))}
        </div>
      )}
      <nav className={styles.viewTools} aria-label="Photo actions">
        <button aria-label="Share" onClick={() => setPanel("share")}>
          <PhoneGlyph name="square.and.arrow.up" size={23} />
        </button>
        <div>
          <button
            aria-label={favorite ? "Remove from Favorites" : "Add to Favorites"}
            onClick={onFavorite}
            aria-pressed={favorite}
          >
            <PhoneGlyph name={favorite ? "heart.fill" : "heart"} size={23} />
          </button>
          <button
            aria-label="Photo information"
            aria-pressed={info}
            onClick={() => {
              setPanel(info ? undefined : "info");
              setZoom(false);
            }}
          >
            <PhoneGlyph name="info.circle" size={23} />
          </button>
          <button
            aria-label={zoom ? "Zoom Out" : "Zoom In"}
            onClick={() => {
              setPanel(undefined);
              setZoom(!zoom);
            }}
          >
            <PhoneGlyph
              name={zoom ? "minus.magnifyingglass" : "plus.magnifyingglass"}
              size={23}
            />
          </button>
        </div>
        <button aria-label={deleted ? "Recover" : "Delete"} onClick={onTrash}>
          <PhoneGlyph
            name={deleted ? "arrow.uturn.backward" : "trash"}
            size={22}
          />
        </button>
      </nav>
      {(panel === "actions" || panel === "share") && (
        <div
          className={styles.overlay}
          data-panel={panel}
          onClick={() => setPanel(undefined)}
        >
          <div
            className={styles.options}
            role="dialog"
            aria-label={panel === "share" ? "Share photo" : "Photo options"}
          >
            {panel === "share" ? (
              <>
                <div className={styles.preview}>
                  <span
                    style={{ backgroundImage: 'url("' + photo.thumb + '")' }}
                  />
                  <div>
                    <strong>1 Photo Selected</strong>
                    <small>
                      {photo.place} · {label}
                    </small>
                  </div>
                  <button
                    aria-label="Close"
                    onClick={() => setPanel(undefined)}
                  >
                    <PhoneGlyph name="xmark" size={14} />
                  </button>
                </div>
                <button onClick={onMail} className={styles.shareMail}>
                  <PhoneIcon name="mail" />
                  Mail
                </button>
                <a href={photo.src} download={file}>
                  Save Image
                  <PhoneGlyph name="arrow.down.to.line" />
                </a>
              </>
            ) : (
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  setPanel("info");
                }}
              >
                Show Info
                <PhoneGlyph name="info.circle" />
              </button>
            )}
            {!hidden && !deleted && (
              <button
                onClick={() => {
                  if (photo.id === "desk") state.togglePhoto();
                  else state.setWallpaper(wallpaper ? "" : photo.src);
                }}
              >
                {wallpaper ? "Restore original wallpaper" : "Use as Wallpaper"}
                <PhoneGlyph name="photo" />
              </button>
            )}
            {panel === "actions" && !deleted && (
              <button onClick={onHide}>
                {hidden ? "Unhide" : "Hide"}
                <PhoneGlyph name={hidden ? "lock.open.fill" : "eye.slash"} />
              </button>
            )}
            <button onClick={() => setPanel(undefined)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
