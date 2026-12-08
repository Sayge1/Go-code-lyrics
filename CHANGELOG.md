# Changelog

## 1.2.3 — 2026-12-09

- Recognize translations attached to lyric boundaries even when the provider also supplies them as fully timed lines.
- Preserve separately timed bilingual verses and named duet parts.
- Verified against the reported track, across all 110 line cues, and against 20 automated tests.

## 1.2.2 — 2026-12-09

First stable release for Folia Desktop 0.8.2.

- Creative mode builds Go-style calls, bindings, control flow, channels and collections from lyric words. Literal mode preserves the original lyric text in Go strings.
- Camera movement, letter reveals and smooth scrolling follow the Folia lyric clock and reconstruct their state after seeking.
- The language filter is available directly on the expanded Go Code Lyrics row in the Folia Mods panel. It can hide likely inline translations automatically or exclude predominantly Chinese, Japanese and Korean lines on request.
- Package checks, 16 automated tests and ZIP installation in an isolated Folia 0.8.2 profile passed. See [compatibility notes](docs/compatibility.md) for graphics verification limits.

The installable directory included in this tag is `mod/go-code-lyrics`.
