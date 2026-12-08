import type { FoliumClientApi } from '../types/folium';
import { mount } from './folium/mount';
import { languageOverride, schema } from './settings';
export default function activate(folium: FoliumClientApi) {
  const { settings } = folium.registries.settingsSections.register({
    id: 'lyrics', label: {en:'Lyrics language',ru:'Язык текста'},
    settings: [languageOverride],
  });
  folium.registries.visualizers.register({
    id:'editor', label:{en:'Go Code',ru:'Go Code'}, order:425, settings:schema,
    hostLayers:{background:false,subtitles:false},
    mount:(container,ctx) => mount(container,ctx,folium,settings),
  });
}
