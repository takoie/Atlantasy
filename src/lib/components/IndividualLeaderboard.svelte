<script lang="ts">
  import {
    Users,
    Search,
    X,
  } from "lucide-svelte";

  let {
    players = [],
    deductHits = true,
    sortBy = "live",
    onOpenProfile = (_entryId: number) => {},
  }: {
    players?: any[];
    deductHits?: boolean;
    sortBy?: string;
    onOpenProfile?: (entryId: number) => void;
  } = $props();


  let searchQuery = $state("");

  let filteredPlayers = $derived(
    searchQuery.trim()
      ? players.filter(
          (p) =>
            p.managerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.teamName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.roomName && p.roomName.toLowerCase().includes(searchQuery.toLowerCase()))
        )
      : players
  );
</script>

<div class="league-panel flex flex-col min-w-0 overflow-hidden">
  <!-- Header -->
  <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
    <div class="flex items-center gap-2.5">
      <div class="p-2 rounded-xl bg-[#70E1F8]/15 text-[#70E1F8] border border-[#70E1F8]/30">
        <Users class="w-4 h-4" />
      </div>
      <div>
        <h2 class="text-sm font-bold text-white flex items-center gap-2">
          <span>Alle mot alle</span>
          <span class="text-[10px] px-2 py-0.5 rounded-full bg-black/20 text-[#70E1F8] font-mono font-bold border border-white/10">
            {filteredPlayers.length} spillere
          </span>
        </h2>
        <p class="text-[11px] text-[#AEB9CC]">
          Rangert etter {sortBy === "season" ? "sesongscore totalt" : sortBy === "month" ? "månedscore" : "ukens poeng"}
        </p>
      </div>
    </div>


    <div class="flex flex-wrap items-start gap-2">
      <!-- Søkefelt -->
      <div class="relative w-40">
        <Search class="w-3.5 h-3.5 text-[#AEB9CC] absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          bind:value={searchQuery}
          aria-label="Søk etter lag, manager eller rom" placeholder="Søk i tabellen"
          class="w-full pl-8 pr-7 py-1 rounded-lg bg-black/20 border border-white/10 text-xs text-white placeholder-[#AEB9CC] focus:outline-none focus:border-[#9FE88D]"
        />
        {#if searchQuery}
          <button
            aria-label="Tøm søk" onclick={() => (searchQuery = "")}
            class="absolute right-2 top-1/2 -translate-y-1/2 text-[#AEB9CC] hover:text-white"
          >
            <X class="w-3 h-3" />
          </button>
        {/if}
      </div>
    </div>
  </div>

  <!-- Tabelliste over individuelle spillere -->
  <div class="flex-1 overflow-y-auto pt-3 pr-1 custom-scrollbar">
    {#if filteredPlayers.length === 0}
      <div class="p-8 text-center text-[#AEB9CC] text-xs">
        {searchQuery ? "Ingen treff i tabellen." : "Ingen spillere registrert ennå."}
      </div>
    {/if}

    {#each filteredPlayers as player (player.entryId)}
      <div
        role="button"
        tabindex="0"
        onclick={() => onOpenProfile(player.entryId)}
        onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpenProfile(player.entryId)}
        class="league-row grid items-center gap-2 grid-cols-[1.5rem_1.75rem_minmax(0,1fr)_4rem_auto]"
      >
        <!-- Rank -->
        <div class="text-center font-mono font-bold text-xs">
          <span class="rank">{player.rank}</span>
        </div>

        <!-- Avatar -->
        {#if player.avatar}
          <img
            src={player.avatar}
            alt="Avatar"
            class="w-7 h-7 rounded-lg bg-black/20 border border-white/10 object-contain p-0.5 shadow-sm"
          />
        {:else}
          <div class="w-7 h-7 rounded-lg bg-[#9FE88D]/20 text-[#9FE88D] border border-[#9FE88D]/30 font-bold text-xs flex items-center justify-center">
            {player.managerName.charAt(0) || "M"}
          </div>
        {/if}

        <!-- Navn + lagnavn -->
        <div class="min-w-0">
          <span class="font-bold text-white text-xs sm:text-sm truncate block hover:text-[#9FE88D] transition-colors">
            {player.managerName}
          </span>
          <p class="text-xs text-[#AEB9CC] truncate mt-0.5">
            {player.teamName}
          </p>
        </div>

        <!-- Rom-tag (egen kolonne fra sm og opp) -->
        {#if player.roomName}
          <span
            title={player.roomName}
            class="hidden sm:block text-[9px] w-[3.5rem] text-center truncate px-1 py-0.5 rounded font-bold uppercase tracking-wide border font-mono justify-self-center"
            style={`border-color: ${player.roomColor || "#9FE88D"}40; color: ${player.roomColor || "#9FE88D"}; background-color: ${player.roomColor || "#9FE88D"}15;`}
          >
            {player.roomTag ?? player.roomName}
          </span>
        {:else}
          <span class="hidden sm:block"></span>
        {/if}

        <!-- Høyre: Poeng & Hits -->
        <div class="text-right justify-self-end">
          <div class="font-mono font-bold text-sm sm:text-base text-[#9FE88D]">
            {player.effectivePoints}
            <span class="text-[10px] text-[#AEB9CC] font-normal">p</span>
          </div>

          {#if sortBy === "live" && player.transfersCost > 0 && deductHits}
            <span class="text-[10px] text-[#FB6F84] font-mono block">
              -{player.transfersCost} hits
            </span>
          {/if}
        </div>
      </div>
    {/each}
  </div>
</div>
