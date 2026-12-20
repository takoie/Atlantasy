<script lang="ts">
  import { onMount } from "svelte";
  import { RefreshCw } from "lucide-svelte";
  import PlayerAnalysis from "./analysis/PlayerAnalysis.svelte";
  import PriceTracker from "./analysis/PriceTracker.svelte";
  import { useQuery, useAction } from "$lib/convex.svelte";
  import { api } from "../../../convex/_generated/api";

  let { tab }: { tab: "players" | "prices" } = $props();

  const playersQuery = useQuery(api.players.listPlayers);
  const moversQuery = useQuery(api.players.listPriceMovers, () =>
    tab === "prices" ? {} : undefined
  );
  const changesQuery = useQuery(api.players.recentPriceChanges, () =>
    tab === "prices" ? { limit: 80 } : undefined
  );
  const syncStatusQuery = useQuery(api.players.syncStatus);
  const refreshAction = useAction(api.players.refresh);

  let players = $derived(playersQuery.data?.players ?? []);
  let clubs = $derived(playersQuery.data?.clubs ?? []);
  let syncedAt = $derived(syncStatusQuery.data?.syncedAt ?? null);
  let lastError = $derived(syncStatusQuery.data?.lastError ?? null);

  // Første gang katalogen er tom: be serveren synke nå i stedet for å vente på cron.
  let triedInitialRefresh = false;
  $effect(() => {
    if (playersQuery.data && players.length === 0 && !triedInitialRefresh) {
      triedInitialRefresh = true;
      refreshAction.execute({}).catch(() => {});
    }
  });

  let now = $state(Date.now());
  onMount(() => {
    const t = setInterval(() => (now = Date.now()), 30_000);
    return () => clearInterval(t);
  });

  let updatedLabel = $derived.by(() => {
    if (!syncedAt) return "Ikke synket ennå";
    const mins = Math.max(0, Math.round((now - syncedAt) / 60_000));
    if (mins < 1) return "Oppdatert nå";
    if (mins < 60) return `Oppdatert for ${mins} min siden`;
    return `Oppdatert ${new Date(syncedAt).toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" })}`;
  });
</script>

<div class="analysis-view h-full min-h-0 flex flex-col gap-4">
  <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
    <h2 class="text-2xl tracking-tight font-extrabold text-white">
      {tab === "players" ? "Spilleranalyse" : "Priser"}
    </h2>
    <div class="flex items-center gap-2 text-[11px] text-[#AEB9CC]">
      {#if lastError}
        <span class="text-[#F4C152]" title={lastError}>Siste synk feilet – viser eldre data</span>
      {/if}
      <span>{updatedLabel}</span>
      <button
        type="button"
        onclick={() => refreshAction.execute({}).catch(() => {})}
        disabled={refreshAction.isPending}
        class="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-[#E2E8F0] transition-colors disabled:opacity-50"
        title="Hent ferske data fra FPL"
        aria-label="Oppdater spillerdata"
      >
        <RefreshCw class={`w-3.5 h-3.5 ${refreshAction.isPending ? "animate-spin" : ""}`} />
      </button>
    </div>
  </div>
  <div class="flex-1 min-h-0">
    {#if tab === "players"}
      <PlayerAnalysis {players} {clubs} />
    {:else}
      <PriceTracker {players} {clubs} movers={moversQuery.data?.players ?? []} changes={changesQuery.data ?? []} />
    {/if}
  </div>
</div>
