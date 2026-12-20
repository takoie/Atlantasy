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
  // Serveren vet når poengene er endelige. Uten auto-synk bruker vi FPL-kalenderen:
  // da har visningen gått videre til neste runde når den gjeldende er ferdig.
  let roundFinal = $derived(winners.data?.isRoundFinal ?? (week ?? currentGw) > currentGw);
  const LAST_GW = 38;
  const best = <T,>(items: T[] | undefined, points: (item: T) => number) =>
    items?.reduce<T | undefined>((top, item) => !top || points(item) > points(top) ? item : top, undefined);
  // Beste rom og lag for valgt periode. Uka følger rundevinnerne (som admin kan overstyre),
  // måned og sesong leses fra de samme tabellene som vises under.
  let leaders = $derived.by(() => {
    if (sortBy === "live") {
      const room = winners.data?.activeTopRoom, team = winners.data?.activeRoundWinner;
      return {
        title: roundFinal ? "Rundevinner" : "Rundeleder", final: roundFinal, scope: "GW " + currentGw,
        room: room && { id: room.roomId as string, name: room.name, points: room.score },
        team: team && { id: team.entryId, name: team.teamName, points: team.points },
      };
    }
    const isMonth = sortBy === "month";
    const roomPoints = (r: NonNullable<typeof rooms.data>[number]) => isMonth ? r.monthTotal : r.seasonTotal;
    const teamPoints = (t: NonNullable<typeof players.data>[number]) => isMonth ? t.monthPoints : t.seasonPoints;
    const room = best(rooms.data, roomPoints), team = best(players.data, teamPoints);
    const month = months.data?.find(m => m.monthKey === (room?.monthKey ?? team?.monthKey));
    const lastGw = isMonth ? month?.gameweekEnd ?? Infinity : LAST_GW;
    const final = currentGw > lastGw || (currentGw === lastGw && roundFinal);
    return {
      title: (isMonth ? "Måneds" : "Sesong") + (final ? "vinner" : "leder"), final,
      scope: isMonth ? month?.monthName ?? "Måned" : "Hele sesongen",
      room: room && { id: room._id as string, name: room.name, points: roomPoints(room) },
      team: team && { id: team.entryId, name: team.teamName, points: teamPoints(team) },
    };
  });
  const fmt = (n: number) => n.toLocaleString("nb-NO", { maximumFractionDigits: 1 });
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
    {#if sortBy === "live" && winners.error}
    <p role="alert">Kunne ikke hente rundevinnerne.</p>
  {:else if leaders.room || leaders.team}
    {@const {room, team, title, final, scope} = leaders}
    <div class="leaders">
      {#if room}
        <button class="best" disabled={!rooms.data?.some(r => r._id === room.id)} onclick={() => { selectedRoomId = null; table?.revealRoom(room.id) }}>
          <i class="award"><Trophy size={20} /></i>
          <span><small>{final ? "Beste rom" : "Beste rom så langt"} · {scope}</small><strong>{room.name}</strong></span>
          <b>{fmt(room.points)} p</b>
        </button>
      {/if}
      {#if team}
        <button onclick={() => onOpenProfile(team.id)}>
          <i class="award"><Crown size={20} /></i>
          <span><small>{title} · {scope}</small><strong>{team.name}</strong></span>
          <b>{fmt(team.points)} p</b>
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
      <LeagueStatsPanel funStats={facts.data} {timeframe} myEntryId={currentUser?.fplEntryId ?? favorite} {onOpenProfile} />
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
  .leaders{gap:14px;margin:14px 0 10px}
  .leaders button{
    position:relative;flex:1;min-width:0;padding:13px 18px;border-radius:18px;
    background:linear-gradient(115deg,color-mix(in srgb,currentColor 10%,transparent),transparent 65%);
    transition:box-shadow .25s
  }
  .leaders b{margin-left:auto;align-self:center;font-size:19px}
  /* Et lysglimt som vandrer rundt kanten. */
  .leaders button::before{
    content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;
    --dim:color-mix(in srgb,currentColor 28%,transparent);
    background:conic-gradient(from var(--glint),var(--dim) 0 55%,currentColor 75%,color-mix(in srgb,currentColor 45%,white) 80%,var(--dim) 88%);
    mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)
  }
  .leaders button:hover{box-shadow:0 0 22px color-mix(in srgb,currentColor 22%,transparent)}
  @property --glint{syntax:"<angle>";inherits:false;initial-value:0deg}
  @keyframes glint{to{--glint:360deg}}
  @media(prefers-reduced-motion:no-preference){
    .leaders button::before{animation:glint 7s linear infinite}
    .leaders button + button::before{animation-delay:-3.5s}
  }
  section { scroll-margin-top: 5rem; height: max(480px, calc(100% - 72px)); margin-bottom: 1rem; }
  /* Plasseringsgrafen trenger hele høyden sin og ruller med siden. */
  section:has(:global(.studio.grow)) { height: auto; }
  @container (max-width: 820px) {

    section { scroll-margin-top: 8rem; }
  }
  @container (max-width: 580px) {
    .leaders { grid-template-columns: 1fr; }
    header { position: static; }
  }
</style>
