<script lang="ts">
  import {Lock} from "lucide-svelte"
  import {COLORS,EXTRAS,FLOORS,FURNITURE,LOCKS,MAX_BADGES,MAX_STATS,MOTTO_MAX,PETS,SHAPES,STATS,SYMBOLS,VIEWS,WALLS,type BadgeKey,type RoomDesign} from "../../../../convex/roomDesign"
  import {BADGES} from "$lib/room/art"
  import RoomBadge from "./RoomBadge.svelte"
  let {design,saved,earned,dirty,busy,error,onChange,onSave,onClose}:{
    design:RoomDesign
    saved:RoomDesign
    earned:BadgeKey[]
    dirty:boolean
    busy:boolean
    error:string
    onChange:<K extends keyof RoomDesign>(key:K,value:RoomDesign[K])=>void
    onSave:()=>void
    onClose:()=>void
  }=$props()
  const tabs=[["rom","Rom"],["ting","Ting"],["vapen","Våpen"],["vis","Vis frem"]] as const
  let tab=$state<typeof tabs[number][0]>("rom")

  function locked(field:string,value:string){
    const lock=LOCKS[field+"."+value]
    return lock && saved[field as "view"]!==value && !earned.includes(lock.badge) ? lock : null
  }
  /** Fjerner valget, eller legger det til og skyver ut det eldste når det er fullt. */
  function toggle<T>(list:T[],value:T,max:number){
    return list.includes(value) ? list.filter(x=>x!==value) : [...list,value].slice(-max)
  }
</script>

{#snippet choices(title:string,field:"wall"|"floor"|"view"|"furniture"|"pet"|"extra"|"shape"|"symbol",options:Record<string,string>)}
  <fieldset>
    <legend>{title}</legend>
    <div class="row">
      {#each Object.entries(options) as [key,label]}
        {@const lock=locked(field,key)}
        <button type="button" class="choice" aria-pressed={design[field]===key} disabled={!!lock} onclick={()=>onChange(field,key as never)}>
          {#if lock}<Lock size={12}/>{/if}<span>{label}{#if lock}<small>{lock.how}</small>{/if}</span>
        </button>
      {/each}
    </div>
  </fieldset>
{/snippet}

<section class="editor" aria-label="Innred rommet">
  <nav aria-label="Innredning">
    {#each tabs as [key,label]}<button type="button" aria-pressed={tab===key} onclick={()=>tab=key}>{label}</button>{/each}
  </nav>
  <div class="options">
    {#if tab==="rom"}
      <fieldset>
        <legend>Romfarge</legend>
        <div class="row">
          {#each Object.entries(COLORS) as [key,[name,hex]]}
            <button type="button" class="swatch" style:--c={hex} aria-label={name} title={name} aria-pressed={design.color===key} onclick={()=>onChange("color",key as RoomDesign["color"])}></button>
          {/each}
        </div>
      </fieldset>
      {@render choices("Vegg","wall",WALLS)}
      {@render choices("Gulv","floor",FLOORS)}
      {@render choices("Utsikt","view",VIEWS)}
    {:else if tab==="ting"}
      {@render choices("Møbel","furniture",FURNITURE)}
      {@render choices("Maskot","pet",PETS)}
      {@render choices("Pynt","extra",EXTRAS)}
    {:else if tab==="vapen"}
      {@render choices("Form","shape",SHAPES)}
      {@render choices("Symbol","symbol",SYMBOLS)}
      <fieldset>
        <legend><label for="motto">Motto</label></legend>
        <input id="motto" maxlength={MOTTO_MAX} placeholder="Alltid klare, aldri startet" value={design.motto} oninput={e=>onChange("motto",e.currentTarget.value)}/>
        <small class="count">{design.motto.length} av {MOTTO_MAX} tegn</small>
      </fieldset>
    {:else}
      <fieldset>
        <legend>Merker på veggen ({design.badges.length} av {MAX_BADGES})</legend>
        <div class="row">
          {#each earned as key}
            <button type="button" class="pick" aria-label={BADGES[key].name} title={BADGES[key].name} aria-pressed={design.badges.includes(key)}
              onclick={()=>onChange("badges",toggle(design.badges,key,MAX_BADGES))}><RoomBadge badge={key}/></button>
          {:else}<small>Rommet har ingen merker ennå.</small>{/each}
        </div>
      </fieldset>
      <fieldset>
        <legend>Tall øverst på siden ({design.stats.length} av {MAX_STATS})</legend>
        <div class="row">
          {#each Object.entries(STATS) as [key,label]}
            <button type="button" class="choice" aria-pressed={design.stats.includes(key as keyof typeof STATS)}
              onclick={()=>onChange("stats",toggle(design.stats,key as keyof typeof STATS,MAX_STATS))}>{label}</button>
          {/each}
        </div>
      </fieldset>
    {/if}
  </div>
  <footer>
    {#if error}<p role="alert">{error}</p>{/if}
    <button type="button" class="save" disabled={!dirty||busy} onclick={onSave}>{busy?"Lagrer …":"Lagre rommet"}</button>
    <button type="button" onclick={onClose}>{dirty?"Forkast":"Ferdig"}</button>
  </footer>
</section>

<style>
  .editor{background:var(--inset-bg);border-radius:18px;padding:14px 16px;display:flex;flex-direction:column;min-height:0}
  nav{display:flex;flex-wrap:wrap;gap:2px;margin-bottom:12px}
  nav button{font-size:13px;font-weight:650;padding:8px 12px;border-radius:20px;color:var(--muted)}
  nav button:hover{color:var(--ink);background:var(--hairline-soft)}
  nav button[aria-pressed=true]{background:var(--wash);color:var(--link)}
  .options{flex:1}
  fieldset{margin-bottom:16px;min-width:0}
  legend{font-size:12px;color:var(--muted);margin-bottom:7px}
  .row{display:flex;flex-wrap:wrap;gap:6px}
  .choice{display:flex;align-items:center;gap:7px;text-align:left;font-size:13px;font-weight:600;line-height:1.25;padding:8px 12px;border-radius:11px;background:var(--surface);color:var(--ink)}
  .choice:hover:not(:disabled){background:var(--raised)}
  .choice[aria-pressed=true]{background:var(--accent);color:#122821}
  .choice:disabled{color:var(--muted);background:none;box-shadow:inset 0 0 0 1px var(--edge)}
  small{display:block;font-size:11px;font-weight:500;color:var(--muted)}
  .swatch{width:34px;height:34px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px #0003}
  .swatch[aria-pressed=true]{outline:2px solid var(--ink);outline-offset:2px}
  .pick{width:56px;border-radius:14px;padding:4px}
  .pick:hover{background:var(--hairline-soft)}
  .pick[aria-pressed=true]{background:var(--wash);box-shadow:inset 0 0 0 2px var(--link)}
  input{width:100%;background:var(--surface);color:var(--ink);padding:9px 11px;border-radius:10px;font-size:14px;border:1px solid var(--field-edge)}
  .count{margin-top:5px}
  footer{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  footer p{flex-basis:100%;color:var(--negative);font-size:12px}
  footer button{font-size:13px;font-weight:650;padding:9px 14px;border-radius:11px;color:var(--muted)}
  footer button:hover{color:var(--ink)}
  footer .save{background:var(--accent);color:#122821}
  footer .save:hover{color:#122821}
  footer .save:disabled{opacity:.45}
</style>
