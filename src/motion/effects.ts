import type { Settings } from '../settings';

export const glyphLifetime = .24;

export function glyphPose(age: number, intensity: number, style: string) {
  const life = Math.min(1, Math.max(0, age / glyphLifetime));
  const energy = (1 - life) ** 2 * intensity;
  return {
    opacity: 1 - .38 * energy,
    translate: (style === 'impact' ? 8 : 5) * energy,
    scale: 1 + (style === 'impact' ? .42 : .22) * energy,
    glow: energy,
  };
}

export function editPose(t: number, sinceSection: number, sinceGlyph: number, settings: Settings, reduced: boolean) {
  const allowed = settings.visualFx !== 'off' && !reduced;
  const intensity = allowed ? settings.intensity / 100 : 0;
  const profile = settings.visualFx === 'impact' ? 1.45 : 1;
  const sway = settings.sway / 100 * intensity * profile;
  const accent = sinceSection >= 0 ? Math.min(1, sinceSection / .09) * Math.exp(-sinceSection * 6) * intensity : 0;
  const hit = sinceGlyph >= 0 ? Math.exp(-sinceGlyph * 14) * intensity : 0;
  return {
    x: (Math.sin(t * 1.07) * 9 + Math.sin(t * 2.3) * 3) * sway,
    y: (Math.cos(t * .81) * 5 + Math.sin(t * 1.9) * 2) * sway,
    roll: (Math.sin(t * .92) * 1.6 + Math.sin(t * 2.15) * .32) * sway + accent * sway,
    pulse: accent * profile,
    hit,
    depth: settings.filter / 100 * intensity,
    grade: allowed ? settings.filter / 100 * profile : 0,
    letters: reduced || settings.visualFx === 'off' ? 0 : settings.letterFx / 100 * intensity,
  };
}
