import '@fontsource/public-sans/latin-400.css'
import '@fontsource/public-sans/latin-500.css'
import '@fontsource/public-sans/latin-600.css'
import '@fontsource/public-sans/latin-700.css'
import '@fontsource/public-sans/latin-800.css'
import '../src/app.css'
import {mount} from 'svelte'
import Preview from './Preview.svelte'
mount(Preview, {target: document.getElementById('app')})
