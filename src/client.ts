import type { FoliumClientApi } from '../types/folium';
import { tr } from './i18n';
import { mount } from './folium/mount';
import { languageOverride, schema } from './settings';
export default function activate(folium: FoliumClientApi) {
  const { settings } = folium.registries.settingsSections.register({
    id: 'lyrics', label: tr('Lyrics language', 'Язык текста'),
    settings: [languageOverride],
  });
  folium.registries.visualizers.register({
    id:'editor', label:tr('Go Code', 'Go Code'), order:425, settings:schema,
    hostLayers:{background:true,subtitles:false},
    mount:(container,ctx) => mount(container,ctx,folium,settings),
  });
}
