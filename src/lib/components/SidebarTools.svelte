<script module lang="ts">
  import "../../themes.css";
  const choices = [
    {id:"green", name:"Grønn", color:"#88df91"},
    {id:"blue", name:"Blå", color:"#77baff"},
    {id:"light", name:"Lys", color:"#fff"}
  ] as const;
  export type Theme = typeof choices[number]["id"];
  const key = "atlantasy.palette";
  function readTheme(): Theme {
    try { return choices.find(c=>c.id===localStorage.getItem(key))?.id ?? "green"; }
    catch { return "green"; }
  }
  // Lokal kopi, så riktig tema vises før profilen er hentet. Valget på brukeren gjelder.
  function applyTheme(id: Theme) {
    document.documentElement.dataset.palette = id;
    try { localStorage.setItem(key,id); } catch { /* Tilgjengelig i denne økten. */ }
  }
  document.documentElement.dataset.palette = readTheme();
</script>
<script lang="ts">
  import {Sun, Check, Palette, Shield, ArrowDownToLine, RefreshCw, X} from "lucide-svelte";
  import {version} from "../../../package.json";

  let {onSync, isSyncing = false, onAdmin, onCheckForUpdates, theme, onThemeChange}: {
    onSync?: ()=>void;
    isSyncing?: boolean;
    onAdmin?: ()=>void;
    onCheckForUpdates?: ()=>void;
    theme?: Theme;
    onThemeChange?: (theme: Theme)=>void;
  } = $props();

  let selected = $state(readTheme());
  $effect(() => {
    if (theme) applyTheme(selected = theme);
  });
  let choosing = $state(false);
  let trigger: HTMLButtonElement;

  function closeThemes() {
    choosing = false;
    trigger.focus({preventScroll:true});
  }

  function choose(id: Theme) {
    applyTheme(selected = id);
    onThemeChange?.(id);
    closeThemes();
  }
</script>

<div class="tools" role="group" aria-label={choosing?"Velg tema":"Verktøy"}
  onfocusout={e=>{if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) choosing=false}}>
  <button bind:this={trigger} aria-expanded={choosing} title={choosing?"Lukk temavalg":"Velg tema"}
    aria-label={choosing?"Lukk temavalg":"Velg tema"} onclick={()=>choosing=!choosing}
    onkeydown={e=>{if(e.key==="Escape") closeThemes()}}>
    {#if choosing}<X size={17}/>{:else}<Palette size={17}/>{/if}
  </button>
  {#if choosing}
    {#each choices as choice}
      <button title={choice.name} aria-label={choice.name} aria-pressed={selected===choice.id}
        onkeydown={e=>{if(e.key==="Escape")closeThemes()}} onclick={()=>choose(choice.id)}>
        {#if choice.id==="light"}<Sun size={17}/>
        {:else}<i style:background={choice.color}>{#if selected===choice.id}<Check size={12} strokeWidth={3}/>{/if}</i>{/if}
      </button>
    {/each}
  {:else}
    {#if onSync}
      <button class="refresh" title={isSyncing?"Synker ligadata …":"Synk ligadata"} aria-label={isSyncing?"Synker ligadata":"Synk ligadata"} disabled={isSyncing} onclick={onSync}><RefreshCw size={17}/></button>
    {/if}
    {#if onAdmin}
      <button title="Åpne administratorpanelet" aria-label="Admin" onclick={onAdmin}><Shield size={17}/></button>
    {/if}
    {#if onCheckForUpdates}
      <button class="version" title="Se etter oppdateringer" aria-label={'v'+version+' – se etter oppdateringer'} onclick={onCheckForUpdates}>
        <ArrowDownToLine size={14}/><span>v{version}</span>
      </button>
    {:else}
      <small title="Forhåndsvisning · Oppdateringer er tilgjengelige i Windows-appen">v{version}</small>
    {/if}
  {/if}
</div>
<style>
  .tools,i{display:flex;align-items:center;justify-content:center}
  .tools{gap:2px;margin-top:10px;color:var(--muted)}
  i{width:16px;height:16px;border-radius:50%;color:#102536}
  :global(.shell .side-menu) .tools button{margin:0;padding:0;width:34px;height:34px;gap:5px;justify-content:center;border-radius:11px;font-size:12px}
  :global(.shell .side-menu) .tools .version{width:auto;padding:0 7px}
  :global(.shell .side-menu) .tools button:is(:hover,[aria-pressed=true]){background:var(--wash);color:var(--link)}
  .refresh:disabled :global(svg){animation:spin 1s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  small{font-size:12px;padding:0 8px}
  @media(min-width:901px){
    :global(.compact) .tools{flex-direction:column}
    :global(.compact) .tools small{font-size:10px}
  }
</style>