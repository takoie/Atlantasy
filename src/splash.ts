import '@fontsource/public-sans/latin-400.css';
import '@fontsource/public-sans/latin-800.css';
import { mount } from 'svelte';
import { invoke } from '@tauri-apps/api/core';
import Splash from './lib/components/Splash.svelte';

mount(Splash, {
  target: document.getElementById('splash')!,
  props: { done: () => void invoke('startup_ready').catch(console.error) },
});
