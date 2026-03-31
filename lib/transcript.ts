import type { HybridSection } from "@/types/hybrid-sections";
import {
  transcriptSegmentsSchema,
  type TranscriptCitation,
  type TranscriptSegment,
} from "@/types/transcript";

type TranscriptChapter = {
  start_seconds: number;
  title: string;
};

export type TranscriptChunk = {
  anchor_id: string;
  start_seconds: number;
  end_seconds: number;
  text: string;
  label: string;
  chapter_title: string | null;
};

const STOP_WORDS = new Set([
  "about",
  "after",
  "again",
  "also",
  "and",
  "are",
  "back",
  "been",
  "before",
  "being",
  "between",
  "both",
  "but",
  "can",
  "does",
  "from",
  "have",
  "into",
  "just",
  "more",
  "most",
  "only",
  "over",
  "that",
  "their",
  "them",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "under",
  "using",
  "what",
  "when",
  "which",
  "with",
  "your",
]);

export function normalizeLanguageTag(language: string | null | undefined) {
  const normalized = language?.trim().replace(/_/g, "-");
  return normalized ? normalized : null;
}

export function parseTranscriptSegments(value: unknown): TranscriptSegment[] {
  const parsed = transcriptSegmentsSchema.safeParse(value);
  if (!parsed.success) {
    return [];
  }

  return normalizeTranscriptSegments(parsed.data);
}

export function normalizeTranscriptSegments(
  segments: TranscriptSegment[],
): TranscriptSegment[] {
  return [...segments]
    .map((segment) => ({
      start_seconds: Number(segment.start_seconds),
      end_seconds: Number(segment.end_seconds),
      text: segment.text.trim().replace(/\s+/g, " "),
    }))
    .filter((segment) => {
      if (!segment.text) {
        return false;
      }

      if (!Number.isFinite(segment.start_seconds) || !Number.isFinite(segment.end_seconds)) {
        return false;
      }

      return segment.end_seconds >= segment.start_seconds;
    })
    .sort((first, second) => first.start_seconds - second.start_seconds);
}

export function transcriptSegmentsToText(segments: TranscriptSegment[]) {
  const text = segments.map((segment) => segment.text).join(" ");
  return text.replace(/\s+/g, " ").trim() || null;
}

export function formatTranscriptTimestamp(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const pad = (value: number) => String(value).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${minutes}:${pad(seconds)}`;
}

export function buildTimestampUrl(url: string | undefined, seconds: number) {
  if (!url) {
    return null;
  }

  if (url.includes("youtube.com/watch")) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}t=${Math.max(0, Math.floor(seconds))}s`;
  }

  if (url.includes(".m3u8") || url.includes(".mp4")) {
    const separator = url.includes("?") ? "&" : "?";
    return `${url}${separator}t=${Math.max(0, Math.floor(seconds))}`;
  }

  return url;
}

function getChapterTitle(
  chapters: TranscriptChapter[],
  startSeconds: number,
): string | null {
  if (chapters.length === 0) {
    return null;
  }

  let current: TranscriptChapter | null = null;
  for (const chapter of chapters) {
    if (chapter.start_seconds <= startSeconds) {
      current = chapter;
      continue;
    }
    break;
  }

  return current?.title ?? null;
}

export function buildTranscriptChunks(input: {
  segments: TranscriptSegment[];
  chapters?: TranscriptChapter[] | null;
  target_chars?: number;
  max_chars?: number;
  max_duration_seconds?: number;
}): TranscriptChunk[] {
  const segments = normalizeTranscriptSegments(input.segments);
  const chapters = (input.chapters || [])
    .filter((chapter) => Number.isFinite(chapter.start_seconds) && chapter.title.trim())
    .sort((first, second) => first.start_seconds - second.start_seconds);
  const targetChars = input.target_chars ?? 360;
  const maxChars = input.max_chars ?? 650;
  const maxDurationSeconds = input.max_duration_seconds ?? 75;

  if (segments.length === 0) {
    return [];
  }

  const chunks: TranscriptChunk[] = [];
  let currentSegments: TranscriptSegment[] = [];
  let currentChapterTitle = getChapterTitle(chapters, segments[0].start_seconds);

  const flushCurrentChunk = () => {
    if (currentSegments.length === 0) {
      return;
    }

    const start = currentSegments[0].start_seconds;
    const end = currentSegments[currentSegments.length - 1].end_seconds;
    const text = currentSegments.map((segment) => segment.text).join(" ").trim();

    if (!text) {
      currentSegments = [];
      return;
    }

    chunks.push({
      anchor_id: `transcript-${Math.round(start * 1000)}`,
      start_seconds: start,
      end_seconds: end,
      text,
      label: `${formatTranscriptTimestamp(start)}-${formatTranscriptTimestamp(end)}`,
      chapter_title: currentChapterTitle,
    });

    currentSegments = [];
  };

  for (const segment of segments) {
    const nextChapterTitle = getChapterTitle(chapters, segment.start_seconds);
    const proposedSegments = [...currentSegments, segment];
    const proposedText = proposedSegments.map((entry) => entry.text).join(" ");
    const proposedDuration =
      proposedSegments[proposedSegments.length - 1].end_seconds -
      proposedSegments[0].start_seconds;
    const chapterChanged =
      currentSegments.length > 0 && nextChapterTitle !== currentChapterTitle;

    if (
      currentSegments.length > 0 &&
      (chapterChanged ||
        proposedText.length > maxChars ||
        proposedDuration > maxDurationSeconds ||
        (proposedText.length >= targetChars && /[.?!]"?$/.test(currentSegments.at(-1)?.text || "")))
    ) {
      flushCurrentChunk();
      currentChapterTitle = nextChapterTitle;
    }

    if (currentSegments.length === 0) {
      currentChapterTitle = nextChapterTitle;
    }

    currentSegments.push(segment);
  }

  flushCurrentChunk();

  return chunks;
}

function tokenize(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length >= 4 && !STOP_WORDS.has(token));
}

function buildCitationFromChunk(chunk: TranscriptChunk): TranscriptCitation {
  const excerpt = chunk.text.length > 220
    ? `${chunk.text.slice(0, 217).trimEnd()}...`
    : chunk.text;

  return {
    anchor_id: chunk.anchor_id,
    start_seconds: chunk.start_seconds,
    end_seconds: chunk.end_seconds,
    label: chunk.chapter_title
      ? `${chunk.label} · ${chunk.chapter_title}`
      : chunk.label,
    excerpt,
    chapter_title: chunk.chapter_title,
  };
}

export function attachTranscriptCitationsToSections(
  sections: HybridSection[],
  chunks: TranscriptChunk[],
): HybridSection[] {
  if (chunks.length === 0) {
    return sections.map((section) => ({
      ...section,
      citations: undefined,
    }));
  }

  const indexedChunks = chunks.map((chunk) => {
    const corpus = [chunk.text, chunk.chapter_title || ""].join(" ");
    return {
      chunk,
      tokens: new Set(tokenize(corpus)),
      haystack: corpus.toLowerCase(),
    };
  });

  return sections.map((section, index) => {
    const query = `${section.title} ${section.content}`;
    const queryTokens = Array.from(new Set(tokenize(query)));

    const ranked = indexedChunks
      .map((entry) => {
        let score = 0;

        for (const token of queryTokens) {
          if (entry.tokens.has(token)) {
            score += 2;
          }

          if (entry.haystack.includes(token)) {
            score += 1;
          }
        }

        if (section.type === "summary" && index === 0) {
          score += 1;
        }

        return {
          chunk: entry.chunk,
          score,
        };
      })
      .sort((first, second) => {
        if (second.score !== first.score) {
          return second.score - first.score;
        }

        return first.chunk.start_seconds - second.chunk.start_seconds;
      });

    const selected = ranked
      .filter((item, itemIndex) => item.score > 0 || itemIndex === 0)
      .slice(0, 2)
      .map((item) => buildCitationFromChunk(item.chunk));

    return {
      ...section,
      citations: selected.length > 0 ? selected : undefined,
    };
  });
}

function formatVttTimestamp(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const milliseconds = Math.round((totalSeconds % 1) * 1000);
  const pad = (value: number, size = 2) => String(value).padStart(size, "0");

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(milliseconds, 3)}`;
}

export function buildWebVtt(segments: TranscriptSegment[]) {
  const normalized = normalizeTranscriptSegments(segments);

  if (normalized.length === 0) {
    return null;
  }

  const lines = ["WEBVTT", ""];

  normalized.forEach((segment, index) => {
    lines.push(String(index + 1));
    lines.push(
      `${formatVttTimestamp(segment.start_seconds)} --> ${formatVttTimestamp(segment.end_seconds)}`,
    );
    lines.push(segment.text);
    lines.push("");
  });

  return lines.join("\n");
}
