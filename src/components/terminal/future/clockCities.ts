// Use the browser's time zone database, including its local daylight saving
// rules. Add common cities that share another city's IANA identifier.
const aliases: Record<string, string> = {
  Boston: "America/New_York",
  "Buenos Aires": "America/Argentina/Buenos_Aires",
  "Cape Town": "Africa/Johannesburg",
  Dallas: "America/Chicago",
  Delhi: "Asia/Kolkata",
  Dubai: "Asia/Dubai",
  Houston: "America/Chicago",
  Kyiv: "Europe/Kyiv",
  "Las Vegas": "America/Los_Angeles",
  Miami: "America/New_York",
  Mumbai: "Asia/Kolkata",
  "New Delhi": "Asia/Kolkata",
  Paris: "Europe/Paris",
  Philadelphia: "America/New_York",
  "San Francisco": "America/Los_Angeles",
  Seattle: "America/Los_Angeles",
  "Washington, D.C.": "America/New_York",
};

export function cityName(zone: string) {
  return zone.slice(zone.lastIndexOf("/") + 1).replaceAll("_", " ");
}

export function choices() {
  const names = new Map<string, string>();
  const zones = Intl.supportedValuesOf?.("timeZone") ?? [
    "America/New_York",
    "America/Los_Angeles",
    "Europe/London",
    "Asia/Tokyo",
    "Australia/Sydney",
  ];
  for (const zone of zones) {
    if (zone.includes("/")) names.set(cityName(zone), zone);
  }
  for (const name of Object.keys(aliases)) {
    if (!names.has(name)) names.set(name, name);
  }
  return [...names.values()].sort((a, b) =>
    cityName(a).localeCompare(cityName(b)),
  );
}

export function wallClock(zone: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: aliases[zone] ?? zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

export function cityTime(formatter: Intl.DateTimeFormat, now: Date) {
  const parts = formatter.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  const hour = get("hour"),
    minute = get("minute");
  // Compare calendar dates without letting the local time zone shift either midnight.
  const day = Date.UTC(get("year"), get("month") - 1, get("day"));
  const local = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const difference = (day - local) / 86400000;
  const delta =
    difference * 1440 +
    (hour - now.getHours()) * 60 +
    minute -
    now.getMinutes();
  const date =
    difference === -1
      ? "Yesterday"
      : difference === 1
        ? "Tomorrow"
        : difference
          ? difference < 0
            ? "Two days ago"
            : "In two days"
          : "Today";
  const offset = delta
    ? ", " +
      (delta > 0 ? "+" : "−") +
      Math.abs(delta / 60) +
      (Math.abs(delta) === 60 ? "HR" : "HRS")
    : "";
  return { hour, minute, relative: date + offset };
}
