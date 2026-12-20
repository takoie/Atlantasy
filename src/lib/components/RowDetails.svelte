<script module lang="ts">
  export type UserContext = {role?:string; roomId?:string|null; fplEntryId?:number|null} | null;
  export type RenameRoom = (roomId:string, name:string)=>void;
</script>
<script lang="ts">
  import {ArrowUpRight, Pencil} from "lucide-svelte";
  import type {FunctionReturnType} from "convex/server";
  import type {api} from "../../../convex/_generated/api";

  let {room, team, openTeam, openRoom, currentUser, onUpdateRoomName, currentGw, upcoming, deductHits, visible, form}: {
    room: FunctionReturnType<typeof api.rooms.getLeaderboard>[number] | null;
    team: FunctionReturnType<typeof api.rooms.getIndividualLeaderboard>[number] | null;
    currentUser?: UserContext;
    onUpdateRoomName?: RenameRoom;
    openTeam:(id:number)=>void;
    openRoom?:(id:string)=>void;
    upcoming:boolean;
    deductHits:boolean;
    currentGw:number;
    visible:number[];
    form:(number|undefined)[];
  } = $props();

  let rounds = $state(false);
  let draft = $state<string|null>(null);
  let canEdit = $derived(room && onUpdateRoomName && (currentUser?.role==="admin" ||
    (currentUser?.roomId===room._id && currentUser?.fplEntryId &&
      room.teams.some(t=>t.entryId===currentUser?.fplEntryId))));
  const fmt = (n?:number|null)=>n?.toLocaleString("nb-NO",{maximumFractionDigits:1})??"–";
  function save() {
    const name=draft?.trim();
    if(room && canEdit && name && name!==room.name) onUpdateRoomName?.(room._id,name);
    draft=null;
  }
</script>

<section class="breakdown" aria-label={'Statistikk for '+(room?.name??team?.teamName)}>
  <header>
    <div>
      {#if room}
        A{room.roomNumber}{room.tag && room.tag!=="A"+room.roomNumber ? " · "+room.tag : ""}{room.description ? " · "+room.description : ""}
        {#if canEdit && draft===null}
          <button title="Endre rommets kallenavn" onclick={()=>draft=room.name}><Pencil size={13}/> Endre navn</button>
        {:else if canEdit}
          <form onsubmit={e=>{e.preventDefault();save()}}>
            <input aria-label="Romnavn" bind:value={draft} onkeydown={e=>{if(e.key==="Escape")draft=null}}/>
            <button disabled={!draft?.trim()}>Lagre</button>
            <button type="button" onclick={()=>draft=null}>Avbryt</button>
          </form>
        {:else if currentUser}
          <small>Kun medlemmer med lag i rommet og admin kan endre navn.</small>
        {/if}
      {:else if team}
        {team.managerName} {team.roomName?' · '+team.roomName:''}
        {#if !upcoming && team.currentGwTransfersCost>0}
          <small>Byttekostnad R{currentGw} · {team.currentGwTransfersCost} p {deductHits?'trukket fra':'uten trekk'}</small>
        {/if}
      {/if}
    </div>
    <dl>
      <div><dt>{room?'Live romsnitt':'Runde '+currentGw}</dt><dd>{fmt(upcoming?0:room?.liveAverage??team?.livePoints)}</dd></div>
      <div><dt>{room?.monthName||team?.monthName||'Måned'}</dt><dd>{fmt(room?.monthTotal??team?.monthPoints)}</dd></div>
      <div><dt>Sesong</dt><dd>{fmt(room?.seasonTotal??team?.seasonPoints)}</dd></div>
    </dl>
  </header>
  {#if room}
    <div class="switches">
      <button aria-pressed={!rounds} onclick={()=>rounds=false}>Lag i rommet ({room.teamCount})</button>
      <button aria-pressed={rounds} onclick={()=>rounds=true}>Månedens runder</button>
      {#if openRoom}<button class="profile-link" onclick={()=>openRoom(room._id)}>Besøk klubbrommet <ArrowUpRight size={15}/></button>{/if}
    </div>
    {#if rounds}
      {#each room.monthBreakdown as round}
        <div class="line">
          <b>R{round.gw}</b>
          {#each [round.top1,round.top2] as scorer}
            {#if scorer}
              <button onclick={()=>openTeam(scorer.entryId)}>{room.teams.find(t=>t.entryId===scorer.entryId)?.teamName || scorer.managerName} · {scorer.points} p</button>
            {/if}
          {/each}
          <strong>Snitt {fmt(round.average)}</strong>
        </div>
      {:else}
        <p>Ingen registrerte runder denne måneden.</p>
      {/each}
    {:else}
      {#each room.teams as member,i (member.entryId)}
        <button class="line" onclick={()=>openTeam(member.entryId)}>
          <b class:counts={i<2 && !upcoming} title={i<2 && !upcoming?"Teller i romsnittet":undefined}>{i+1}</b>
          <span>{member.teamName}<small>{member.managerName}</small></span>
          <strong>R{currentGw} · {fmt(upcoming?0:member.effectivePoints??member.currentGwPoints)} p
            {#if !upcoming && member.currentGwTransfersCost>0}<small>Byttekostnad {member.currentGwTransfersCost} p</small>{/if}
          </strong>
          <span>Totalt {fmt(member.totalPoints)} p</span><ArrowUpRight size={15}/>
        </button>
      {:else}
        <p>Ingen lag i dette rommet.</p>
      {/each}
    {/if}
  {:else if team}
    <div class="line">
      {#each visible as gw,i}<span>R{gw} <b>{fmt(form[i])} p</b></span>{/each}
      <button class="profile-link" onclick={()=>openTeam(team.entryId)}>Åpne spillerprofil <ArrowUpRight size={15}/></button>
    </div>
  {/if}
</section>
<style>
  section{background:var(--inset-bg);box-shadow:inset 3px 0 var(--link);padding:12px clamp(12px,4cqw,52px);color:var(--muted);font-size:12px;font-variant-numeric:tabular-nums;border-radius:0 0 12px 12px;overflow-wrap:anywhere}
  header,dl,.line,form,.switches{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap}
  header{justify-content:space-between;padding:4px 0 12px}
  header>div{flex:1 1 180px}
  dl{gap:4cqw}
  dt{font-weight:550}
  dd{font-size:18px;font-weight:750;color:var(--ink)}
  dl div:first-child dd,.line b{color:var(--link)}
  button{display:inline-flex;align-items:center;gap:5px;padding:6px 9px;border-radius:8px;font-weight:600}
  button:hover,button[aria-pressed=true]{background:var(--wash);color:var(--link)}
  .switches{gap:3px;margin-bottom:7px}
  .line{width:100%;text-align:left;border-top:1px solid var(--edge);padding:8px 2px}
  .line>b{min-width:22px;text-align:center;color:var(--muted)}
  .line .counts{background:var(--wash);color:var(--link);border-radius:6px;line-height:22px}
  .line strong,button.profile-link{margin-left:auto;color:var(--link)}
  .line span:first-of-type,.line button{color:var(--ink)}
  .line button:hover{color:var(--link)}
  small{display:block;font-size:11px;color:var(--muted)}
  input{padding:6px;background:var(--surface);color:var(--ink);border-radius:6px;max-width:100%}
  @media(prefers-reduced-motion:no-preference){section{animation:enter .18s ease-out}}
  @keyframes enter{from{opacity:0;transform:translateY(-5px)}}
</style>
