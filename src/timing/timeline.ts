import type { FoliumLine, FoliumWord, FoliumWordSegment } from '../../types/folium';

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const lexical = new Intl.Segmenter(undefined, { granularity: 'word' });
export const splitGlyphs = (text: string) => Array.from(graphemes.segment(text), item => item.segment);
export type SegmentLine = (line: FoliumLine) => readonly FoliumWordSegment[];
export interface TimedLine {
  source: FoliumLine;
  index: number;
  start: number;
  end: number;
  glyphs: string[];
  times: number[];
  exact: boolean[];
  untimed: boolean;
}

// Index of the first item strictly greater than value, including duplicate onsets.
export function upperBound<T>(array: readonly T[], value: number, key: (item: T) => number): number {
  let lo = 0, hi = array.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (key(array[mid]) <= value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

type Anchor = { from: number; to: number; start: number; end: number };
const validTime = (n: number) => Number.isFinite(n);

function buildLine(source: FoliumLine, index: number, next: number, duration: number, smooth: number, segment?: SegmentLine): TimedLine {
  const text = source.fullText;
  const glyphs = splitGlyphs(text);
  const offsets = [0];
  for (const glyph of glyphs) offsets.push(offsets[offsets.length - 1] + glyph.length);
  const boundary = new Map(offsets.map((offset, i) => [offset, i]));
  const words = source.words || [];
  const firstWord = words.find(w => validTime(w.startTime));
  const untimed = !validTime(source.startTime) && !firstWord;
  const start = validTime(source.startTime) ? source.startTime : firstWord?.startTime ?? 0;
  let end = [source.endTime, next, duration].find(t => validTime(t) && t > start) ?? start + 2.5;
  for (const word of words) if (validTime(word.endTime)) end = Math.max(end, word.endTime);
  const parts: readonly { segment:string; index:number; isWordLike?:boolean }[] = segment?.(source) ?? Array.from(lexical.segment(text));
  const multipleWords = parts.filter(p => p.isWordLike).length > 1;
  const anchors: Anchor[] = [];
  let search = 0;
  function match(word: Pick<FoliumWord, 'text' | 'startTime' | 'endTime'>, limit: number) {
    if (!word.text || !validTime(word.startTime) || !validTime(word.endTime) || word.endTime < word.startTime) return false;
    const pos = text.indexOf(word.text, search);
    if (pos < 0 || pos + word.text.length > limit) return false;
    const from = boundary.get(pos), to = boundary.get(pos + word.text.length);
    if (from === undefined || to === undefined || (anchors.length && word.startTime < anchors[anchors.length - 1].start)) return false;
    anchors.push({ from, to, start: word.startTime, end: word.endTime });
    search = pos + word.text.length;
    return true;
  }
  for (const word of words) {
    const pos = text.indexOf(word.text, search);
    const limit = pos < 0 ? text.length : pos + word.text.length;
    const before = search;
    for (const syllable of word.syllables || []) match(syllable, limit);
    if (before === search && !(words.length === 1 && multipleWords && word.text.trim() === text.trim())) match(word, text.length);
  }
  const times: number[] = [], exact: boolean[] = [];
  function spread(from: number, to: number, begin: number, stop: number, precise: boolean) {
    const count = to - from;
    for (let i = 0; i < count; i++) {
      const progress = precise && stop - begin <= 1 / 60 ? 0 : i / count;
      const eased = progress + (smooth / 100 - 0.5) * 0.48 * Math.sin(progress * Math.PI * 2) / (Math.PI * 2);
      times.push(begin + Math.max(0, stop - begin) * eased);
      exact.push(precise);
    }
  }
  // Estimate only the holes. Keep whitespace with the preceding word when possible.
  const partEnds = parts.map(p => boundary.get(p.index + p.segment.length)).filter((v): v is number => v !== undefined);
  function estimate(from: number, to: number, begin: number, stop: number) {
    if (to <= from) return;
    let a = from;
    const at = (i: number) => begin + (stop - begin) * (i - from) / (to - from);
    for (let j = upperBound(partEnds, from, n => n); j < partEnds.length && partEnds[j] < to; j++) {
      const b = partEnds[j];
      spread(a, b, at(a), at(b), false);
      a = b;
    }
    spread(a, to, at(a), stop, false);
  }
  let previous = start, cursor = 0;
  anchors.forEach((a, i) => {
    estimate(cursor, a.from, Math.min(previous, a.start), a.start);
    previous = Math.min(a.end, anchors[i + 1]?.start ?? end);
    spread(a.from, a.to, a.start, previous, true);
    cursor = a.to;
  });
  estimate(cursor, glyphs.length, previous, Math.max(previous, end));
  return { source, index, start: Math.min(start, times[0] ?? start), end, glyphs, times, exact, untimed };
}

export function timeline(lines: readonly FoliumLine[], duration: number, smooth: number, segment?: SegmentLine) {
  let next = NaN;
  const result = new Array<TimedLine>(lines.length);
  for (let i = lines.length - 1; i >= 0; i--) {
    result[i] = buildLine(lines[i], i, next, duration, smooth, segment);
    if (validTime(lines[i].startTime)) next = lines[i].startTime;
  }
  return result;
}
export function revealed(line: TimedLine, t: number) {
  return line.untimed ? line.glyphs.length : upperBound(line.times, t, n => n);
}
