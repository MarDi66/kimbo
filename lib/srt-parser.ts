/**
 * SRT (SubRip Subtitle) Parser
 *
 * Parses SRT subtitle files and converts them to a transcript format.
 * SRT format:
 * 1
 * 00:00:01,000 --> 00:00:04,000
 * First subtitle text
 *
 * 2
 * 00:00:05,000 --> 00:00:08,000
 * Second subtitle text
 */

export type SrtEntry = {
  index: number;
  startTime: number; // in seconds
  endTime: number; // in seconds
  text: string;
};

export type ParsedSrt = {
  entries: SrtEntry[];
  duration: number; // total duration in seconds
  text: string; // plain text transcript
};

/**
 * Parse a timestamp in SRT format (HH:MM:SS,mmm) to seconds
 */
function parseTimestamp(timestamp: string): number {
  // Handle both comma and period as decimal separators
  const normalized = timestamp.replace(",", ".");
  const parts = normalized.split(":");

  if (parts.length !== 3) {
    throw new Error(`Invalid timestamp format: ${timestamp}`);
  }

  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  const seconds = parseFloat(parts[2]);

  if (isNaN(hours) || isNaN(minutes) || isNaN(seconds)) {
    throw new Error(`Invalid timestamp values: ${timestamp}`);
  }

  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Parse SRT file content into structured data
 */
export function parseSrt(content: string): ParsedSrt {
  // Normalize line endings
  const normalizedContent = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Split into blocks (separated by empty lines)
  const blocks = normalizedContent
    .split(/\n\n+/)
    .filter((block) => block.trim());

  const entries: SrtEntry[] = [];
  let maxEndTime = 0;

  for (const block of blocks) {
    const lines = block.split("\n").filter((line) => line.trim());

    if (lines.length < 3) {
      // Skip malformed blocks
      continue;
    }

    // First line should be the index
    const index = parseInt(lines[0], 10);
    if (isNaN(index)) {
      continue;
    }

    // Second line should be the timestamp range
    const timestampMatch = lines[1].match(
      /(\d{2}:\d{2}:\d{2}[,\.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,\.]\d{3})/,
    );

    if (!timestampMatch) {
      continue;
    }

    const startTime = parseTimestamp(timestampMatch[1]);
    const endTime = parseTimestamp(timestampMatch[2]);

    // Remaining lines are the subtitle text
    const text = lines
      .slice(2)
      .join(" ")
      .replace(/<[^>]*>/g, "") // Remove HTML tags
      .replace(/\{[^}]*\}/g, "") // Remove style tags like {i}, {\an8}
      .trim();

    if (text) {
      entries.push({
        index,
        startTime,
        endTime,
        text,
      });

      if (endTime > maxEndTime) {
        maxEndTime = endTime;
      }
    }
  }

  // Sort entries by start time (in case they're out of order)
  entries.sort((a, b) => a.startTime - b.startTime);

  // Generate plain text transcript
  const text = entries.map((entry) => entry.text).join(" ");

  return {
    entries,
    duration: maxEndTime,
    text,
  };
}

/**
 * Format seconds to SRT timestamp format (HH:MM:SS,mmm)
 */
export function formatTimestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const hh = hours.toString().padStart(2, "0");
  const mm = minutes.toString().padStart(2, "0");
  const ss = Math.floor(secs).toString().padStart(2, "0");
  const ms = Math.round((secs % 1) * 1000)
    .toString()
    .padStart(3, "0");

  return `${hh}:${mm}:${ss},${ms}`;
}

/**
 * Format duration in seconds to human-readable format
 */
export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  }

  const minutes = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);

  if (minutes < 60) {
    return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (mins > 0) {
    return `${hours}h ${mins}m`;
  }

  return `${hours}h`;
}

/**
 * Generate timestamped transcript with clickable timestamps
 * Format: [MM:SS] Text
 */
export function generateTimestampedTranscript(entries: SrtEntry[]): string {
  return entries
    .map((entry) => {
      const minutes = Math.floor(entry.startTime / 60);
      const seconds = Math.floor(entry.startTime % 60);
      const timestamp = `[${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}]`;
      return `${timestamp} ${entry.text}`;
    })
    .join("\n");
}

/**
 * Validate SRT file content
 */
export function validateSrt(content: string): {
  valid: boolean;
  error?: string;
  entryCount?: number;
} {
  if (!content || content.trim().length === 0) {
    return { valid: false, error: "File is empty" };
  }

  try {
    const parsed = parseSrt(content);

    if (parsed.entries.length === 0) {
      return { valid: false, error: "No valid subtitle entries found" };
    }

    return { valid: true, entryCount: parsed.entries.length };
  } catch (error) {
    return {
      valid: false,
      error:
        error instanceof Error ? error.message : "Failed to parse SRT file",
    };
  }
}
