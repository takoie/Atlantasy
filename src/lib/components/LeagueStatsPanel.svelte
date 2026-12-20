<script lang="ts">
  import {
    TrendingUp,
    TrendingDown,
    Armchair,
    ArrowUpRight,
    ArrowDownRight,
    Sparkles,
    Zap,
    Crown,
    Flame,
    LineChart,
  } from "lucide-svelte";

  import RankGraph from "./RankGraph.svelte";

  let {
    funStats = null,
    timeframe = "round",
    myEntryId = null,
    onOpenProfile = (_entryId: number) => {},
  }: {
    funStats?: any;
    timeframe?: "round" | "month" | "season";
    myEntryId?: number | null;
    onOpenProfile?: (entryId: number) => void;
  } = $props();

  let activeTab = $state<
    | "captains"
    | "hits"
    | "bench"
    | "climbers"
    | "rankgraph"
    | "chips"
  >("captains");

  let timeframeLabel = $derived(
    timeframe === "season"
      ? "sesongen så langt"
      : timeframe === "month"
      ? funStats?.monthName ?? "valgt måned"
      : "denne gameweeken"
  );

  const tabs = [
    ["captains","Kapteiner",Crown], ["hits","Hit hunter",Flame],
    ["bench","Benk-tabber",Armchair], ["climbers","Klatrere",TrendingUp], ["rankgraph","Rank-graf",LineChart], ["chips","Chips",Zap]
  ] as const;
  let highlights = $derived.by(() => {
    const captain = funStats?.captainStats?.mostCaptained?.[0];
    const rise = funStats?.topClimbers?.[0];
    const bench = funStats?.benchNightmares?.[0];
    return [
      ["captains", Crown, "Mest valgt", captain?.name, captain && captain.percent+"%", "var(--gold)", undefined],
      ["climbers", TrendingUp, "Størst hopp", rise?.teamName, rise && "+"+rise.delta, "var(--link)", rise?.entryId],
      ["bench", Armchair, "Igjen på benken", bench?.teamName, bench && bench.benchPoints+" p", "var(--violet)", bench?.entryId]
    ] as const;
  });
</script>

<div class="studio h-full min-h-0 flex flex-col gap-3" class:grow={activeTab === "rankgraph"}>
  <h3><Sparkles size={17}/> Høydepunkter <span>{timeframeLabel}</span></h3>
  <div class="spotlights">
    {#each highlights as [id,Icon,label,name,value,color,entryId]}
      <button style:--tint={color} title={entryId ? `Gå til ${name}` : undefined}
        onclick={()=>entryId ? onOpenProfile(entryId) : activeTab=id}>
        <i><Icon size={19}/></i>
        <span><small>{label}</small><strong>{name ?? "Ingen data"}</strong></span>
        <b>{value ?? "–"}</b>
      </button>
    {/each}
  </div>
  <nav aria-label="Statistikk">
    {#each tabs as [id,label,Icon]}
      <button aria-pressed={activeTab===id} onclick={()=>activeTab=id}><Icon size={17}/>{label}</button>
    {/each}
  </nav>
  <!-- Hovedinnhold i innsiktsmodulen -->
  <div class="flex-1 min-h-0 overflow-y-auto pr-1 custom-scrollbar">
    <!-- 1. Captainslotteriet & Captainsblemmen -->
    {#if activeTab === "captains"}
      {@const cap = funStats?.captainStats}
      {#if !cap || ((cap.picks?.length ?? 0) === 0 && (cap.mostCaptained?.length ?? 0) === 0)}
        <div class="h-full flex flex-col items-center justify-center text-center p-6 bg-white/[0.04] rounded-xl border border-white/10 space-y-1.5">
          <Crown class="w-8 h-8 text-[#AEB9CC] mb-1" />
          <p class="text-sm font-bold text-white">Ingen kapteinsvalg registrert for {timeframeLabel}</p>
          <p class="text-xs text-[#AEB9CC]">Kapteinstatistikken oppdateres automatisk så snart runden starter og lineupene er klare.</p>
        </div>
      {:else}
        <div class="captains">
          <article>
            <h4>Mest valgt <small>{cap.uniqueCaptains ?? 0} ulike</small></h4>
            {#each cap.mostCaptained ?? [] as c}
              <div class="share">
                <strong>{c.name}</strong><b>{c.percent}%</b>
                <div><div style:width={c.percent+"%"}></div></div>
                <small>{c.count} valg · {c.avgPoints} p i snitt</small>
              </div>
            {/each}
          </article>
          <article>
            <h4>Kapteinsvalg {cap.pickGw ? "· R"+cap.pickGw : ""}<small>{cap.picks?.length ?? 0} valg</small></h4>
            {#each cap.picks ?? [] as item}
              <button onclick={()=>onOpenProfile(item.entryId)}>
                <span><strong>{item.teamName ?? item.managerName}</strong><small>{item.managerName}</small></span>
                <span class="truncate">{item.captainName}</span>
                <b>{item.points} p</b>
              </button>
            {/each}
          </article>
        </div>
      {/if}
    {/if}

    <!-- 2. Hit-kongen & Transfer chaos -->
    {#if activeTab === "hits"}
      <div class="space-y-3.5">
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 class="text-sm font-bold text-white flex items-center gap-2">
              <Flame class="w-4 h-4 text-[#FB6F84]" />
              <span>Overgangsspillere og minuspoeng</span>
            </h4>
            <p class="text-xs text-[#AEB9CC]">Totalt har ligaen ofret <strong class="text-[#FB6F84] font-mono">-{funStats?.transferHitStats?.totalLeagueHits || 0} poeng</strong> på ekstra overganger for {timeframeLabel}.</p>
          </div>
        </div>

        {#if !funStats?.transferHitStats?.topHitTakers || funStats.transferHitStats.topHitTakers.length === 0}
          <div class="p-8 text-center bg-white/[0.04] rounded-xl border border-white/10 text-[#AEB9CC] text-xs">
            Ingen i ligaen har tatt transfer hits for {timeframeLabel}. Alle holdt seg innenfor gratisbyttet!
          </div>
        {:else}
          <div class="grid grid-cols-[repeat(auto-fit,minmax(245px,1fr))] gap-3">
            {#each funStats.transferHitStats.topHitTakers as item, idx}
              <div
                role="button"
                tabindex="0"
                onclick={() => onOpenProfile(item.entryId)}
                onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpenProfile(item.entryId)}
                class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#FB6F84] cursor-pointer group transition-all"
              >
                <div class="flex items-center justify-between mb-1.5 text-xs">
                  <span class="font-bold text-[#FB6F84]">#{idx + 1} Hit hunter</span>
                  <span class="font-mono font-bold text-sm text-[#FB6F84] bg-[#FB6F84]/15 px-2 py-0.5 rounded border border-[#FB6F84]/30">
                    -{item.gwHits}p ({item.hitsCount} {item.hitsCount === 1 ? "ekstrabytte" : "ekstrabytter"})
                  </span>
                </div>
                <h5 class="text-sm font-bold text-white group-hover:text-[#FB6F84] truncate">{item.teamName}</h5>
                <p class="text-xs text-[#AEB9CC] truncate">{item.managerName}</p>
                <div class="mt-2 pt-2 border-t border-white/10 text-[11px] text-[#AEB9CC] flex justify-between">
                  <span>{item.roomName}</span>
                  <span class="font-mono">Sesong -{item.totalHits}p</span>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <!-- Bench warmer-skammen (Mest poeng på benken) -->
    {#if activeTab === "bench"}
      {#if !funStats?.benchNightmares || funStats.benchNightmares.length === 0}
        <div class="h-full flex flex-col items-center justify-center text-center p-6 bg-white/[0.04] rounded-xl border border-white/10 space-y-1.5">
          <Armchair class="w-8 h-8 text-[#AEB9CC] mb-1" />
          <p class="text-sm font-bold text-white">Ingen bench points registrert ennå</p>
          <p class="text-xs text-[#AEB9CC]">Benkestatistikken oppdateres automatisk så snart runder spilles.</p>
        </div>
      {:else}
        {@const benchTotal = funStats.benchNightmares.reduce((s: number, b: { benchPoints: number }) => s + (b.benchPoints ?? 0), 0)}
        <div class="h-full flex flex-col gap-2.5 min-h-0">
          <div class="shrink-0 flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10">
            <h4 class="text-[11px] font-bold text-[#F4C152] uppercase tracking-wider flex items-center gap-1.5">
              <Armchair class="w-3.5 h-3.5" />
              <span>{timeframe === "round" ? "Poeng på benken denne runden" : `Kumulativt tapt på benken · ${timeframeLabel}`}</span>
            </h4>
            <span class="font-mono font-bold text-xs text-[#F4C152]">{benchTotal}p totalt</span>
          </div>
          <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar rounded-xl bg-white/[0.04] border border-white/10 divide-y divide-white/5">
            {#each funStats.benchNightmares as item, idx}
              <div
                role="button"
                tabindex="0"
                onclick={() => onOpenProfile(item.entryId)}
                onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpenProfile(item.entryId)}
                class="px-3 py-2 flex items-center gap-2.5 text-xs cursor-pointer hover:bg-white/[0.03] group"
              >
                <span class="font-mono text-[10px] text-[#AEB9CC] w-5 shrink-0 text-center">#{idx + 1}</span>
                <span class="font-bold text-white group-hover:text-[#F4C152] truncate min-w-0 flex-1">{item.managerName}</span>
                <span class="text-[10px] text-[#AEB9CC] truncate hidden sm:block max-w-[8rem]">{item.teamName}</span>
                <span class="text-[10px] font-mono text-[#AEB9CC] truncate max-w-[6rem] hidden md:block">{item.roomName}</span>
                <span class="font-mono font-bold text-sm text-[#F4C152] shrink-0 w-14 text-right">{item.benchPoints}p</span>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    {/if}

    <!-- Klatrere & Trynere (endring i liga-plassering) -->
    {#if activeTab === "climbers"}
      {#if (!funStats?.topClimbers || funStats.topClimbers.length === 0) && (!funStats?.topFallers || funStats.topFallers.length === 0)}
        <div class="h-full flex flex-col items-center justify-center text-center p-6 bg-white/[0.04] rounded-xl border border-white/10 space-y-1.5">
          <TrendingUp class="w-8 h-8 text-[#AEB9CC] mb-1" />
          <p class="text-sm font-bold text-white">Klatrere og trynerne klargjøres</p>
          <p class="text-xs text-[#AEB9CC]">Beregnes fra endring i liga-plassering når flere runder er ferdigspilt.</p>
        </div>
      {:else}
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
          <!-- Klatrere -->
          <div class="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <h4 class="text-xs font-bold text-[#9FE88D] uppercase tracking-wider flex items-center gap-1.5 border-b border-white/10 pb-2">
              <TrendingUp class="w-4 h-4 text-[#9FE88D]" />
              <span>Klatrerne (størst fremgang)</span>
            </h4>
            <div class="space-y-2">
              {#each funStats?.topClimbers || [] as item}
                <div
                  role="button"
                  tabindex="0"
                  onclick={() => onOpenProfile(item.entryId)}
                  onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpenProfile(item.entryId)}
                  class="p-2.5 rounded-lg bg-black/20 border border-white/10 hover:border-[#9FE88D] flex items-center justify-between text-xs cursor-pointer group"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-[#9FE88D] flex items-center">
                        <ArrowUpRight class="w-3.5 h-3.5" /> +{item.delta}
                      </span>
                      <span class="font-bold text-white group-hover:text-[#9FE88D] truncate">{item.managerName}</span>
                    </div>
                    <p class="text-[11px] text-[#AEB9CC] truncate">{item.teamName}</p>
                  </div>
                  <div class="text-right shrink-0 font-mono">
                    <span class="text-white font-bold block">#{item.toRank}</span>
                    <span class="text-[10px] text-[#9FE88D]">fra #{item.fromRank}</span>
                  </div>
                </div>
              {/each}
            </div>
          </div>

          <!-- Trynerne -->
          <div class="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <h4 class="text-xs font-bold text-[#FB6F84] uppercase tracking-wider flex items-center gap-1.5 border-b border-white/10 pb-2">
              <TrendingDown class="w-4 h-4 text-[#FB6F84]" />
              <span>Trynerne (størst fall)</span>
            </h4>
            <div class="space-y-2">
              {#each funStats?.topFallers || [] as item}
                <div
                  role="button"
                  tabindex="0"
                  onclick={() => onOpenProfile(item.entryId)}
                  onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpenProfile(item.entryId)}
                  class="p-2.5 rounded-lg bg-black/20 border border-white/10 hover:border-[#FB6F84] flex items-center justify-between text-xs cursor-pointer group"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-[#FB6F84] flex items-center">
                        <ArrowDownRight class="w-3.5 h-3.5" /> {item.delta}
                      </span>
                      <span class="font-bold text-white group-hover:text-[#FB6F84] truncate">{item.managerName}</span>
                    </div>
                    <p class="text-[11px] text-[#AEB9CC] truncate">{item.teamName}</p>
                  </div>
                  <div class="text-right shrink-0 font-mono">
                    <span class="text-white font-bold block">#{item.toRank}</span>
                    <span class="text-[10px] text-[#FB6F84]">fra #{item.fromRank}</span>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </div>
      {/if}
    {/if}

    {#if activeTab === "rankgraph"}
      <RankGraph teams={funStats?.rankGraph} rooms={funStats?.roomRankGraph} teamGws={funStats?.rankGraphGws} roomGws={funStats?.roomRankGraphGws}
        scope={timeframe === "month" ? funStats?.monthName ?? "Valgt måned" : "Hele sesongen"} {myEntryId} {onOpenProfile} />
    {/if}

    <!-- 10. Chip-statistikk i ligaen -->
    {#if activeTab === "chips"}
      <div class="h-full flex flex-col gap-2.5 min-h-0">
        <!-- Chip-tellere som slanke pills -->
        <div class="shrink-0 flex flex-wrap gap-2">
          {#each [
            { label: "Wildcard", n: funStats?.chipStats?.counts?.wildcard ?? 0, c: "#9FE88D" },
            { label: "Triple Captain", n: funStats?.chipStats?.counts?.tripleCaptain ?? 0, c: "#F4C152" },
            { label: "Free Hit", n: funStats?.chipStats?.counts?.freeHit ?? 0, c: "#70E1F8" },
            { label: "Bench Boost", n: funStats?.chipStats?.counts?.benchBoost ?? 0, c: "#A78BFA" },
          ] as chip}
            <div class="flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10">
              <span class="w-1.5 h-1.5 rounded-full shrink-0" style={`background:${chip.c}`}></span>
              <span class="text-[11px] text-[#AEB9CC]">{chip.label}</span>
              <span class="font-mono font-bold text-xs" style={`color:${chip.c}`}>{chip.n}</span>
            </div>
          {/each}
        </div>

        <!-- Siste spilte chips som kompakt liste -->
        {#if !funStats?.chipStats?.recentPlays || funStats.chipStats.recentPlays.length === 0}
          <div class="flex-1 flex items-center justify-center p-5 bg-white/[0.04] rounded-xl border border-white/10 text-center text-xs text-[#AEB9CC]">
            Ingen chips aktivert i ligaen enda for {timeframeLabel}.
          </div>
        {:else}
          <div class="flex-1 min-h-0 overflow-y-auto custom-scrollbar rounded-xl bg-white/[0.04] border border-white/10 divide-y divide-white/5">
            {#each funStats.chipStats.recentPlays as play}
              <div
                role="button"
                tabindex="0"
                onclick={() => onOpenProfile(play.entryId)}
                onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpenProfile(play.entryId)}
                class="px-3 py-2 flex items-center gap-2.5 text-xs cursor-pointer hover:bg-white/[0.03] group"
              >
                <span class="font-mono text-[10px] text-[#F4C152] w-10 shrink-0">GW{play.gameweek}</span>
                <span class="font-bold text-white group-hover:text-[#9FE88D] truncate min-w-0 flex-1">{play.managerName}</span>
                <span class="text-[10px] font-mono text-[#AEB9CC] truncate max-w-[6rem] hidden md:block">{play.roomName}</span>
                <span class="text-[11px] font-semibold text-[#A78BFA] shrink-0">{play.chipName}</span>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>

<style>
  .studio {font-size:12px;container-type:inline-size}
  .studio.grow{height:auto}
  h3,h4,nav button,i,.share,article button,.spotlights button{display:flex;align-items:center;gap:9px}
  h3,h4{font-size:15px;font-weight:750}
  h3 span,small{font-size:11px;color:var(--muted);font-weight:500;display:block}
  h3 span:first-letter{text-transform:uppercase}
  .spotlights,nav,.captains{display:grid;gap:10px;grid-template-columns:repeat(3,minmax(0,1fr))}
  .spotlights button,article,.studio .rounded-xl{border:1px solid var(--edge);border-radius:19px;background:var(--surface)}
  .spotlights button{background:linear-gradient(119deg,color-mix(in srgb,var(--tint) 12%,var(--surface)),var(--surface));padding:17px 13px;text-align:left}
  i{color:var(--tint);padding:10px;border-radius:14px;background:color-mix(in srgb,var(--tint) 13%,transparent)}
  .share strong,article strong,.spotlights strong,.spotlights span,article button span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .spotlights b{color:var(--tint);font-size:20px;letter-spacing:-.04em;white-space:nowrap}
  nav{grid-template-columns:repeat(6,1fr);gap:5px;padding:5px;border-radius:18px;background:var(--inset-bg);border:1px solid var(--edge)}
  nav button{flex-direction:column;justify-content:center;border-radius:13px;color:var(--muted);padding:10px 0;gap:5px;font-size:11px;font-weight:650}
  button{transition:background-color .16s,border-color .16s}
  nav button:hover,article button:hover{background:var(--hairline)}
  .spotlights button:hover{border-color:var(--tint)}
  nav button[aria-pressed=true]{background:var(--accent);color:#102414}
  .captains{grid-template-columns:2fr 3fr;align-items:start}
  article{overflow:hidden}
  article h4{padding:14px 16px;background:var(--hairline-soft);font-size:14px}
  article h4 small,article b,.spotlights b{margin-left:auto}
  .share,article button{padding:10px 16px;border-top:1px solid var(--edge);width:100%;text-align:left}
  .share{flex-wrap:wrap;gap:4px}
  .share div{height:5px;width:100%;background:var(--hairline);border-radius:6px}
  .share div div{background:var(--gold)}
  .share b{color:var(--gold)}
  article button span:first-child{width:48%}
  article button b{color:var(--link);white-space:nowrap}
  @container(max-width:780px){.spotlights button{padding:10px;gap:6px}.spotlights b{font-size:16px}i{padding:6px}nav button{font-size:10px}}
  @container(max-width:580px){
    .spotlights{grid-template-columns:1fr;gap:5px}
    .spotlights button{padding:5px 10px}
    nav{display:flex;overflow-x:auto;flex-shrink:0}
    nav button{min-width:82px}
    .captains{grid-template-columns:1fr}
  }
</style>
