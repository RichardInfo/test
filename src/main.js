import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'

/*
 * DSFR
 */
import '@gouvfr/dsfr/dist/utility/utility.min.css';
import '@gouvfr/dsfr/dist/utility/icons/icons.min.css';
import '@gouvfr/dsfr/dist/dsfr.min.css';
import pack from '@gouvfr/dsfr/package.json';
const version = pack.version;
/*
 * CliR
 */
//import '@clirAssets/css/clir-dsfr.css';
//import getDsfrColors from './colors';
//import getDsfrIcons from './icons';
//import getArtworks from './artworks';


createApp(App).mount('#app')
