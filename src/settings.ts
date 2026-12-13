import type { FoliumSetting, FoliumSettingValues } from '../types/folium';
import { tr } from './i18n';
export const defaults = {
  theme: 'olive', font: 'jetbrains', size: 32, lineHeight: 1.5, opacity: 94, transparentBg: false, numbers: true, tabs: true,
  breadcrumbs: false, minimap: false, status: false, smooth: 50, cursor: 'bar', blink: true,
  scroll: 60, zoom: 68, highlight: true, intensity: 80, mode: 'creative', density: 'medium', fillPortrait: true,
  template: 'auto', maxLines: 14, boilerplate: true, glow: false, brackets: false,
  visualFx: 'cinema', sway: 75, filter: 66, letterFx: 90, glitch: false, autocomplete: false, errors: false, backgroundFx: false, terminal: false, hideCredits: true, lyricLanguage: 'auto',
};
export type Settings = typeof defaults;
type Key = keyof Settings;
const labels = (en: string, ru: string) => tr(en, ru);
const appearance = labels('Appearance', 'Оформление'), animation = labels('Animation', 'Анимация');
const composition = labels('Code generation', 'Композиция Go'), effects = labels('Effects', 'Эффекты');
function field(key: Key, en: string, ru: string, group: typeof appearance, detail: Partial<FoliumSetting> = {}): FoliumSetting {
  return { key, label: labels(en, ru), group, type: typeof defaults[key] === 'boolean' ? 'boolean' : 'number',
    defaultValue: defaults[key], ...detail };
}
const range = (min: number, max: number, step = 1) => ({ min, max, step });
const choices = (items: Record<string, string>): Partial<FoliumSetting> => ({
  type: 'select', options: Object.entries(items).map(([value, name]) => ({ value, label: tr(name) })),
});
const languageOptions = [
  {value:'auto',label:labels('Auto · hide likely translation lines','Авто · скрывать вероятный перевод')},
  {value:'all',label:labels('Keep unmarked lines','Оставлять строки без пометки')},
  {value:'nonCjk',label:labels('Hide Chinese, Japanese and Korean lines','Скрывать китайские, японские и корейские строки')},
];
const languageSetting = field('lyricLanguage','Lyric language filter','Фильтр языка текста',composition,{
  type: 'select',
  options: languageOptions,
});
export const languageOverride: FoliumSetting = {
  key: 'languageOverride', type: 'select', defaultValue: 'inherit',
  label: languageSetting.label,
  options: [{value:'inherit',label:labels('Use the visualizer setting','Как в настройках визуализатора')}, ...languageOptions],
};
export const schema = [
  field('theme','Editor theme','Тема редактора',appearance,choices({dark:'Code Dark',olive:'Reference Olive',night:'Tokyo Night'})),
  field('transparentBg','Transparent background','Прозрачный фон',appearance),
  field('font','Font family','Шрифт',appearance,choices({jetbrains:'JetBrains Mono',system:'System monospace'})),
  field('size','Font size','Размер шрифта',appearance,range(16,54)), field('lineHeight','Line height','Интерлиньяж',appearance,range(1.15,2,0.05)),
  field('opacity','Editor opacity','Непрозрачность фона',appearance,range(0,100)), field('numbers','Line numbers','Номера строк',appearance),
  field('tabs','File tabs','Вкладки',appearance),field('breadcrumbs','Breadcrumbs','Путь файла',appearance),
  field('minimap','Minimap','Мини-карта',appearance),field('status','Status bar','Строка состояния',appearance),
  field('smooth','Typing smoothness','Плавность печати',animation,range(0,100)),
  field('cursor','Cursor style','Форма курсора',animation,choices({bar:'Bar',block:'Block',underline:'Underline'})),
  field('blink','Cursor blinking','Мигание курсора',animation),field('scroll','Scroll smoothing','Сглаживание прокрутки',animation,range(0,100)),
  field('zoom','Camera zoom','Приближение камеры',animation,range(0,100)),field('highlight','Active line','Активная строка',animation),
  field('intensity','Animation intensity','Интенсивность движения',animation,range(0,100)),
  field('mode','Composition','Режим',composition,choices({creative:'Creative',literal:'Literal'})),
  languageSetting,
  field('hideCredits','Hide lyric credits','Скрывать служебные подписи',composition),
  field('density','Code density','Плотность кода',composition,choices({compact:'Compact',medium:'Medium',spacious:'Spacious'})),
  field('template','Template','Шаблон',composition,choices({auto:'Auto',slice:'State and collections',calls:'Selectors and calls',struct:'Control flow',dispatch:'Switch and channels',table:'Map entries'})),
  field('fillPortrait','Fill height in portrait','Заполнять высоту в портретном режиме',composition,{
    description: labels('Uses the full height of tall surfaces. Turn off to apply Maximum visible rows in portrait.', 'Использует всю высоту вертикального окна. Выключи, чтобы применить лимит строк и в портретном режиме.'),
  }),
  field('maxLines','Maximum visible rows','Максимум видимых рядов',composition,range(4,32)),
  field('boilerplate','Surrounding Go boilerplate','Обрамление Go',composition),field('glow','Cursor glow','Свечение курсора',effects),
  field('visualFx','Visual effects preset','Пресет эффектов',effects,choices({cinema:'Cinematic',impact:'Impact',off:'Off'})),
  field('sway','Camera sway','Покачивание камеры',effects,range(0,100)),
  field('filter','Lens and color grade','Фильтры и цветокоррекция',effects,range(0,100)),
  field('letterFx','Letter reveal effects','Эффект появления букв',effects,range(0,100)),
  field('brackets','Matching brackets','Парные скобки',effects),field('glitch','Glitch transitions','Glitch-переходы',effects),
  field('autocomplete','Autocomplete suggestions','Подсказки',effects),field('errors','Decorative diagnostics','Декоративная диагностика',effects),
  field('backgroundFx','Background lighting','Фоновое освещение',effects),field('terminal','Terminal on wide shots','Терминал на общем плане',effects),
];
export function readSettings(values: FoliumSettingValues): Settings {
  return Object.fromEntries(schema.map(f => {
    const v = values[f.key], d = f.defaultValue;
    if (f.type === 'number' && typeof v === 'number' && Number.isFinite(v)) return [f.key, Math.min(f.max!,Math.max(f.min!,v))];
    if (f.type === 'boolean' && typeof v === 'boolean' || f.type === 'select' && f.options?.some(o => o.value === v)) return [f.key,v];
    return [f.key,d];
  })) as Settings;
}
