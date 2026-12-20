<script lang="ts">
  import type { Snippet } from "svelte";
  import { Crown, Trophy, Sparkles, CalendarDays } from "lucide-svelte";
  import { useQuery } from "$lib/convex.svelte";
  import { api } from "../../../convex/_generated/api";
  import type {UserContext, RenameRoom} from "./RowDetails.svelte";
  let table = $state<{revealRoom:(id:string)=>void}>();
  import FormTable from "./FormTable.svelte";
  import LeagueStatsPanel from "./LeagueStatsPanel.svelte";

  type Period = "live" | "month" | "season";
  const periods = [
    { key: "live", label: "Uke" },
    { key: "month", label: "Måned" },
    { key: "season", label: "Sesong" },
  ] as const;

  let {
    currentGw, week, pending, deductHits, favorite, insightsOnly = false, onOpenProfile, currentUser, onUpdateRoomName, children,
    selectedRoomId = $bindable(null), sortBy = $bindable("month"), selectedMonthKey = $bindable(null),
  }: {
    currentGw: number;
    week?: number;
    pending?: boolean;
    favorite?: number | null;
    insightsOnly?: boolean;
    deductHits: boolean;
    onOpenProfile: (entryId: number) => void;
    currentUser?: UserContext;
    onUpdateRoomName?: RenameRoom;
    children: Snippet;
    selectedRoomId: string | null;
    sortBy: Period;
    selectedMonthKey: string | null;
  } = $props();

  const months = useQuery(api.rooms.listAvailableMonths);
  const winners = useQuery(api.admin.getRoundAndRoomWinnersStatus);
  const rankingArgs = () => ({ sortBy, monthKey: sortBy === "month" ? selectedMonthKey ?? undefined : undefined });
  const rooms = useQuery(api.rooms.getLeaderboard, rankingArgs);
  const players = useQuery(api.rooms.getIndividualLeaderboard, rankingArgs);
  let timeframe = $derived(sortBy === "live" ? "round" as const : sortBy);
  const history = useQuery(api.rooms.getLeagueFunStats, () => insightsOnly ? undefined : ({timeframe: "season"}));
  const facts = useQuery(api.rooms.getLeagueFunStats, () => ({ timeframe, monthKey: rankingArgs().monthKey }));
  let monthRounds = $derived.by(() => {
    if (sortBy !== "month" || rooms.isLoading || players.isLoading) return [];
    const match = facts.data?.monthKey === (rooms.data?.[0]?.monthKey ?? players.data?.[0]?.monthKey);
    return [...(match ? facts.data?.gameweeksInWindow ?? [] : []),
      ...(rooms.data ?? []).flatMap(r => r.monthBreakdown.map(b => b.gw))];
  });
  let winner = $derived(winners.data?.activeRoundWinner);
  let topRoom = $derived(winners.data?.activeTopRoom);
  let insights: HTMLElement;
  let overview: HTMLDivElement;
  $effect(() => {
    if (selectedRoomId && overview) overview.scrollTop = 0;
  });
</script>

<div class="overview" bind:this={overview}>
  <header>

    {#if !insightsOnly}<button class="jump" onclick={() => insights.scrollIntoView({ block: "start" })}>
      <Sparkles size={15} /> Ligainnsikt
    </button>{/if}
    {#if sortBy === "month" && months.data?.length}
      <label class="month"><CalendarDays size={17}/>
      <select aria-label="Velg måned" class="text-base"
        value={selectedMonthKey ?? months.data.find(m => m.isCurrent)?.monthKey}
        onchange={e => selectedMonthKey = e.currentTarget.value}>
        {#each months.data as month}
          <option value={month.monthKey}>{month.monthName}{month.isCurrent ? " (nå)" : ""}</option>
        {/each}
      </select></label>
    {:else}<strong>{sortBy==="season"?"Hele sesongen":"Runde "+(week??currentGw)}</strong>
    {/if}
    <div class="periods seg" role="group" aria-label="Periode for tabeller og ligainnsikt">
      {#each periods as period}
        <button aria-pressed={sortBy === period.key} onclick={() => sortBy = period.key}>{period.label}</button>
      {/each}
    </div>
  </header>

  {#if !insightsOnly}
    {#if winners.error}
    <p role="alert">Kunne ikke hente rundevinnerne.</p>
  {:else if winner || topRoom}
    <div class="leaders">
      {#if topRoom}
        {@const room = rooms.data?.find(r => r._id === topRoom?.roomId)}
        <button class="best" disabled={!room} onclick={() => { if(room){selectedRoomId=null; table?.revealRoom(room._id)} }}>
          <i class="award"><Trophy size={20} /></i>
          <span><small>Beste rom · GW {currentGw}</small><strong>{topRoom.name}</strong></span>
          <b>{topRoom.score} p</b>
        </button>
      {/if}
      {#if winner}
        <button onclick={() => winner && onOpenProfile(winner.entryId)}>
          <i class="award"><Crown size={20} /></i>
          <span><small>Rundevinner · GW {currentGw}</small><strong>{winner.teamName}</strong></span>
          <b>{winner.points} p</b>
        </button>
      {/if}
    </div>
  {/if}

  {#if selectedRoomId}
    <button class="jump" onclick={() => selectedRoomId = null}>Vis alle rom</button>
  {/if}
  {#if rooms.error || players.error}
    <p role="alert">Kunne ikke hente tabellene.</p>
  {:else}
    {#if history.error}<p role="alert">Rundehistorikken er utilgjengelig.</p>{/if}
    <FormTable bind:this={table} {currentGw} {week} {pending} {monthRounds} {deductHits} rooms={rooms.data ?? []} teams={players.data ?? []} history={history.data}
      period={sortBy} busy={rooms.isLoading || players.isLoading} {favorite} {selectedRoomId}
      {currentUser} {onUpdateRoomName} openTeam={onOpenProfile} />
  {/if}

  {/if}
  <section bind:this={insights} aria-label="Ligainnsikt">
    {#if facts.error}
      <p role="alert">Kunne ikke hente ligainnsikten.</p>
    {:else}
      <LeagueStatsPanel funStats={facts.data} {timeframe} {onOpenProfile} />
    {/if}
  </section>
  {#if !insightsOnly}{@render children()}{/if}
</div>

<style>
  .overview {
    container-type: inline-size;
    overflow-y: auto;
    padding-right: 6px;
    padding-bottom: 1rem;
    height: 100%;
  }
  header,.jump{display:flex;align-items:center;gap:10px}
  .jump{order:1;font-size:12px;color:var(--muted)}
  .jump:hover{color:var(--accent)}
  .periods{order:2}
  header .jump{margin-left:auto}
  header .jump~.periods{margin-left:10px}
  .leaders button{min-width:0}
  section { scroll-margin-top: 5rem; height: max(480px, calc(100% - 72px)); margin-bottom: 1rem; }
  @container (max-width: 820px) {

    section { scroll-margin-top: 8rem; }
  }
  @container (max-width: 580px) {
    .leaders { grid-template-columns: 1fr; }
    header { position: static; }
  }
</style>
