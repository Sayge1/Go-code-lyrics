import type { FoliumLine } from '../../types/folium';
import { alternateValues } from './credits';

const eastAsian = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Bopomofo}]/u;
const letter = /\p{Letter}/u;

function lineScript(text: string) {
  let east = 0, other = 0;
  for (const char of text) {
    if (eastAsian.test(char)) east++;
    else if (letter.test(char)) other++;
  }
  if (east && east >= other * 3) return 'east';
  if (other && other >= east * 3) return 'other';
  return 'neutral';
}

function hasWordCues(line: FoliumLine) {
  const times = new Set<number>();
  for (const word of line.words ?? []) {
    if (word.text.trim() && Number.isFinite(word.startTime)) times.add(word.startTime);
    for (const syllable of word.syllables ?? []) {
      if (syllable.text.trim() && Number.isFinite(syllable.startTime)) times.add(syllable.startTime);
    }
    if (times.size > 1) return true;
  }
  return false;
}

function distinctSinger(a: FoliumLine, b: FoliumLine) {
  return !!a.agentId && !!b.agentId && a.agentId !== b.agentId;
}

function attachedTranslations(lines: readonly FoliumLine[], scripts: string[], eastCount: number) {
  const comparable = (text: string) => text.normalize('NFKC').replace(/[\p{P}\s]/gu, '');
  const borders: { index: number; explicit: boolean; exact: boolean; shortLead: boolean }[] = [];
  let previousOther: FoliumLine | undefined;
  lines.forEach((line, index) => {
    if (!line.fullText.trim()) return;
    if (scripts[index] === 'other') {
      previousOther = line;
      return;
    }
    const original = previousOther;
    previousOther = undefined;
    if (scripts[index] !== 'east' || !original || distinctSinger(line, original)) return;
    if (!Number.isFinite(line.startTime) || !Number.isFinite(original.endTime) ||
        Math.abs(line.startTime - original.endTime) > .075) return;
    const tagged = alternateValues(original).filter(value => lineScript(value) === 'east');
    const text = comparable(line.fullText);
    const exact = !!text && tagged.some(value => comparable(value) === text);
    borders.push({index, explicit: tagged.length > 0, exact, shortLead: original.endTime - original.startTime < .24});
  });

  // Some providers attach the same translations twice: to the original and
  // as timed rows beginning exactly when the original ends. Repeated matches
  // establish this pattern even if some attached rows have paraphrased text.
  const labelled = borders.filter(border => border.explicit);
  const exactCount = labelled.filter(border => border.exact).length;
  if (exactCount < 2 || labelled.length < 3 || labelled.length < eastCount * .6) return [];
  return borders.filter((border, i) => {
    if (border.explicit) return true;
    const before = borders[i - 1], after = borders[i + 1];
    const maxDistance = border.shortLead ? 5 : 3;
    return before?.explicit && after?.explicit &&
      border.index - before.index <= maxDistance && after.index - border.index <= maxDistance;
  }).map(border => border.index);
}

// A plain LRC can contain translations as independent timed lines. The
// automatic mode requires time/sequence evidence beyond the script itself.
export function unmarkedTranslations(lines: readonly FoliumLine[], mode: string): Set<number> {
  const hidden = new Set<number>();
  if (mode === 'all') return hidden;
  const scripts = lines.map(line => lineScript(line.fullText));
  if (mode === 'nonCjk') {
    scripts.forEach((script, index) => { if (script === 'east') hidden.add(index); });
    return hidden;
  }

  const otherCount = scripts.filter(script => script === 'other').length;
  const eastCount = scripts.filter(script => script === 'east').length;
  if (otherCount < 2 || eastCount === 0 || otherCount < eastCount) return hidden;

  for (const index of attachedTranslations(lines,scripts,eastCount)) hidden.add(index);

  const pairs: { index: number; delay: number; tight: boolean; pattern: boolean }[] = [];
  let previousOther = -1;
  for (let index = 0; index < lines.length; index++) {
    if (scripts[index] === 'neutral' && !lines[index].fullText.trim()) continue;
    if (scripts[index] === 'other') {
      previousOther = index;
      continue;
    }
    if (scripts[index] !== 'east' || hidden.has(index) || previousOther < 0) {
      previousOther = -1;
      continue;
    }

    const candidate = lines[index];
    const original = lines[previousOther];
    previousOther = -1;
    if (distinctSinger(candidate, original) || hasWordCues(candidate)) continue;

    const delay = candidate.startTime - original.startTime;
    if (!Number.isFinite(delay) || delay < -.16 || delay > 7) continue;
    const overlap = Math.min(candidate.endTime, original.endTime) - Math.max(candidate.startTime, original.startTime);
    const tight = delay <= .55 && (overlap > .1 || delay <= .08);
    let next = index + 1;
    while (next < lines.length && !lines[next].fullText.trim()) next++;
    const gap = scripts[next] === 'other' ? lines[next].startTime - candidate.startTime : NaN;
    const pattern = tight || (gap > .1 && delay + gap <= 12 && (
      // Earlier than the midpoint, or attached to the preceding timed vocal.
      delay <= gap * .8 || (hasWordCues(original) && overlap > .25)
    ));
    pairs.push({ index, delay, tight, pattern });
  }

  // With predominantly one script, an overlapping same-cue translation can
  // be identified on its own. Delayed insertions need repeated evidence.
  const dominant = otherCount >= eastCount * 1.65;
  const cadence = pairs.filter(pair => pair.pattern).length;
  const repeated = cadence >= 2 && cadence >= Math.ceil(eastCount * .65);
  for (const pair of pairs) {
    if ((dominant && pair.tight) || (repeated && pair.pattern)) hidden.add(pair.index);
  }
  // Recover the trailing member of an established pattern when there is no
  // next lyric to measure, while preserving delayed endings and CJK stanzas.
  if (repeated && hidden.size >= 2) {
    const last = pairs[pairs.length - 1];
    if (last.index === lines.length - 1 && !last.pattern) {
      const latestPair = pairs.reduce((latest,pair) => pair.pattern ? Math.max(latest,pair.delay) : latest,0);
      if (last.delay <= latestPair + .4) hidden.add(last.index);
    }
  }
  return hidden;
}
