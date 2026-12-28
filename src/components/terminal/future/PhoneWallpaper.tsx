import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import memory from "../scene/1992.webp";
import { PhonePreview } from "./PhonePreview";
import { PhoneIcon } from "./DesktopIcons";
import type { PhoneControls } from "./phone";
import { PhoneGlyph } from "./PhoneGlyph";
import { visiblePhotos } from "./phoneLibrary";
import styles from "./PhoneWallpaper.module.css";

export function PhoneWallpaper({ controls }: { controls: PhoneControls }) {
  const { state } = controls;
  const { photo, wallpaper } = useSyncExternalStore(
    state.subscribe,
    state.getSnapshot,
  );
  const [library] = useState(() =>
    visiblePhotos()
      .reverse()
      .filter((p) => p.id !== "desk"),
  );
  const [picking, setPicking] = useState(false);
  const picker = useId();
  const previews = useRef<HTMLDivElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  const photosButton = useRef<HTMLButtonElement>(null);
  const selected = library.find((p) => p.src === wallpaper);
  useLayoutEffect(() => {
    if (picking) choices.current?.scrollIntoView({ block: "start" });
  }, [picking]);

  function choose(src: string) {
    if (src === memory.src) {
      if (!photo) state.togglePhoto();
    } else state.setWallpaper(src);
    if (picking) {
      setPicking(false);
      if (src && src !== memory.src)
        photosButton.current?.focus({ preventScroll: true });
      previews.current?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <div className={styles.wallpaper}>
      <div className={styles.previews} ref={previews}>
        {["Lock Screen", "Home Screen"].map((title, index) => (
          <figure key={title}>
            <PhonePreview controls={controls} lock={index === 0} />
            <figcaption>{title}</figcaption>
          </figure>
        ))}
      </div>
      <h2 className={styles.heading}>Choose a Wallpaper</h2>
      <div className={styles.choices} ref={choices}>
        <button
          type="button"
          aria-pressed={!photo && !wallpaper}
          onClick={() => choose("")}
        >
          <span className={styles.aurora} />
          Aurora
          {!photo && !wallpaper && <PhoneGlyph name="checkmark" size={21} />}
        </button>
        <button
          type="button"
          aria-pressed={photo}
          onClick={() => choose(memory.src)}
        >
          <span className={styles.desk} />
          1992
          {photo && <PhoneGlyph name="checkmark" size={21} />}
        </button>
        <button
          type="button"
          ref={photosButton}
          aria-label="Photos"
          aria-describedby={selected && picker + "-caption"}
          aria-expanded={picking}
          aria-controls={picker}
          onClick={() => setPicking(!picking)}
        >
          <PhoneIcon name="photos" />
          Photos
          <span
            className={styles.caption}
            id={picker + "-caption"}
            role="status"
          >
            {selected?.caption}
          </span>
          <PhoneGlyph
            name={picking ? "chevron.up" : "chevron.down"}
            size={16}
          />
        </button>
        <div
          id={picker}
          hidden={!picking}
          className={styles.library}
          role="group"
          aria-label="Photo Library"
        >
          {picking &&
            library.map(({ src, thumb, caption }) => (
              <button
                type="button"
                key={src}
                aria-label={caption}
                aria-pressed={src === wallpaper}
                style={{ backgroundImage: `url("${thumb}")` }}
                onClick={() => choose(src)}
              >
                {src === wallpaper && (
                  <span>
                    <PhoneGlyph name="checkmark" size={15} />
                  </span>
                )}
              </button>
            ))}
          {!library.length && <p>No Photos</p>}
        </div>
      </div>
    </div>
  );
}
