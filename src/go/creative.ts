import type { Role, Token } from './document';

export interface LyricPart {
  before: Token[];
  text: string;
  role: Role;
  after: Token[];
}

const mark = (text: string, role: Role = 'punctuation'): Token => ({ text, role });

// These templates use a single original grapheme per timed part. Inserted
// punctuation shares its cue with a neighbouring grapheme.
export function styleLyric(glyphs: string[], pattern: string, escape: (glyph: string) => string) {
  const parts: LyricPart[] = glyphs.map(text => ({ before: [], text, role: 'variable', after: [] }));
  const words: { start: number; end: number }[] = [];
  for (let i = 0; i < glyphs.length; i++) {
    if (!/^[\p{L}\p{M}\p{N}_]+$/u.test(glyphs[i])) continue;
    const last = words[words.length - 1];
    if (last?.end === i) last.end++;
    else words.push({ start: i, end: i + 1 });
  }
  const first = words[0], second = words[1], third = words[2];
  const cleanLead = first?.start === 0;
  const joined = (a: typeof first, b: typeof first) =>
    !!a && !!b && glyphs.slice(a.end, b.start).every(glyph => /^ +$/.test(glyph));
  const color = (from: number, to: number, role: Role) => {
    for (let i = from; i < to; i++) {
      parts[i].role = role;
      if (role === 'string') parts[i].text = escape(parts[i].text);
    }
  };
  const open = (at: number, text: string) => parts[at].before.push(mark(text));
  const end = (at: number, text: string) => parts[at - 1].after.push(mark(text));
  const collapseGap = (from: number, to: number) => {
    for (let i = from; i < to; i++) parts[i].text = '';
  };
  const quote = (at: number) => {
    parts[at].before.push(mark('"', 'string'));
    color(at, parts.length, 'string');
    parts[parts.length - 1].after.push(mark('"', 'string'));
  };
  if (pattern === 'case' && parts.length) {
    quote(0);
    return { prefix: '        case ', suffix: ':', parts };
  }
  if (cleanLead && first.end === parts.length) {
    color(0, parts.length, 'function');
    return { prefix: pattern === 'return' ? '        return ' : '        go ', suffix: '()', parts };
  }
  if (!cleanLead || !joined(first, second)) {
    if (parts.length && pattern === 'return') {
      quote(0);
      return { prefix: '        return ', suffix: '', parts };
    }
    color(0, parts.length, 'comment');
    for (const part of parts) part.text = escape(part.text);
    return { prefix: '        // ', suffix: '', parts };
  }
  // Keep the lyric's leading words as identifiers, and give the rest a role
  // determined by the syntax around it. Nothing is evaluated or executed.
  const inside = (separator: string) => {
    collapseGap(first.end, second.start);
    open(second.start, separator);
    quote(second.start);
  };
  if (pattern === 'channel') {
    inside(' <- ');
    return { prefix: '        ', suffix: '', parts };
  }
  if (pattern === 'array') {
    inside(' := []string{');
    return { prefix: '        ', suffix: '}', parts };
  }
  if (pattern === 'raise') {
    inside(' := errors.New(');
    return { prefix: '        ', suffix: ')', parts };
  }
  if (pattern === 'field' || pattern === 'entry') {
    inside(pattern === 'field' ? ' = ' : ': ');
    return { prefix: pattern === 'field' ? '        scene.' : '        ', suffix: pattern === 'entry' ? ',' : '', parts };
  }
  if (pattern === 'loop') {
    inside(' := range ');
    return { prefix: '        for ', suffix: ' {', parts };
  }
  if (pattern === 'guard') {
    inside(' == ');
    return { prefix: '        if ', suffix: ' {', parts };
  }
  if (pattern === 'bind') {
    // "hold the night" → hold := the("night")
    color(second.start, second.end, 'function');
    open(second.start, ':= ');
    end(second.end, '(');
    if (third && joined(second, third)) {
      collapseGap(second.end, third.start);
      quote(third.start);
    }
    else if (second.end < parts.length) quote(second.end);
    return { prefix: '        ', suffix: ')', parts };
  }
  if ((pattern === 'call' || pattern === 'defer') && third && joined(second, third)) {
    // "I wish you knew" → go I.wish("you knew")
    color(second.start, second.end, 'function');
    collapseGap(first.end, second.start);
    collapseGap(second.end, third.start);
    open(second.start, '.');
    end(second.end, '(');
    quote(third.start);
  } else {
    color(first.start, first.end, 'function');
    end(first.end, '(');
    collapseGap(first.end, second.start);
    quote(second.start);
  }
  switch (pattern) {
    case 'branch': return { prefix: '        if ', suffix: ') {', parts };
    case 'return': return { prefix: '        return ', suffix: ')', parts };
    case 'defer': return { prefix: '        defer ', suffix: ')', parts };
    case 'plain': return { prefix: '        ', suffix: ')', parts };
    default: return { prefix: '        go ', suffix: ')', parts };
  }
}
