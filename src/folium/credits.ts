import type { FoliumLine } from '../../types/folium';
import { upperBound } from '../timing/timeline';

// Some LRC providers embed credits as timed lines instead of metadata fields.
// Match labelled credits only. The alphabet of the lyric itself is immaterial.
const creditLabel = /^(?:作[词詞曲]|编曲|編曲|編詞|演唱|歌手|制作人|製作人|混音|母带|母帶|翻译|翻譯|翻訳|歌詞(?:提供|制作|校對|來源|翻訳)|歌词(?:贡献者|提供|制作|校对|来源|来自)|翻译贡献者|lyrics(?:\s+by)?|composed\s+by|arranged\s+by|lrc\s+by|перевод|слова|музыка)\s*[:：]\s*\S/iu;
const rights = /^(?:版权所有|版權所有|未经许可|未经授权|未經授權|未经许可不得翻唱|all rights reserved)(?:[\s:：,.，。]|$)/iu;
export function isCredit(line: FoliumLine) {
  const text = line.fullText.trimStart();
  return creditLabel.test(text) || rights.test(text);
}

export function alternateValues(line: FoliumLine) {
  return [line.translation, line.romanization,
    ...(line.alternateTexts ?? []).filter(alternate =>
      alternate.role === 'translation' || alternate.role === 'romanization').map(alternate => alternate.text)]
    .filter((value): value is string => !!value);
}

// Keep original host indices. Some sources expose the same translation
// as metadata and as a separate line with a slightly different time span.
export function duplicateAlternates(lines: readonly FoliumLine[]) {
  const alternateCues = new Map<string, FoliumLine[]>();
  const canonical = (value: string) => value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  for (const line of lines) {
    if (!Number.isFinite(line.startTime)) continue;
    const original = canonical(line.fullText);
    for (const text of new Set(alternateValues(line).map(canonical))) {
      if (!text || text === original) continue;
      const cues = alternateCues.get(text) ?? [];
      cues.push(line);
      alternateCues.set(text, cues);
    }
  }
  for (const cues of alternateCues.values()) cues.sort((a,b) => a.startTime - b.startTime);
  const hidden = new Set<number>();
  lines.forEach((line, index) => {
    const cues = alternateCues.get(canonical(line.fullText));
    if (!cues || !Number.isFinite(line.startTime)) return;
    const start = line.startTime;
    for (let i = upperBound(cues, start - .4, cue => cue.startTime); i < cues.length && cues[i].startTime <= start + .4; i++) {
      const other = cues[i];
      if (line.agentId && other.agentId && line.agentId !== other.agentId) continue;
      if (Math.abs(other.startTime - start) <= .045 || Math.min(other.endTime, line.endTime) > Math.max(other.startTime, start)) {
        hidden.add(index);
        break;
      }
    }
  });
  return hidden;
}
