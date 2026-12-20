<script lang="ts">
  import { Check, ChevronDown, Search } from 'lucide-svelte'
  import { tick } from 'svelte'
  import type { FunctionReturnType } from 'convex/server'
  import type { api } from '../../../../convex/_generated/api'
  type Team=FunctionReturnType<typeof api.rooms.getIndividualLeaderboard>[number]
  let {team,list,onTeam}:{team:Team;list:Team[];onTeam:(id:number)=>void}=$props()
  const id=$props.id()
  let trigger:HTMLButtonElement, panel:HTMLDivElement, search:HTMLInputElement
  let open=$state(false), query=$state(""), cursor=$state(0)
  let matches=$derived(list.filter(t=>[t.teamName,t.roomName,t.managerName].join(" ").toLowerCase().includes(query.trim().toLowerCase())))
  function place(){
    const rect=trigger.getBoundingClientRect()
    const width=Math.min(374,innerWidth-28)
    const below=innerHeight-rect.bottom-18
    const above=rect.top-18
    const up=below<280 && above>below
    panel.style.width=width+"px"
    panel.style.left=Math.max(14,Math.min(rect.left,innerWidth-width-14))+"px"
    panel.style.maxHeight=Math.min(416,up?above:below)+"px"
    panel.style.top=up?"auto":rect.bottom+6+"px"
    panel.style.bottom=up?innerHeight-rect.top+6+"px":"auto"
  }
  async function highlight(index:number){
    cursor=Math.max(0,Math.min(matches.length-1,index))
    await tick()
    panel.querySelectorAll('[role=option]')[cursor]?.scrollIntoView({block:"nearest"})
  }
  async function show(){
    if(open){panel.hidePopover();return}
    query=""
    place()
    panel.showPopover()
    open=true
    await tick()
    search.focus({preventScroll:true})
    void highlight(list.findIndex(t=>t.entryId===team.entryId))
  }
  function choose(item:Team){
    panel.hidePopover()
    trigger.focus({preventScroll:true})
    onTeam(item.entryId)
  }
  function keys(e:KeyboardEvent){
    if(e.isComposing)return
    if(e.key==="Tab"){panel.hidePopover();return}
    if(e.key==="ArrowDown" || e.key==="ArrowUp"){
      e.preventDefault()
      void highlight(cursor+(e.key==="ArrowDown"?1:-1))
    }
    if(e.key==="Enter" && matches[cursor]){e.preventDefault();choose(matches[cursor])}
    if(e.key==="Escape"){e.preventDefault();panel.hidePopover();trigger.focus()}
  }
  $effect(()=>{
    if(!open)return
    const scroll=(e:Event)=>{if(!panel.contains(e.target as Node))place()}
    window.addEventListener("resize",place)
    document.addEventListener("scroll",scroll,true)
    return ()=>{window.removeEventListener("resize",place);document.removeEventListener("scroll",scroll,true)}
  })
</script>

<button bind:this={trigger} class="team-trigger" aria-label="Velg lag" aria-expanded={open} aria-controls={id} aria-haspopup="listbox"
  popovertarget={id+"-panel"} popovertargetaction="toggle" onclick={e=>{e.preventDefault();void show()}}>
  <span>{team.teamName}</span><ChevronDown size={18}/>
</button>
<div class="team-menu" popover="auto" id={id+"-panel"} bind:this={panel} ontoggle={()=>open=panel.matches(':popover-open')}>
  <label><Search size={16}/>
    <input bind:this={search} role="combobox" aria-label="Søk etter lag, manager eller rom" placeholder="Søk etter lag, manager eller rom"
      aria-autocomplete="list" aria-expanded={open} aria-controls={id} aria-activedescendant={matches[cursor]?id+'-'+cursor:undefined}
      bind:value={query} oninput={()=>highlight(0)} onkeydown={keys}/>
  </label>
  <div class="options" id={id} role="listbox" aria-label="Lag">
    {#each matches as t,i (t.entryId)}
      <button role="option" id={id+'-'+i} class:cursor={cursor===i} aria-selected={t.entryId===team.entryId}
        tabindex="-1" onclick={()=>choose(t)}>
        <i style:background={t.roomColor||'#93abbd'}></i>
        <span><strong>{t.teamName}</strong><small>{t.managerName} · {t.roomName??'Uten rom'}</small></span>
        {#if t.entryId===team.entryId}<Check size={17}/>{/if}
      </button>
    {:else}<p>Ingen treff</p>{/each}
  </div>
</div>

<style>
  button,label{display:flex;gap:10px;align-items:center}
  .team-trigger{font-size:clamp(18px,2vw,26px);font-weight:750;letter-spacing:-.6px;max-width:100%;text-align:left}
  .team-trigger:hover,.team-trigger[aria-expanded=true]{color:var(--link)}
  .team-trigger :global(svg){flex:none;transition:transform .18s}
  .team-trigger[aria-expanded=true] :global(svg){transform:rotate(180deg)}
  span,strong,small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .team-menu{position:fixed;inset:auto;margin:0;padding:7px;overflow:hidden}
  .team-menu:popover-open{display:flex;flex-direction:column;gap:5px}
  label{padding:10px;color:var(--muted)}
  input{background:none;width:100%;font-size:13px;outline:none;color:var(--ink)}
  .options{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
  .options button{width:100%;text-align:left;padding:10px 12px;font-size:14px;border-radius:11px}
  .options .cursor,.options button:hover{background:var(--wash)}
  .options button[aria-selected=true]{background:var(--wash);color:var(--link)}
  i{height:9px;width:9px;border-radius:50%;flex:none}
  span{flex:1}
  small,p{color:var(--muted);font-size:12px}
  p{text-align:center;padding:20px}
</style>
