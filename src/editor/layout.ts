import { highlight } from '../go/document';
import type { CodeRow, Program, Role } from '../go/document';
import { splitGlyphs } from '../timing/timeline';

export interface Atom { text: string; role: Role; count: number; pair?: number; glyph?: boolean }
export interface VisualRow {
  atoms: Atom[];
  logical: number;
  first: boolean;
  row: CodeRow;
  firstCount: number;
  onset: number;
  closing?: string;
}
export interface Layout {
  rows: VisualRow[];
  byLine: Map<number, number[]>;
  cues: { time: number; pos: number }[];
  lastEnd: number;
}

export function layout(program: Program, width: number, measure: (text: string) => number): Layout {
  const rows: VisualRow[] = [], byLine = new Map<number, number[]>();
  const cues: Layout['cues'] = [];
  let lastEnd = -Infinity;
  const brackets: Atom[] = [];
  let pairId = 0;
  program.rows.forEach((row, logical) => {
    const atoms: Atom[] = [];
    function append(text: string, role: Role, count: number) {
      for (const glyph of splitGlyphs(text)) atoms.push({ text: glyph, role, count });
    }
    const line = row.line;
    if (line) {
      const prefix = row.prefix.endsWith('"') ? row.prefix.slice(0, -1) : row.prefix;
      for (const token of highlight(prefix)) append(token.text, token.role, 0);
      if (prefix !== row.prefix) append('"', 'string', 0);
      const prefixLength = atoms.length;
      atoms.forEach((atom, i) => { atom.count = i - prefixLength + 1; });
      row.parts.forEach((part, i) => {
        for (const token of part.before) append(token.text, token.role, i + 1);
        if (part.text) atoms.push({ text: part.text, role: part.role, count: i + 1, glyph: true });
        for (const token of part.after) append(token.text, token.role, i + 1);
      });
      const suffix = row.suffix.startsWith('"') ? row.suffix.slice(1) : row.suffix;
      if (suffix !== row.suffix) append('"', 'string', line.glyphs.length + 1);
      for (const token of highlight(suffix)) append(token.text, token.role, line.glyphs.length + 1);
      lastEnd = Math.max(lastEnd, line.end);
    } else for (const t of row.tokens) append(t.text, t.role, 0);
    for (const atom of atoms) {
      if (atom.role !== 'punctuation') continue;
      if ('([{'.includes(atom.text)) brackets.push(atom);
      const closingIndex = ')]}'.indexOf(atom.text);
      const opening = brackets[brackets.length - 1];
      if (closingIndex >= 0 && opening?.text === '([{'[closingIndex]) {
        brackets.pop();
        opening.pair = atom.pair = ++pairId;
      }
    }
    const indices: number[] = [];
    let chunk: Atom[] = [], used = 0, lastBreak = 0;
    function flush(length = chunk.length) {
      const current = chunk.slice(0, length);
      const firstCount = current[0]?.count ?? 0;
      const onset = line && firstCount > 0 ? line.times[firstCount - 1] ?? line.end : row.at;
      const pos = rows.length;
      rows.push({ atoms: current, row, logical, first: !indices.length, firstCount, onset });
      indices.push(pos);
      if (line) cues.push({ time: onset, pos });
      chunk = chunk.slice(length);
      used = chunk.reduce((sum, atom) => sum + measure(atom.text), 0);
      lastBreak = 0;
    }
    for (const atom of atoms) {
      const advance = measure(atom.text);
      if (chunk.length && used + advance > width) {
        flush(lastBreak || chunk.length);
        if (chunk.length && used + advance > width) flush();
      }
      chunk.push(atom);
      used += advance;
      if (/^[ ,]$/.test(atom.text) && used > width * 0.48) lastBreak = chunk.length;
    }
    flush();
    if (line) byLine.set(line.index, indices);
  });
  // Reserve a visual hint for the closing brace of the block being typed.
  let closing: string | undefined;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (/^ *}+(?:\(\)|[),])?$/.test(row.row.prefix)) closing = row.row.prefix;
    if (row.row.line) row.closing = closing;
  }
  cues.sort((a,b) => a.time - b.time || a.pos - b.pos);
  return { rows, byLine, cues, lastEnd };
}
