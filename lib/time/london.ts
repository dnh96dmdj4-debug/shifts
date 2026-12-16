const LONDON_TIME_ZONE = "Europe/London";

const localFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: LONDON_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const displayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: LONDON_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const offsetFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: LONDON_TIME_ZONE,
  timeZoneName: "shortOffset",
});

function parseLocalInput(value: string): Date | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const valid =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCHours() === hour &&
    date.getUTCMinutes() === minute;

  return valid ? date : null;
}

function londonOffsetMs(at: Date): number {
  const part = offsetFormatter
    .formatToParts(at)
    .find((item) => item.type === "timeZoneName")?.value;

  const match = part?.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) return 0;

  const hours = Number(match[2]);
  const minutes = Number(match[3] ?? 0);
  const total = hours * 60 + minutes;
  return (match[1] === "-" ? -1 : 1) * total * 60 * 1000;
}

export function londonLocalToIso(value: string): string | null {
  const guess = parseLocalInput(value);
  if (!guess) return null;

  let instant = guess.getTime() - londonOffsetMs(guess);
  // Recalculate once in case the first guess lands on the other side of a DST change.
  instant = guess.getTime() - londonOffsetMs(new Date(instant));

  return new Date(instant).toISOString();
}

export function formatLondonInput(iso: string | null | undefined): string {
  if (!iso) return "";

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const parts = localFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function formatLondonDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return displayFormatter.format(date);
}
