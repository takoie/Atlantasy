<script lang="ts">
  // Minimer, maksimer og lukk, helt oppe i hjørnet. Brukes både i topplinjen og før innlogging.
  import { Minus, Square, Copy, X } from "lucide-svelte";
  import { onMount } from "svelte";
  import { isTauri } from "@tauri-apps/api/core";
  import { getCurrentWindow } from "@tauri-apps/api/window";

  let isMaximized = $state(false);
  // Nettleseren har ingen Tauri-vindushåndtak.
  const win = isTauri() ? getCurrentWindow() : null;

  async function run(what: string, action: () => Promise<void> | undefined) {
    try {
      await action();
    } catch (err) {
      console.error(`Kunne ikke ${what} vinduet:`, err);
    }
  }
  async function syncState() {
    if (win) isMaximized = await win.isMaximized();
  }
  export function toggleMaximize() {
    return run("maksimere", async () => {
      if (!win) return;
      if (await win.isFullscreen()) await win.setFullscreen(false);
      await win.toggleMaximize();
      await syncState();
    });
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.key !== "F11") return;
    e.preventDefault();
    void run("bytte fullskjerm for", async () => {
      if (!win) return;
      await win.setFullscreen(!(await win.isFullscreen()));
      await syncState();
    });
  }

  onMount(() => {
    if (!win) return;
    void run("lese", syncState);
    const resized = win.onResized(() => void run("lese", syncState));
    resized.catch(console.warn);
    return () => void resized.then(stop => stop(), () => {});
  });
</script>

<svelte:window {onkeydown} />

<div class="window-buttons titlebar-no-drag">
  <button type="button" title="Minimer" aria-label="Minimer" onclick={() => run("minimere", () => win?.minimize())}><Minus size={14}/></button>
  <button type="button" title={isMaximized ? "Gjenopprett" : "Maksimer"} aria-label={isMaximized ? "Gjenopprett" : "Maksimer"} onclick={toggleMaximize}>
    {#if isMaximized}<Copy size={12} class="rotate-180"/>{:else}<Square size={12}/>{/if}
  </button>
  <button type="button" class="close" title="Lukk" aria-label="Lukk" onclick={() => run("lukke", () => win?.close())}><X size={16}/></button>
</div>

<style>
  .window-buttons{position:absolute;top:0;right:0;display:flex}
  button{display:grid;place-items:center;width:46px;height:32px;color:var(--muted);transition:background-color .15s,color .15s}
  button:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 10%,transparent)}
  .close:hover{color:white;background:#e5484d}
</style>
