// Browser APIs available in Folia's Chromium, newer than the build-only TS 4.4 DOM definitions.
interface FontFaceSet { add(face: FontFace): this; delete(face: FontFace): boolean; }
declare namespace Intl {
  class Segmenter {
    constructor(locale?: string, options?: { granularity: 'word' | 'grapheme' });
    segment(text:string): Iterable<{ segment:string; index:number; isWordLike?:boolean }>;
  }
}

interface Array<T> { findLast(predicate: (value: T, index: number, array: T[]) => unknown): T | undefined; }
