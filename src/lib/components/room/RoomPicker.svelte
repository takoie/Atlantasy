<script lang="ts">
  import {Check,ChevronDown} from "lucide-svelte"
  type Room={_id:string;name:string;roomNumber:number;accentColor?:string}
  let {room,rooms,mine,onRoom}:{room:Room;rooms:Room[];mine:string|null;onRoom:(id:string)=>void}=$props()
  const id=$props.id()
  let trigger:HTMLButtonElement,panel:HTMLDivElement
  let open=$state(false)
  function place(){
    const rect=trigger.getBoundingClientRect()
    const width=Math.min(320,innerWidth-28)
    panel.style.width=width+"px"
    panel.style.left=Math.max(14,Math.min(rect.left,innerWidth-width-14))+"px"
    panel.style.top=rect.bottom+6+"px"
    panel.style.maxHeight=innerHeight-rect.bottom-24+"px"
  }
  function toggled(){
    open=panel.matches(":popover-open")
    if(open)panel.querySelector<HTMLElement>("[aria-current=true]")?.focus()
  }
  function choose(next:string){
    panel.hidePopover()
    trigger.focus({preventScroll:true})
    onRoom(next)
  }
  function keys(e:KeyboardEvent){
    if(e.key!=="ArrowDown" && e.key!=="ArrowUp")return
    e.preventDefault()
    const list=[...panel.querySelectorAll<HTMLElement>("button")]
    const at=list.indexOf(document.activeElement as HTMLElement)
    list[(at+(e.key==="ArrowDown"?1:-1)+list.length)%list.length]?.focus()
  }
</script>

<svelte:window onresize={()=>open && place()}/>
<button bind:this={trigger} class="trigger" aria-label={`${room.name}. Besøk et annet rom`} aria-expanded={open} popovertarget={id} onclick={place}>
  <span>{room.name}</span><ChevronDown size={18}/>
</button>
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="team-menu" popover="auto" {id} bind:this={panel} ontoggle={toggled} onkeydown={keys}>
  {#each rooms as r (r._id)}
    <button aria-current={r._id===room._id} onclick={()=>choose(r._id)}>
      <i style:background={r.accentColor??"#93abbd"}></i>
      <span>{r.name}</span><small>{r._id===mine?"Mitt rom":"A"+r.roomNumber}</small>
      {#if r._id===room._id}<Check size={16}/>{/if}
    </button>
  {/each}
</div>

<style>
  button{display:flex;gap:10px;align-items:center}
  .trigger{font-size:clamp(18px,2vw,26px);font-weight:750;letter-spacing:-.6px;max-width:100%;text-align:left}
  .trigger:hover,.trigger[aria-expanded=true]{color:var(--link)}
  .trigger :global(svg){flex:none;transition:transform .18s}
  .trigger[aria-expanded=true] :global(svg){transform:rotate(180deg)}
  span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .team-menu{position:fixed;inset:auto;margin:0;padding:7px;overflow:auto;scrollbar-width:thin}
  .team-menu button{width:100%;text-align:left;padding:9px 12px;font-size:14px;font-weight:600;border-radius:11px}
  .team-menu button:is(:hover,:focus-visible,[aria-current=true]){background:var(--wash)}
  .team-menu button[aria-current=true]{color:var(--link)}
  i{height:9px;width:9px;border-radius:50%;flex:none}
  small{margin-left:auto;color:var(--muted);font-size:12px;white-space:nowrap;font-weight:500}
</style>
