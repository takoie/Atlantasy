<script lang="ts">
  import RowDetails, {type UserContext, type RenameRoom} from "./RowDetails.svelte";
  import {tick} from "svelte";
  import {Users, Shirt, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownRight, Minus, Search, Star} from "lucide-svelte";
  import {formWindow, formScores} from "$lib/utils/formWindow";
  import type {FunctionReturnType} from "convex/server";
  import type {api} from "../../../convex/_generated/api";

  type Rooms = FunctionReturnType<typeof api.rooms.getLeaderboard>;
  type Teams = FunctionReturnType<typeof api.rooms.getIndividualLeaderboard>;
  type History = FunctionReturnType<typeof api.rooms.getLeagueFunStats>;

  let {currentGw, week = currentGw, pending = false, monthRounds = [], deductHits = true, rooms, teams, history, period, busy, favorite, selectedRoomId, openTeam, openRoom, currentUser, onUpdateRoomName}: {
    currentGw: number;
    week?: number;
    pending?: boolean;
    monthRounds?: number[];
    deductHits?: boolean;
    rooms: Rooms;
    teams: Teams;
    history?: History;
    period: "month" | "season" | "live";
    busy: boolean;
    favorite?: number | null;
    selectedRoomId?: string | null;
    openTeam: (id: number) => void;
    openRoom?: (id: string) => void;
    currentUser?: UserContext;
    onUpdateRoomName?: RenameRoom;
  } = $props();

  let showRooms = $state(true);
  let search = $state("");
  let offset = $state(0);
  let scope = $derived(period === "live" ? "Runde" : period === "month" ? "Måned" : "Totalt");
  let rounds = $derived((showRooms ? history?.roomRankGraphGws : history?.rankGraphGws) ?? []);
  $effect(() => { if (period !== "season") offset = 0; });
  let visible = $derived(formWindow(period, week, monthRounds, rounds, offset));
  let upcoming = $derived(period === "live" && (pending || week > currentGw));
  let rows = $derived.by(() => {
    const graph = showRooms ? history?.roomRankGraph : history?.rankGraph;
    const series = new Map((graph ?? []).map(s => [showRooms ? s.teamName : s.entryId, s.points]));
    const records = showRooms ? rooms : teams;
    return records.map(item => {
      const room = "_id" in item ? item : null;
      const team = "entryId" in item ? item : null;
      const name = room?.name ?? team?.teamName ?? "";
      const pts = series.get(room ? "A" + room.roomNumber : team!.entryId) ?? [];
      const last = pts.at(-1), prev = pts.at(-2);
      const delta = prev && last ? prev.rank - last.rank : null;
      const live = upcoming ? 0 : room?.liveAverage ?? team?.livePoints ?? 0;
      const {form, avg} = formScores(visible, pts, period === "live" ? live : undefined,
        period === "month" ? room?.monthBreakdown : undefined);
      const total = period === "live" ? live : period === "month"
        ? room?.monthTotal ?? team?.monthPoints : room?.seasonTotal ?? team?.seasonPoints;
      const keywords = [name, team?.managerName, team?.roomName, team?.roomTag, room?.tag,
        ...(room?.teams.map(t => t.teamName) ?? [])].join(" ").toLowerCase();
      return {room,team,name,delta:upcoming ? null : delta,form,avg,total,keywords,rank:upcoming ? null : item.rank};
    });
  });
  let filtered = $derived(rows.filter(r =>
    (!selectedRoomId || (r.room?._id ?? r.team?.roomId) === selectedRoomId) &&
    r.keywords.includes(search.toLowerCase().trim())
  ));
  const fmt = (n?:number|null) => n == null ? "–" : n.toLocaleString("nb-NO",{maximumFractionDigits:1});
  function heat(p?:number|null) {
    return p == null ? 0 : p < 35 ? 1 : p < 45 ? 2 : p < 55 ? 3 : p < 65 ? 4 : p < 75 ? 5 : 6;
  }
  function changeTable(isRoom:boolean) {
    expanded = null;
    showRooms = isRoom;
    search = "";
    offset = 0;
  }

  let expanded = $state<string | number | null>(null);
  let container: HTMLDivElement;
  async function showDetails(id:string | number) {
    expanded = id;
    await tick();
    const button = container?.querySelector<HTMLButtonElement>('.data[aria-expanded=true]');
    button?.focus({preventScroll:true});
    button?.scrollIntoView({block:'nearest'});
    button?.nextElementSibling?.querySelector('header')?.scrollIntoView({block:'nearest'});
  }
  export function revealRoom(id:string) {
    changeTable(true);
    showDetails(id);
  }
</script>
{#snippet movement(n:number|null)}
  <span class="move" class:up={n!=null && n>0} class:down={n!=null && n<0} title={n==null?"Ingen tidligere plassering":n===0?"Uendret sesongplassering":Math.abs(n)+" "+(Math.abs(n)===1?"plass":"plasser")+(n!=null && n>0?" opp":" ned")+" siden forrige runde"}>
    {#if n!=null && n>0}<ArrowUpRight size={15}/>{n}
    {:else if n!=null && n<0}<ArrowDownRight size={15}/>{-n}
    {:else if n===0}<Minus size={13}/>
    {:else}··{/if}
  </span>
{/snippet}

<div class="form-table" bind:this={container}>
    <div class="toolbar">
      <div class="tabs">
        <button aria-pressed={showRooms} onclick={()=>changeTable(true)}><Users size={16}/>Romkrigen</button>
        <button aria-pressed={!showRooms} onclick={()=>changeTable(false)}><Shirt size={16}/>Alle mot alle</button>
      </div>
      <label><Search size={15}/><input type="search" bind:value={search} placeholder={showRooms?'Søk etter rom eller lag':'Søk etter lag eller rom'} aria-label="Søk i formtabell"/></label>
    </div>
    <div class="tablewrap" class:weekly={period==="live"} class:seasonal={period==="season"} style:--count={Math.max(1,visible.length)} style:--space={Math.max(10,Math.min(43,visible.length * 7))+"%"} aria-busy={busy}>
      <div class="gridrow columns">
        <span>#</span><span title="Endring i sesongplassering">+/−</span>
        <span class="name">{showRooms?'Rom':'Lag'}</span>
        <span class="roomtag">{showRooms?'Lag':'Rom'}</span>
        <div class="scores">
          {#if period === "season"}
            <button aria-label="Tidligere runder" disabled={offset+6>=rounds.length} onclick={()=>offset++}><ChevronLeft size={15}/></button>
          {/if}
          {#each visible as g}<span>R{g}</span>{:else}<span>Ingen runder</span>{/each}
          {#if period === "season"}
            <button aria-label="Nyere runder" disabled={!offset} onclick={()=>offset--}><ChevronRight size={15}/></button>
          {/if}
        </div>
        <span class="avg" title="Snitt av rundene som vises">Snitt</span>
        <span class="num">{scope}</span>
      </div>
      {#each filtered as row (row.room?._id??row.team?.entryId)}
        {@const {room,team}=row}
        {@const id=room?._id ?? team!.entryId}
        <button aria-expanded={expanded===id} class="gridrow data" class:podium={row.rank != null && row.rank <= 3} class:glint={row.rank != null && row.rank <= 3} data-rank={row.rank} class:follow={team && favorite===team.entryId}
          onclick={()=>expanded===id ? expanded=null : showDetails(id)}
          onkeydown={e=>{if(e.key==="Escape") expanded=null}}>
          <span class="rank">{row.rank??"–"}</span>
          {@render movement(row.delta)}
          <span class="name" title={row.name}>
            {#if team && favorite===team.entryId}<Star size={15} fill="currentColor"/>
            {:else if room}<Users size={16} color={room.accentColor}/>
            {:else if team}<Shirt size={17} color={team.roomColor} fill={team.roomColor+'25'}/>{/if}
            <strong>{row.name}</strong><i class="caret"></i>
          </span>
          <span class="roomtag" title={room?.name??team?.roomName}>{room?room.teamCount:team?.roomId?team.roomName:'–'}</span>
          <span class="scores">
            {#each row.form as val,i}
              <span class={'value h'+heat(val)} title={'Runde '+visible[i]+' · '+fmt(val)+' p'}>{fmt(val)}</span>
            {/each}
          </span>
          <span class="avg">{fmt(row.avg)}</span><strong class="num" title={team && deductHits && team.currentGwTransfersCost ? "Byttekostnad denne runden: −"+team.currentGwTransfersCost+" p" : undefined}>{fmt(row.total)}</strong>
        </button>
        {#if expanded===id}
          <RowDetails {room} {team} {openTeam} {openRoom} {currentUser} {onUpdateRoomName} {upcoming}
            {visible} form={row.form} currentGw={upcoming?week:currentGw} {deductHits}/>
        {/if}
      {:else}
        <p class="notice">{busy?'Henter tabellen …':'Ingen treff'}</p>
      {/each}
    </div>
    <div class="legend">
      <span>{showRooms?'Snitt av rommets to beste per runde':'Endring i sesongplassering fra forrige runde'} · {filtered.length} av {rows.length}{deductHits?' · Byttekostnader trukket fra':''}</span>
      <span>Lav {#each [1,2,3,4,5,6] as h}<i class={'h'+h}></i>{/each} Høy</span>
    </div>
</div>
<style>
  .caret{width:6px;height:6px;border:solid var(--muted);border-width:0 1.5px 1.5px 0;transform:rotate(45deg);flex:none;margin:-3px 3px 0 0;transition:transform .18s}
  .data[aria-expanded=true] .caret{transform:rotate(225deg);margin-top:3px;border-color:var(--link)}
  .data[aria-expanded=true]{box-shadow:inset 3px 0 var(--link);background-color:var(--wash)}

  .form-table{container-type:inline-size}
  .toolbar,.tabs,.tabs button,label,.name,.move,.legend,.legend span{display:flex;align-items:center}
  .notice{padding:24px;text-align:center;color:var(--muted)}
  .scores button:last-child{grid-column:-2}
  button:disabled{opacity:.4}
  label:focus-within{border-color:var(--link)}
  .toolbar,.legend{justify-content:space-between;gap:10px}
  .toolbar{margin:18px 0 12px}
  .tabs{gap:4px;background:var(--surface-2);padding:4px;border-radius:11px}
  .tabs button{gap:8px;font-weight:700;font-size:13px;color:var(--muted);padding:9px 15px;border-radius:8px;transition:background .18s}
  .tabs button[aria-pressed=true]{background:var(--accent);color:#132922}
  .tabs button:hover:not([aria-pressed=true]){background:var(--wash)}
  label{border-radius:8px;padding:8px 12px;background:var(--surface);gap:9px;color:var(--muted);border:1px solid var(--edge)}
  input{background:transparent;color:var(--ink);font-size:12px;width:184px;outline:none}
  .tablewrap{border:1px solid var(--edge);background:var(--surface);border-radius:12px}
  .gridrow{display:grid;align-items:center;width:100%;grid-template-columns:30px 44px minmax(0,1fr) 15% var(--space) 7% 8%;gap:4px;font-size:13px;text-align:center;padding:0 13px}
  .tablewrap[aria-busy=true] .data{opacity:.6}
  .columns{position:sticky;top:var(--table-top,0px);z-index:2;font-size:11px;font-weight:700;color:var(--muted);background:var(--surface-2);border-radius:11px 11px 0 0;height:39px}
  .data{scroll-margin-top:42px;border-top:1px solid var(--hairline);height:43px}
  /* Gull, sølv og bronse: medalje på plassen, svak farge fra venstre og et lysglimt rundt raden. */
  .data[data-rank="1"]{--medal:#f0cf7d;--glint-time:7s}
  .data[data-rank="2"]{--medal:#c9d6e6;--glint-time:8s;--glint-delay:-3s}
  .data[data-rank="3"]{--medal:#e0a37e;--glint-time:9s;--glint-delay:-6s}
  .podium{
    --glint-color:var(--medal);
    background:linear-gradient(90deg,color-mix(in srgb,var(--medal) 17%,transparent),color-mix(in srgb,var(--medal) 4%,transparent) 45%,transparent 75%);
    transition:box-shadow .25s
  }
  .podium[data-rank="1"]{box-shadow:0 0 20px color-mix(in srgb,var(--medal) 13%,transparent)}
  .podium:hover{box-shadow:0 0 22px color-mix(in srgb,var(--medal) 26%,transparent)}
  .data .num{color:var(--medal,var(--ink))}
  .data .rank{color:var(--ink);font-weight:800}
  .podium .rank{
    justify-self:center;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;font-size:12px;color:var(--on-medal,#231c10);
    background:radial-gradient(circle at 32% 26%,color-mix(in srgb,var(--medal) 45%,white),var(--medal) 48%,color-mix(in srgb,var(--medal) 72%,black));
    box-shadow:0 1px 5px #0006
  }
  .data:last-child{border-radius:0 0 11px 11px}
  .data:not(.podium):is(:hover,.follow){background:var(--wash)}
  .data.follow{box-shadow:inset 3px 0 var(--accent)}
  .data.follow .name{color:var(--link)}
  .name{text-align:left;gap:9px;min-width:0}
  .name :global(svg){flex-shrink:0}
  .name strong{font-size:14px;letter-spacing:-.25px}
  .name strong,.roomtag{text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
  .rank{font-weight:700;color:var(--muted)}
  .move{gap:1px;font-weight:700;font-size:12px;justify-content:center;color:var(--muted)}
  .up{color:var(--positive)}.down{color:var(--negative)}
  .roomtag{text-align:left;padding-right:6px;color:var(--muted);font-size:11px}
  .scores{display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));align-items:center;gap:4px}
  .scores button{display:grid;place-items:center;height:26px}
  .scores button:hover:not(:disabled){color:var(--ink);background:var(--hairline);border-radius:4px}
  .value{line-height:29px;border-radius:5px;font-weight:600;font-size:12px}
  .seasonal .scores{grid-template-columns:16px repeat(var(--count),minmax(0,1fr)) 16px}
  .seasonal .value:first-child{grid-column:2}
  .weekly .avg{visibility:hidden}
  .scores .value{min-width:0}
  .scores:empty::before{content:"–";color:var(--muted)}
  .h1{background:var(--heat-1);color:var(--heat-low)}.h2{background:var(--heat-2);color:var(--heat-low)}
  .h3{background:var(--heat-3);color:var(--heat-low)}.h4{background:var(--heat-4);color:var(--heat-low)}
  .h5{background:var(--heat-5);color:var(--heat-high)}.h6{background:var(--heat-6);color:var(--heat-high)}
  .avg{color:var(--muted)}
  .num{text-align:right;padding-right:6px}
  strong.num{font-size:15px}
  .legend{font-size:11px;color:var(--muted);margin:14px 0 20px}
  .legend span{gap:4px}
  .legend i{width:18px;height:10px;border-radius:2px}
  @container(max-width:860px){
    .gridrow{grid-template-columns:26px 36px minmax(0,1fr) var(--space) 8% 10%;padding:0 9px}
    .roomtag{display:none}
    .name strong{font-size:13px}
    .scores{gap:2px}
  }
  @container(max-width:600px){
    .gridrow{grid-template-columns:21px 28px minmax(0,1fr) var(--space) 12%;padding:0 3px;gap:1px}
    .seasonal .scores{grid-template-columns:12px repeat(var(--count),minmax(0,1fr)) 12px;gap:1px}
    .value,.columns{font-size:9px}
    .podium .rank{width:19px;height:19px;font-size:10px}
    .avg,.name :global(svg),.legend span:nth-child(2){display:none}
    .name strong,strong.num,.move{font-size:11px}
    .num{padding-right:1px}
    .toolbar{flex-wrap:wrap}
    label,input{width:100%}
  }
</style>
