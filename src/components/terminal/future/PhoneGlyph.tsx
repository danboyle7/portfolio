import glyphs from "./phone-glyphs.webp";

// Monochrome system symbols in row order, tinted by the surrounding control.
const symbols = [
  "globe.americas.fill",
  "alarm.fill",
  "stopwatch.fill",
  "timer",
  "bell.fill",
  "plus",
  "minus.circle.fill",
  "chevron.right",
  "chevron.left",
  "checkmark",
  "magnifyingglass",
  "play.fill",
  "pause.fill",
  "xmark",
  "repeat",
  "square.and.pencil",
  "line.3.horizontal.decrease.circle",
  "line.3.horizontal.decrease.circle.fill",
  "tray",
  "envelope",
  "envelope.open",
  "envelope.badge",
  "flag",
  "flag.fill",
  "doc",
  "paperplane",
  "trash",
  "arrowshape.turn.up.left",
  "arrowshape.turn.up.right",
  "arrow.up.circle.fill",
  "plus.circle",
  "chevron.up",
  "chevron.down",
  "xmark.circle.fill",
  "checkmark.circle.fill",
  "circle",
  "photo",
  "paperclip",
  "photo.fill.on.rectangle.fill",
  "square.grid.2x2.fill",
  "square.and.arrow.up",
  "heart",
  "heart.fill",
  "info.circle",
  "ellipsis",
  "eye.slash",
  "lock.open.fill",
  "arrow.up.arrow.down",
  "plus.magnifyingglass",
  "minus.magnifyingglass",
  "arrow.uturn.backward",
  "arrow.down.to.line",
  "shift",
  "shift.fill",
  "delete.left",
  "face.smiling",
  "globe",
  "keyboard.chevron.compact.down",
  "capslock.fill",
  "return",
  "space",
  "airplane",
  "wifi",
  "antenna.radiowaves.left.and.right",
  "speaker.wave.3.fill",
  "speaker.fill",
  "sun.min.fill",
  "sun.max.fill",
  "textformat",
  "photo.on.rectangle.angled",
  "moon.fill",
  "flashlight.on.fill",
  "keyboard.fill",
  "questionmark.circle.fill",
  "arrow.uturn.left",
  "folder.fill",
  "person.fill",
  "hourglass",
  "clock.fill",
  "iphone",
  "lock.fill",
] as const;

const columns = 10;
const rows = Math.ceil(symbols.length / columns);

export function PhoneGlyph({
  name,
  size = "1em",
  className,
}: {
  name: (typeof symbols)[number];
  size?: number | string;
  className?: string;
}) {
  const index = symbols.indexOf(name);
  const x = (index % columns) / (columns - 1);
  const y = Math.floor(index / columns) / (rows - 1);
  const mask = `url("${glyphs.src}") ${x * 100}% ${y * 100}% / ${columns * 100}% ${rows * 100}% no-repeat`;
  return (
    <span
      className={className}
      aria-hidden
      style={{
        display: "inline-block",
        flex: "none",
        pointerEvents: "none",
        width: size,
        height: size,
        backgroundColor: "currentColor",
        mask,
        WebkitMask: mask,
      }}
    />
  );
}
