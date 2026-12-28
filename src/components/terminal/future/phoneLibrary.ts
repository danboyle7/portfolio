import memory from "../scene/1992.webp";

export interface PhonePhoto {
  id: string;
  src: string;
  thumb: string;
  caption: string;
  place: string;
  taken: string;
  film?: boolean;
  credit?: string;
  source?: string;
}

function photo(
  id: string,
  taken: string,
  place: string,
  caption: string,
  credit: string,
  source: string,
): PhonePhoto {
  const path = "/images/camera-roll/" + id;
  return {
    id,
    taken,
    place,
    caption,
    credit,
    source: "https://unsplash.com/photos/" + source,
    src: path + ".webp",
    thumb: path + "-thumb.webp",
  };
}

// Dates and captions belong to the fictional camera roll. The info sheet
// credits the original photographer separately from the in-story metadata.
export const phoneLibrary: PhonePhoto[] = [
  {
    id: "desk",
    taken: "1992-11-08T21:14:07",
    place: "Study",
    caption: "The old workstation",
    src: memory.src,
    thumb: memory.src,
  },
  photo(
    "wires",
    "2024-12-15T03:40:01",
    "Workshop",
    "Tracing the serial connection",
    "Nicolas Thomas",
    "3GZi6OpSDcY",
  ),
  photo(
    "repairs",
    "2024-12-15T03:46:10",
    "Workshop",
    "One loose connector",
    "Clint Bustrillos",
    "K7OUs6y_cm8",
  ),
  photo(
    "strings",
    "2025-01-09T19:12:00",
    "Home",
    "Two picks and six strings",
    "SHAN LU",
    "VI2SJZXD7hw",
  ),
  photo(
    "skyline",
    "2025-03-18T18:57:09",
    "New York",
    "Manhattan at dusk",
    "Timo Wagner",
    "fT6-YkB0nfg",
  ),
  photo(
    "rain",
    "2025-03-18T20:24:37",
    "Downtown",
    "Neon in the rain",
    "Juan Felipe",
    "Kk8mEQAoIpI",
  ),
  photo(
    "blue-hour",
    "2025-10-15T07:12:52",
    "Blue Ridge Parkway",
    "First light above the fog",
    "Maddox Furlong",
    "Z_J6gje5ULk",
  ),
  photo(
    "leaves",
    "2025-10-15T09:25:55",
    "Blue Ridge Parkway",
    "October colors",
    "Karthik Sreenivas",
    "aLMpxpG1wL0",
  ),
  photo(
    "coffee",
    "2026-04-09T09:37:00",
    "Home",
    "First iced coffee of spring",
    "Winston Chen",
    "nIZl9PuwMXk",
  ),
  photo(
    "studio",
    "2026-04-09T12:14:31",
    "Home",
    "Afternoon practice",
    "Martin Rajdl",
    "Olg60_RTPc8",
  ),
  photo(
    "overlook",
    "2026-05-17T10:11:23",
    "Shenandoah",
    "View from the trail",
    "Patricia Kanashiro",
    "dE4JCPWYCUo",
  ),
  photo(
    "trail-buddy",
    "2026-05-17T11:52:22",
    "Hiking trail",
    "A very good dog",
    "Shay",
    "QQC-oLEYMDo",
  ),
  photo(
    "falls",
    "2026-05-17T14:24:02",
    "Shenandoah",
    "Waterfall below the trail",
    "Amanda Kevin",
    "klyLNJveUtg",
  ),
  photo(
    "ridge",
    "2026-05-17T19:58:11",
    "Shenandoah",
    "Sunset at the overlook",
    "lorimcm",
    "5rodOJCglvI",
  ),
  photo(
    "tugboat",
    "2026-06-07T17:05:37",
    "Norfolk",
    "Tug on the river",
    "Stephen Walker",
    "mAD2A-deAb8",
  ),
  photo(
    "sail",
    "2026-06-07T20:09:21",
    "Norfolk",
    "Last sail of the evening",
    "Nathaniel Villaire",
    "-paitmKVHco",
  ),
  photo(
    "waterside",
    "2026-06-07T21:25:44",
    "Norfolk",
    "Waterside after dark",
    "Derek Lamar",
    "L926j7xSjos",
  ),
  photo(
    "tide",
    "2026-09-19T06:25:38",
    "Outer Banks",
    "First light on the Atlantic",
    "Jason Pischke",
    "R9zX4JQe_2U",
  ),
  photo(
    "beacon",
    "2026-09-19T07:15:23",
    "Outer Banks",
    "The lighthouse",
    "Kyle Calhoun",
    "H_hIPk8K6IE",
  ),
  photo(
    "wild-horses",
    "2026-09-19T11:52:03",
    "Outer Banks",
    "Wild horses on the beach",
    "Bonnie Kittle",
    "Hf2__VycOUQ",
  ),
  photo(
    "surf",
    "2026-09-19T13:45:11",
    "Atlantic Ocean",
    "Looking down on the surf",
    "Shifaaz shamoon",
    "sLAk1guBG90",
  ),
  photo(
    "marina",
    "2026-09-19T17:34:17",
    "Outer Banks",
    "Back at the marina",
    "Gene Gallin",
    "ofFKhoDAlfg",
  ),
  photo(
    "dunes",
    "2026-09-19T18:46:52",
    "Outer Banks",
    "The walk through the dunes",
    "Jason Pischke",
    "Ui6eQfXdVCI",
  ),
  photo(
    "afterglow",
    "2026-09-19T19:08:23",
    "Outer Banks",
    "One last wave",
    "Jason Pischke",
    "rxl6s82QntU",
  ),
];

export const negatives: PhonePhoto[] = [
  ["17:16:42", "Parts on the bench. Daniel brought the lamp."],
  ["18:31:21", "The copper winding, take two."],
  ["19:05:17", "Last wire on the serial port."],
  ["20:42:51", "First power. The monitor started humming."],
  ["21:14:00", "Test 147. Put the watch on the keyboard."],
  ["21:14:03", "Three seconds later. I can still hear it."],
].map(([time, caption], i) => {
  const id = "roll-" + (i + 1);
  const src = "/images/chronos/" + id + ".webp";
  return {
    id,
    src,
    thumb: src,
    caption: caption!,
    place: "Workshop",
    taken: "1992-11-08T" + time,
    film: true,
  };
});

export const allPhotos = [...phoneLibrary, ...negatives].sort((a, b) =>
  a.taken.localeCompare(b.taken),
);
export type Albums = {
  favorites: string[];
  hidden: string[];
  deleted: string[];
};
const key = "iphone.albums";
let memoryAlbums: Albums | undefined;
export function readAlbums(): Albums {
  if (memoryAlbums) return memoryAlbums;
  const defaults = {
    favorites: ["wild-horses", "ridge", "beacon", "sail", "trail-buddy"],
    hidden: negatives.map((p) => p.id),
    deleted: [],
  };
  try {
    const stored = JSON.parse(
      sessionStorage.getItem(key) ?? "null",
    ) as Partial<Albums> | null;
    if (
      stored &&
      Array.isArray(stored.hidden) &&
      Array.isArray(stored.favorites) &&
      Array.isArray(stored.deleted)
    ) {
      return {
        hidden: stored.hidden,
        favorites: stored.favorites,
        deleted: stored.deleted,
      };
    }
  } catch {
    /* Storage can be disabled in private tabs. */
  }
  return defaults;
}

const listeners = new Set<() => void>();

export function subscribeAlbums(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function saveAlbums(albums: Albums) {
  memoryAlbums = albums;
  listeners.forEach((notify) => notify());
  try {
    sessionStorage.setItem(key, JSON.stringify(albums));
  } catch {
    /* Keep edits in memory. */
  }
}

export function visiblePhotos(albums = readAlbums()) {
  return allPhotos.filter(
    (p) => !albums.hidden.includes(p.id) && !albums.deleted.includes(p.id),
  );
}
