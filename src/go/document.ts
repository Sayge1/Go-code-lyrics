import { styleLyric } from './creative';
import type { LyricPart } from './creative';
import type { TimedLine } from '../timing/timeline';

export type Role = 'keyword' | 'type' | 'function' | 'variable' | 'string' | 'comment' | 'punctuation' | 'number';
export interface Token { text: string; role: Role }
export interface CodeRow {
  tokens: Token[];
  at: number;
  line?: TimedLine;
  prefix: string;
  suffix: string;
  parts: LyricPart[];
  scaffold: boolean;
}
export interface CodeOptions { mode: string; template: string; density: string; boilerplate: boolean }
export interface Program { rows: CodeRow[]; sectionTimes: number[]; fullSource: string }
const keywords = new Set('package import func type struct var const range for return if else go defer select case chan switch default map break continue nil'.split(' '));
const types = new Set(['string', 'Section', 'bool']);
export function highlight(code: string): Token[] {
  return Array.from(code.matchAll(/\/\/.*|"(?:\\.|[^"\\])*"|[a-zA-Z_]\w*|\d+|:=|\s+|./gu), match => {
    const text = match[0];
    let role: Role = 'punctuation';
    if (text.startsWith('//')) role = 'comment';
    else if (text.startsWith('"')) role = 'string';
    else if (keywords.has(text)) role = 'keyword';
    else if (types.has(text)) role = 'type';
    else if (/^\d/.test(text)) role = 'number';
    else if (/^\w/.test(text)) role = code.slice(match.index! + text.length).trimStart().startsWith('(') ? 'function' : 'variable';
    return { text, role };
  });
}
export function escapeGo(glyph: string) {
  return glyph.replace(/["\\\x00-\x1f\x7f-\x9f\u2028\u2029\ufeff]/gu, c => {
    const common: Record<string, string> = { '"': '\\"', '\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t' };
    return common[c] ?? '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0');
  });
}
function hash(text: string) {
  let n = 2166136261;
  for (const c of text) n = Math.imul(n ^ c.codePointAt(0)!, 16777619);
  return n >>> 0;
}
function sections(lines: TimedLine[], density: string) {
  const groups: TimedLine[][] = [];
  const max = density === 'compact' ? 9 : density === 'spacious' ? 4 : 6;
  for (const line of lines) {
    const group = groups[groups.length - 1], prev = group?.[group.length - 1];
    if (!prev || group.length >= max || line.start - prev.end >= 1.2 ||
        ['songPart', 'blockIndex', 'isChorus'].some(k => line.source[k as 'songPart'] !== prev.source[k as 'songPart'])) groups.push([]);
    groups[groups.length - 1].push(line);
  }
  return groups;
}
export function compose(lines: TimedLine[], options: CodeOptions, seed: string | null): Program {
  const rows: CodeRow[] = [];
  const groups = sections(lines, options.density);
  const sectionTimes = groups.map(g => g[0].start);
  let at = -Infinity;
  function code(text: string, scaffold = false) {
    rows.push({ tokens: highlight(text), at, prefix: text, suffix: '', parts: [], scaffold });
  }
  let previousEnd = -Infinity;
  function lyric(line: TimedLine, prefix: string, suffix: string, parts: LyricPart[]) {
    const onset = Math.min(line.start, Math.max(at, previousEnd, line.start - .18));
    rows.push({ tokens: [], line, prefix, suffix, parts, at: onset, scaffold: false });
    previousEnd = line.end;
  }
  const creative = options.mode === 'creative' && lines.length > 0;
  code('package main', true);
  code('', true);
  if (!lines.length) {
    code('func main() {');
    code('    // No lyrics available');
    code('}');
  } else if (creative) {
    code('func main() {', true);
    const screens = ['Routine', 'Control', 'State', 'Dispatch', 'Table'];
    const offset = hash(seed ?? lines[0].source.fullText) % screens.length;
    const templates: Record<string, string[]> = {
      Routine: ['call', 'defer', 'channel', 'return'],
      Control: ['loop', 'return', 'guard', 'plain', 'branch'],
      State: ['bind', 'array', 'field', 'raise'],
      Dispatch: ['case', 'plain', 'case', 'channel'],
      Table: ['entry'],
    };
    const forced: Record<string, string> = { calls: 'Routine', struct: 'Control', slice: 'State', dispatch: 'Dispatch', table: 'Table' };
    groups.forEach((group, i) => {
      const scene = forced[options.template] ?? screens[(i + offset) % screens.length];
      // Auto cycles a coherent set of constructions inside each section.
      // Legacy Calls/Branches keep their initial pattern for saved settings.
      const route = options.template === 'calls' ? ['call', 'plain', 'return', 'defer', 'channel']
        : options.template === 'struct' ? ['branch', 'bind', 'loop', 'guard', 'return']
        : templates[scene];
      at = i === 0 ? -Infinity : group[0].start;
      if (i) code('');
      const heading = scene === 'Routine' ? '    go func() {'
        : scene === 'Control' ? '    func() {'
        : scene === 'State' ? '    {'
        : scene === 'Table' ? '    memories := map[string]string{'
        : '    switch {';
      code(heading);
      let nesting = false;
      group.forEach((line, j) => {
        let pattern = route[j % route.length];
        if (nesting && ['branch','loop','guard','case'].includes(pattern)) pattern = 'plain';
        const styled = styleLyric(line.glyphs, pattern, escapeGo);
        const indent = nesting ? '    ' : '';
        lyric(line, indent + styled.prefix, styled.suffix, styled.parts);
        if (nesting) {
          at = line.end;
          code('        }');
          nesting = false;
        } else if (styled.suffix.endsWith('{')) {
          if (j + 1 < group.length) nesting = true;
          else {
            at = line.end;
            code('        }');
          }
        }
      });
      at = Math.max(...group.map(line => line.end));
      code(scene === 'Routine' || scene === 'Control' ? '    }()' : '    }');
    });
    code('}', true);
  } else {
    code('import "fmt"', true);
    code('', true);
    code('func main() {');
    groups.forEach((group, i) => {
      const identifier = 'verse' + (i + 1);
      at = i === 0 ? -Infinity : group[0].start;
      if (i) code('');
      code('    ' + identifier + ' := []string{');
      for (const line of group) {
        const parts = line.glyphs.map((text): LyricPart => ({ before: [], after: [], text: escapeGo(text), role: 'string' }));
        lyric(line, '        "', '",', parts);
      }
      at = Math.max(...group.map(line => line.end));
      code('    }');
      code('    for _, line := range ' + identifier + ' {', true);
      code('        fmt.Println(line)', true);
      code('    }', true);
    });
    code('}');
  }
  const fullSource = rows.map(row => row.prefix + row.parts.map(part =>
    part.before.map(token => token.text).join('') + part.text + part.after.map(token => token.text).join('')
  ).join('') + row.suffix).join('\n') + '\n';
  return { rows: options.boilerplate ? rows : rows.filter(row => !row.scaffold), sectionTimes, fullSource };
}
