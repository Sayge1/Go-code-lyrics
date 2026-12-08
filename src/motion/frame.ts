import type { Layout } from '../editor/layout';
import type { TimedLine } from '../timing/timeline';
import { revealed, upperBound } from '../timing/timeline';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };
export interface Key { time: number; from: number; to: number; duration: number }

export function sample(keys: Key[], t: number, initial: number) {
  const i = upperBound(keys, t, key => key.time) - 1;
  if (i < 0) return initial;
  const key = keys[i];
  return key.duration ? key.from + (key.to - key.from) * ease((t - key.time) / key.duration) : key.to;
}

export function cameraKeys(layout: Layout, visible: number, duration: number) {
  const keys: Key[] = [];
  let target = 0;
  let previousCue = -Infinity;
  for (const [index, {time, pos}] of layout.cues.entries()) {
    // Keep the viewport moving down the page even if two singers overlap.
    const next = Math.max(0, pos - (visible - 1) * .56);
    if (next > target) {
      // Start moving before the next row. If rows are close together, carry
      // the unfinished interpolation into the next cue without snapping.
      const lead = Math.min(duration, Math.max(.075, (time - previousCue) * .72));
      const start = time - lead;
      const untilNext = (layout.cues[index + 1]?.time ?? Infinity) - time;
      const travel = Math.min(duration, Math.max(.13, lead * 1.4, untilNext * 1.25));
      keys.push({ time: start, from: sample(keys, start, 0), to: next, duration: travel });
      target = next;
    }
    previousCue = Math.max(previousCue, time);
  }
  return keys;
}

export function focusKeys(layout: Layout, duration: number) {
  const keys: Key[] = [];
  const first = layout.cues[0]?.pos ?? 0;
  for (const {time, pos} of layout.cues) {
    keys.push({ time, from: sample(keys, time, first), to: pos, duration });
  }
  return keys;
}

export function frameAt(layout: Layout, lines: TimedLine[], keys: Key[], sections: number[], time: number,
                        hostLine: number, visible: number, motion: number, focus: Key[] = []) {
  const cue = layout.cues[upperBound(layout.cues, time, c => c.time) - 1];
  let active = cue?.pos ?? 0;
  const line = lines[hostLine];
  const positions = line && layout.byLine.get(hostLine);
  if (positions && time >= line.start && time <= line.end) {
    const hostRow = positions[Math.max(0, upperBound(positions, time, p => layout.rows[p].onset) - 1)];
    active = Math.max(active, hostRow);
  }
  const sectionIdx = upperBound(sections, time, n => n) - 1;
  const sinceSection = sectionIdx < 0 ? -1 : time - sections[sectionIdx];
  const untilSection = (sections[sectionIdx + 1] ?? Infinity) - time;
  const end = layout.lastEnd;
  const final = Number.isFinite(end) ? ease((time - end) / 1.1) : 0;
  // Ease out before each section boundary and ease in afterwards. Zoom and
  // scroll share a playback clock but neither depends on jumping actives.
  const approach = ease(untilSection / .65);
  const settle = ease(sinceSection / 1.1);
  const wide = Math.max(.55, Math.min(1, visible * (1 + .65 * motion) / Math.max(1, layout.rows.length)));
  const zoom = 1 + .65 * motion * settle * approach * (1 - final) - final * (1 - wide) * Math.min(1, 4 * motion);
  let top = sample(keys, time, 0);
  const lastPage = Math.max(0, layout.rows.length - visible * (1 + .65 * motion) / zoom);
  top += (Math.min(top, lastPage) - top) * final;
  const activeLine = layout.rows[active]?.row.line;
  return { active, top, zoom, final, sinceSection, band: sample(focus, time, focus[0]?.from ?? active), count: activeLine ? revealed(activeLine, time) : 0 };
}
