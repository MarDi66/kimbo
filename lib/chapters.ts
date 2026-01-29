export type Chapter = {
  start_seconds: number;
  title: string;
};

const TIMESTAMP_PATTERN = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/;

function parseTimestampToSeconds(timestamp: string) {
  const match = timestamp.match(TIMESTAMP_PATTERN);
  if (!match) return null;
  const hours = match[1] ? Number.parseInt(match[1], 10) : 0;
  const minutes = Number.parseInt(match[2], 10);
  const seconds = Number.parseInt(match[3], 10);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    Number.isNaN(seconds)
  ) {
    return null;
  }

  return hours * 3600 + minutes * 60 + seconds;
}

export function parseChaptersFromDescription(description: string | null) {
  if (!description) return [];

  const lines = description
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const chapters: Chapter[] = [];
  const seen = new Set<number>();

  for (const line of lines) {
    const startMatch = line.match(
      /^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—]?\s*(.+)$/i,
    );

    if (startMatch) {
      const seconds = parseTimestampToSeconds(startMatch[1]);
      const title = startMatch[2]?.trim();
      if (seconds !== null && title && !seen.has(seconds)) {
        chapters.push({ start_seconds: seconds, title });
        seen.add(seconds);
      }
      continue;
    }

    const endMatch = line.match(
      /^(.+?)\s*[-–—]?\s*(\d{1,2}:\d{2}(?::\d{2})?)$/i,
    );

    if (endMatch) {
      const seconds = parseTimestampToSeconds(endMatch[2]);
      const title = endMatch[1]?.trim();
      if (seconds !== null && title && !seen.has(seconds)) {
        chapters.push({ start_seconds: seconds, title });
        seen.add(seconds);
      }
    }
  }

  const ordered = chapters.sort((a, b) => a.start_seconds - b.start_seconds);
  return ordered.length >= 2 ? ordered : [];
}
