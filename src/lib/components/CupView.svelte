<script lang="ts">
  import {
    Trophy,
    LayoutGrid,
    Sparkles,
    GitBranch,
    Calendar,
    Flame,
    Info,

    RefreshCw,
    Plus,
    CheckCircle2,
    Medal,
  } from "lucide-svelte";
  import CupMatchCard from "./cup/CupMatchCard.svelte";
  import CupBracket from "./cup/CupBracket.svelte";
  import CupMatchModal from "./cup/CupMatchModal.svelte";
  import { useQuery, useMutation } from "$lib/convex.svelte";
  import { api } from "../../../convex/_generated/api";
  import { formatConvexError } from "$lib/utils/formatError";
  import { formatLabel, layoutFor } from "$lib/utils/cup";
  import { seasonFor } from "../../../convex/season";

  let {
    currentUser = null,
    onOpenAdmin = () => {},
    onOpenProfile = (_entryId: number) => {},
  }: {
    currentUser?: any;
    onOpenAdmin?: () => void;
    onOpenProfile?: (entryId: number) => void;
  } = $props();

  const cupQuery = useQuery(api.cups.getActiveCup);
  let cup = $derived(cupQuery.data ?? null);
  let matches = $derived(cup?.matches ?? []);

  let cupFormatLabel = $derived(formatLabel(cup?.format));
  let layout = $derived(layoutFor(cup?.format));

  const advanceMatchMutation = useMutation(api.cups.advanceMatchManually);

  let selectedMatch = $state<any>(null);
  let isMatchModalOpen = $state(false);
  let showRulesInfo = $state(false);
  let statusMsg = $state("");

  let isAdmin = $derived(currentUser?.role === "admin");

  let playable = $derived(matches.filter((m: any) => !m.isBye));
  let playedCount = $derived(playable.filter((m: any) => m.status === "completed").length);
  let currentGw = $derived(
    matches.find((m: any) => m.roundNumber === cup?.currentRound)?.gameweek ?? null
  );

  // Beste romsnitt i cupen
  let topAverageInCup = $derived.by(() => {
    let max = 0;
    let topRoomName = "";
    for (const m of matches) {
      if (m.room1Score && m.room1Score > max) {
        max = m.room1Score;
        topRoomName = m.room1?.name || "Rom";
      }
      if (m.room2Score && m.room2Score > max) {
        max = m.room2Score;
        topRoomName = m.room2?.name || "Rom";
      }
    }
    return max > 0 ? { score: max, roomName: topRoomName } : null;
  });

  let podium = $derived(
    cup?.status === "completed"
      ? [
          { medal: "text-[#F4C152]", label: "Cupmester", room: cup.winnerRoom },
          { medal: "text-[#CBD5E1]", label: "2. plass", room: cup.runnerUpRoom },
          { medal: "text-[#D08A4B]", label: "3. plass", room: cup.thirdPlaceRoom },
        ].filter((p) => p.room)
      : []
  );

  function handleOpenMatchDetails(match: any) {
    selectedMatch = match;
    isMatchModalOpen = true;
  }

  async function handleAdvanceMatch(matchId: string, winnerRoomId: string) {
    try {
      await advanceMatchMutation.mutate({
        adminUserId: currentUser?._id,
        matchId: matchId as any,
        winnerRoomId: winnerRoomId as any,
      });
      isMatchModalOpen = false;
      statusMsg = "Kampvinner overstyrt og avansert i turneringen!";
      setTimeout(() => {
        statusMsg = "";
      }, 3000);
    } catch (err: any) {
      alert(formatConvexError(err, "Kunne ikke overstyre kamp."));
    }
  }

  let bracket = $state(false);
  let chosen = $state<number>();
  let rounds = $derived([...new Set<number>(matches.map((m:any)=>m.roundNumber))].sort((a,b)=>a-b));
  let round = $derived(rounds.find(n=>n===chosen) ?? rounds.find(n=>n===cup?.currentRound) ?? rounds.at(-1));
</script>

<div class="flex-1 flex flex-col min-h-0 space-y-3 overflow-hidden text-[#E2E8F0] font-sans">
  {#if cupQuery.isLoading}
    <div class="flex-1 flex items-center justify-center bg-[var(--surface)] rounded-2xl border border-white/10 p-8">
      <div class="flex flex-col items-center gap-3 text-[#AEB9CC]">
        <RefreshCw class="w-8 h-8 animate-spin text-[#9FE88D]" />
        <span class="text-sm font-semibold">Laster inn Cup & Playoffs...</span>
      </div>
    </div>
  {:else if !cup}
    <div class="empty-cup flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4 overflow-auto">
      <div class="p-4 rounded-2xl bg-[#9FE88D]/15 border border-[#9FE88D]/30 text-[#9FE88D]">
        <Trophy class="w-12 h-12" />
      </div>

      <div class="max-w-md space-y-1">
        <h2 class="text-xl font-bold text-white">Ingen aktiv cup</h2>
        <p class="text-xs text-[#AEB9CC] leading-relaxed">
          Playoffet spilles rom mot rom, avgjort av snittet av de 2 beste spillerne per gameweek. Format velges når cupen opprettes i adminpanelet.
        </p>
      </div>

      {#if isAdmin}
        <button
          onclick={onOpenAdmin}
          class="px-4 py-2.5 rounded-xl bg-[#9FE88D] hover:bg-[#8fd97e] text-[#16380c] text-xs font-bold transition-all shadow-md flex items-center gap-2"
        >
          <Plus class="w-4 h-4" />
          <span>Opprett cup</span>
        </button>
      {:else}
        <div class="text-xs text-[#AEB9CC] bg-black/20 px-4 py-2 rounded-xl border border-white/10">
          Venter på at ligaledelsen setter opp cupbraketten.
        </div>
      {/if}
    </div>
  {:else}
    <!-- Aktiv Cup Visning -->
    <div class="cup-board custom-scrollbar">
      <header>
        <div class="watermark"><Trophy size={210} stroke-width={0.65}/></div>
        <div class="title">
          <small><Trophy size={15}/> {cup.season || seasonFor(cup.createdAt)} · {cup.status==="completed"?"Fullført":"Pågår"}</small>
          <h1>{cup.name || "Atlantasy Playoffs"}</h1>
          <p>{cupFormatLabel} {currentGw ? "· GW "+currentGw : ""}</p>
        </div>
        <div class="record">
          <small><Flame size={15}/> Beste romsnitt</small>
          <strong>{topAverageInCup ? topAverageInCup.score+" p" : "–"}</strong>
          <p>{topAverageInCup?.roomName ?? "Ikke spilt"}</p>
        </div>
        <div class="ring" style:--progress={100*playedCount/(playable.length||1)+"%"}>
          <div><b>{playedCount}/{playable.length}</b> spilt</div>
        </div>
      </header>
      <nav>
        <button aria-pressed={!bracket} onclick={()=>bracket=false}><LayoutGrid size={17}/>Kamper</button>
        <button aria-pressed={bracket} onclick={()=>bracket=true}><GitBranch size={17}/>Turneringskart</button>
        <button aria-expanded={showRulesInfo} onclick={()=>showRulesInfo=!showRulesInfo}><Info size={17}/>Regler</button>
      </nav>
      {#if statusMsg}
        <div class="p-2.5 rounded-xl bg-[#9FE88D]/15 border border-[#9FE88D]/30 text-xs text-[#9FE88D] font-semibold flex items-center gap-2 shrink-0">
          <CheckCircle2 class="w-4 h-4" />
          <span>{statusMsg}</span>
        </div>
      {/if}

      <!-- Nedfellbar Regelforklaring -->
      {#if showRulesInfo}
        <div class="p-4 rounded-xl bg-black/20 border border-white/10 text-xs text-[#E2E8F0] space-y-2 shrink-0">
          <div class="flex items-center gap-2 text-white font-bold">
            <Sparkles class="w-4 h-4 text-[#F4C152]" />
            <span>Regler for {cup.name} ({cupFormatLabel})</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[#AEB9CC] leading-relaxed">
            <div class="p-2.5 rounded-lg bg-white/[0.04] border border-white/10">
              <strong class="text-white block mb-1">1. Romsnitt (Topp 2)</strong>
              I hvert oppgjør er det gjennomsnittet av de 2 høyeste nettopoengene i hvert rom for gjeldende GW som avgjør hvem som vinner. Resultatene beregnes automatisk når gameweeken er ferdig.
            </div>
            <div class="p-2.5 rounded-lg bg-white/[0.04] border border-white/10">
              <strong class="text-[#9FE88D] block mb-1">2. Avansering</strong>
              {#if cup.format === "lucky_loser" || cup.format === "lucky_loser_12"}
                Alle spiller runde 1. Vinnerne går videre, og de beste taperne (lucky losers) fyller de ledige plassene i utslagsrundene.
              {:else if layout === "double"}
                Et rom er først ute etter <strong>2 tap</strong>. Tapere i vinnerbraketten faller ned i taperbraketten, og begge brakettene spilles i samme gameweeks.
              {:else if cup.format === "round_robin" && !((cup.groupStandings?.length ?? 0) > 1)}
                Alle møter alle. Plasseringen avgjøres av poeng (3 for seier, 1 for uavgjort), deretter samlet romsnitt. Tabellens ener tar cupen.
              {:else if layout === "groups"}
                Alle møter alle i sin gruppe. Topp 2 fra hver gruppe går videre til utslagsrundene (playoffs).
              {:else}
                Vinnerne avanserer direkte til neste runde. Lag uten motstander i første runde får walkover.
              {/if}
            </div>
            <div class="p-2.5 rounded-lg bg-white/[0.04] border border-white/10">
              <strong class="text-[#F4C152] block mb-1">3. Tittel & Trofé</strong>
              Vinneren av finalen blir ligaens cupmester.
            </div>
          </div>
        </div>
      {/if}

      <!-- Pallen når cupen er ferdig -->
      {#if podium.length > 0}
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
          {#each podium as p}
            <div class="p-3 rounded-xl bg-gradient-to-r from-[#F4C152]/10 to-white/[0.03] border border-[#F4C152]/30 flex items-center gap-3">
              <Medal class={`w-6 h-6 shrink-0 ${p.medal}`} />
              <div class="min-w-0">
                <span class="text-[10px] uppercase font-bold text-[#AEB9CC] tracking-wider">{p.label}</span>
                <p class="text-sm font-bold text-white truncate">{p.room?.name}</p>
              </div>
            </div>
          {/each}
        </div>
      {/if}

      {#if !bracket}
        <div class="rounds">
          <Calendar size={17}/>
          {#each rounds as n}
            <button aria-pressed={round===n} onclick={()=>chosen=n}>Runde {n}</button>
          {/each}
        </div>
        <div class="fixtures">
          {#each matches.filter((m:any)=>m.roundNumber===round) as match,i}
            <CupMatchCard {match} label={"Kamp "+(i+1)+(match.gameweek ? " · GW "+match.gameweek : "")} onSelect={handleOpenMatchDetails}/>
          {:else}
            <p>Ingen kamper er satt opp ennå.</p>
          {/each}
        </div>
      {:else}
        <CupBracket
          {cup}
          {matches}
          groupStandings={cup.groupStandings}
          onSelectMatch={handleOpenMatchDetails}
          {onOpenProfile}
        />
      {/if}
    </div>
  {/if}

  <!-- Match Detaljer Modal -->
  <CupMatchModal
    match={selectedMatch}
    isOpen={isMatchModalOpen}
    {currentUser}
    onClose={() => (isMatchModalOpen = false)}
    onAdvanceMatch={handleAdvanceMatch}
    {onOpenProfile}
  />
</div>

<style>
  .cup-board{flex:1;min-height:0;overflow:auto;padding:0 4px 14px 0;font-size:13px}
  header,.empty-cup{background:radial-gradient(ellipse at 70% 0,var(--edge),transparent 65%),linear-gradient(120deg,var(--glow),var(--surface-2));border:1px solid var(--edge);border-radius:24px}
  header,small,nav,.rounds,button{display:flex;align-items:center;gap:9px}
  header{position:relative;isolation:isolate;overflow:hidden;padding:24px 3%;gap:4%}
  .watermark{position:absolute;left:36%;transform:rotate(-16deg);opacity:.07;z-index:-1}
  .title{flex:1;min-width:0;overflow-wrap:anywhere}
  small{font-size:12px;font-weight:650;color:var(--gold)}
  h1,strong{font-size:clamp(22px,2.1vw,32px);font-weight:780;letter-spacing:-.04em}
  header p,.ring{color:var(--muted);font-size:12px}
  .ring,.ring div{display:grid;place-content:center;border-radius:50%;background:conic-gradient(var(--accent) var(--progress),var(--hairline) 0);padding:6px}
  .ring div{background:var(--surface-2);width:76px;height:76px;text-align:center}
  b{font-size:16px;color:var(--ink)}
  nav{margin:16px 0}
  nav button,.rounds button{padding:11px 16px;border-radius:14px;background:var(--surface);border:1px solid var(--edge);font-weight:650}
  nav button:last-child{margin-left:auto}
  .rounds{color:var(--muted);flex-wrap:wrap;margin-bottom:16px}
  .rounds button{font-size:12px;padding:7px 12px}
  button:hover{border-color:var(--link)}
  nav [aria-pressed=true]{background:var(--accent);color:#11291a}
  .rounds [aria-pressed=true],button[aria-expanded=true]{background:var(--wash);color:var(--link);border-color:#4d7353}
  .fixtures{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(295px,100%),1fr))}
  .fixtures :global(button){padding:16px}
  .fixtures :global(button .relative){padding:9px;font-size:14px}
  .fixtures :global(button .relative .text-xs){font-size:15px}
</style>
