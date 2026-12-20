<script lang="ts">
  const brandIcon = new URL("../../../app-icon.svg", import.meta.url).href;
  import {
    KeyRound,
    AlertCircle,
    ArrowRight,
    ArrowLeft,
    Users,
    Lock,
    CheckCircle2,
    Shirt,
  } from "lucide-svelte";
  import { formatConvexError } from "$lib/utils/formatError";

  let {
    rooms = [],
    fplTeams = [],
    users = [],
    onComplete = (_userId: string, _userData: any) => {},
    onLoginOrRegister = async (_data: any): Promise<{ userId: string; role: string; isNew?: boolean }> => {
      return { userId: "", role: "user" };
    },
    onValidateStep1 = async (_data: any): Promise<{ valid: boolean; role?: string; targetRoomId?: string | null }> => {
      return { valid: true };
    },
  }: {
    rooms?: any[];
    fplTeams?: any[];
    users?: any[];
    onComplete?: (userId: string, userData: any) => void;
    onLoginOrRegister?: (data: any) => Promise<{ userId: string; role: string; isNew?: boolean }>;
    onValidateStep1?: (data: any) => Promise<{ valid: boolean; role?: string; targetRoomId?: string | null }>;
  } = $props();

  let mode = $state<"register" | "login">("login");
  let step = $state<1 | 2>(1);

  // Skjemadata
  let username = $state("");
  let password = $state("");
  let inviteCode = $state("");
  let selectedFplEntryId = $state<number | null>(null);
  let selectedRoomId = $state("");

  let errorMessage = $state("");
  let isSubmitting = $state(false);
  let isValidating = $state(false);
  let validatedTargetRoomId = $state<string | null>(null);

  // Filtrer ut lag som allerede er registrert av en eksisterende bruker (forhindrer stjeling av lag)
  let availableFplTeams = $derived(
    fplTeams.filter((team) => !users.some((u) => u.fplEntryId === team.entryId))
  );

  // Finn valgt FPL-lag
  let selectedTeamObj = $derived(
    fplTeams.find((t) => t.entryId === selectedFplEntryId)
  );

  // Valider Steg 1 og gå til Steg 2
  async function handleProceedToStep2() {
    if (isValidating) return;
    errorMessage = "";
    if (!username.trim()) {
      errorMessage = "Vennligst oppgi et brukernavn.";
      return;
    }
    if (!password.trim()) {
      errorMessage = "Vennligst oppgi et passord.";
      return;
    }
    if (!inviteCode.trim()) {
      errorMessage = "Invitasjonskode er påkrevd for å registrere seg. Kontakt administrator for kode.";
      return;
    }

    isValidating = true;

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Kunne ikke nå databasen (tidsavbrudd). Sjekk internettforbindelsen eller at Convex kjører.")), 8000)
      );

      const res = (await Promise.race([
        onValidateStep1({
          username: username.trim(),
          password: password.trim(),
          inviteCode: inviteCode.trim().toUpperCase(),
        }),
        timeoutPromise,
      ])) as any;

      if (res && res.valid) {
        validatedTargetRoomId = res.targetRoomId ?? null;
        selectedRoomId = validatedTargetRoomId ?? selectedTeamObj?.roomId ?? "";
        step = 2;
      }
    } catch (err: any) {
      errorMessage = formatConvexError(err, "Ugyldig invitasjonskode eller brukernavn opptatt.");
    } finally {
      isValidating = false;
    }
  }

  // Fullfør registrering (fra Steg 2) eller ordinær innlogging
  async function handleSubmit() {
    errorMessage = "";

    if (mode === "login") {
      if (!username.trim() || !password.trim()) {
        errorMessage = "Vennligst oppgi både brukernavn og passord.";
        return;
      }
    }

    if (isSubmitting) return;
    if (mode === "register" && rooms.length && !selectedRoomId) {
      errorMessage = "Velg rommet du tilhører.";
      return;
    }

    isSubmitting = true;

    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Kunne ikke nå databasen (tidsavbrudd). Sjekk at Convex-serveren kjører.")), 8000)
      );

      const res = (await Promise.race([
        onLoginOrRegister({
          username: username.trim(),
          password: password.trim(),
          inviteCode: mode === "register" ? inviteCode.trim().toUpperCase() : undefined,
          fplEntryId: mode === "register" ? selectedFplEntryId ?? undefined : undefined,
          preferredRoomId: mode === "register" ? selectedRoomId || undefined : undefined,
        }),
        timeoutPromise,
      ])) as any;

      if (res && res.userId) {
        onComplete(res.userId, {
          username: username.trim(),
          role: res.role || "user",
          roomId: selectedRoomId,
          fplTeamName: selectedTeamObj?.teamName,
        });
      }
    } catch (err: any) {
      errorMessage = formatConvexError(err, "Noe gikk galt under innlogging eller registrering.");
    } finally {
      isSubmitting = false;
    }
  }
</script>

<div
  class="fixed inset-0 z-50 welcome-screen flex items-center justify-center p-4 select-none overflow-y-auto"
>
  <div
    class="relative w-full max-w-md bg-[var(--surface)] border border-white/10 rounded-2xl shadow-2xl p-5 md:p-6 space-y-4 my-auto text-[#E2E8F0] font-sans"
  >
    <!-- Tittel -->
    <div class="text-center pt-1">
      <h1 class="brand-lockup justify-center">
        <img src={brandIcon} alt="" /> Atlantasy <span>FPL</span>
      </h1>
    </div>

    <!-- Modusvelger (Ny spiller / Logg inn) -->
    <div class="grid grid-cols-2 gap-1 p-1 bg-black/20 rounded-xl border border-white/10 text-xs font-semibold">
      <button
        type="button"
        onclick={() => {
          mode = "register";
          step = 1;
          errorMessage = "";
        }}
        class={`py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
          mode === "register"
            ? "bg-[#9FE88D] text-[#16380c] font-bold shadow-sm"
            : "text-[#AEB9CC] hover:text-white"
        }`}
      >
        <span>Ny spiller</span>
      </button>

      <button
        type="button"
        onclick={() => {
          mode = "login";
          errorMessage = "";
        }}
        class={`py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
          mode === "login"
            ? "bg-[#9FE88D] text-[#16380c] font-bold shadow-sm"
            : "text-[#AEB9CC] hover:text-white"
        }`}
      >
        <span>Logg inn</span>
      </button>
    </div>

    <!-- Steg-indikator for Ny Spiller -->
    {#if mode === "register"}
      <div class="flex items-center justify-center gap-3 py-0.5">
        <div class="flex items-center gap-2">
          <span
            class={`w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
              step === 1
                ? "bg-[#9FE88D] text-[#16380c]"
                : "bg-[#9FE88D]/20 text-[#9FE88D] border border-[#9FE88D]/40"
            }`}
          >
            1
          </span>
          <span class={`text-xs font-semibold ${step === 1 ? "text-white" : "text-[#AEB9CC]"}`}>
            Konto & Invitasjon
          </span>
        </div>

        <div class="w-8 h-0.5 bg-white/10"></div>

        <div class="flex items-center gap-2">
          <span
            class={`w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
              step === 2
                ? "bg-[#9FE88D] text-[#16380c]"
                : "bg-black/20 text-[#AEB9CC] border border-white/10"
            }`}
          >
            2
          </span>
          <span class={`text-xs font-semibold ${step === 2 ? "text-white" : "text-[#AEB9CC]"}`}>
            FPL-lag og rom
          </span>
        </div>
      </div>
    {/if}

    <!-- Feilmelding -->
    {#if errorMessage}
      <div
        class="p-2.5 rounded-lg bg-[#FB6F84]/15 border border-[#FB6F84]/30 text-[#FB6F84] text-xs font-medium flex items-center gap-2 animate-in fade-in"
      >
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>{errorMessage}</span>
      </div>
    {/if}

    <!-- Skjema -->
    <div class="space-y-3.5 text-xs">
      <!-- MODUS 1: REGISTRERING -->
      {#if mode === "register"}
        {#if step === 1}
          <!-- STEG 1: Brukernavn, Passord & Invitasjonskode -->
          <div class="space-y-3 animate-in fade-in duration-150">
            <div>
              <label for="onboard-username" class="block font-semibold text-[#E2E8F0] mb-1">
                Ditt navn eller brukernavn *
              </label>
              <input
                id="onboard-username"
                type="text"
                bind:value={username}
                placeholder="Ditt navn eller kallenavn"
                class="w-full px-3.5 py-2 rounded-xl bg-black/20 border border-white/10 text-white focus:border-[#9FE88D] focus:outline-none"
              />
            </div>

            <div>
              <label for="onboard-password" class="block font-semibold text-[#E2E8F0] mb-1 flex items-center gap-1">
                <Lock class="w-3.5 h-3.5 text-[#AEB9CC]" />
                <span>Velg et passord / PIN *</span>
              </label>
              <input
                id="onboard-password"
                type="password"
                bind:value={password}
                placeholder="Enkelt passord eller PIN"
                class="w-full px-3.5 py-2 rounded-xl bg-black/20 border border-white/10 text-white focus:border-[#9FE88D] focus:outline-none"
              />
            </div>

            <div>
              <label for="onboard-invite" class="block font-semibold text-[#E2E8F0] mb-1 flex items-center justify-between">
                <span class="flex items-center gap-1.5">
                  <KeyRound class="w-3.5 h-3.5 text-[#9FE88D]" />
                  <span>Invitasjonskode *</span>
                </span>
                <span class="text-[11px] text-[#F4C152] font-normal">Påkrevd</span>
              </label>
              <input
                id="onboard-invite"
                type="text"
                bind:value={inviteCode}
                onkeydown={(e) => e.key === "Enter" && handleProceedToStep2()}
                placeholder="Invitasjonskode"
                class="w-full px-3.5 py-2 rounded-xl bg-black/20 border border-white/10 text-white font-mono uppercase focus:border-[#9FE88D] focus:outline-none"
              />
              <p class="text-[11px] text-[#AEB9CC] mt-1">
                Du må ha en gyldig kode fra administrator for å opprette konto.
              </p>
            </div>

            <button
              type="button"
              onclick={handleProceedToStep2}
              disabled={isValidating}
              class="w-full py-3 rounded-xl bg-[#9FE88D] hover:bg-[#8ce078] disabled:opacity-50 text-[#16380c] font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2 mt-2"
            >
              <span>{isValidating ? "Validerer kode..." : "Gå videre til lag og rom (steg 2 av 2)"}</span>
              <ArrowRight class="w-4 h-4" />
            </button>
          </div>

        {:else if step === 2}
          <!-- STEG 2: Velg FPL-lag & Rom -->
          <div class="space-y-3.5 animate-in fade-in duration-150">
            <!-- Godkjent status banner -->
            <div class="p-3 rounded-xl bg-[#9FE88D]/15 border border-[#9FE88D]/30 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <CheckCircle2 class="w-4 h-4 text-[#9FE88D]" />
                <span class="text-xs text-white font-semibold">
                  Kode godkjent for <strong class="text-[#9FE88D]">{username}</strong>
                </span>
              </div>
              <span class="text-[10px] font-mono font-bold text-[#9FE88D] bg-black/20 px-2 py-0.5 rounded border border-[#9FE88D]/30">
                {inviteCode.toUpperCase()}
              </span>
            </div>

            <!-- Velg FPL-lag -->
            <div>
              <label for="onboard-fpl-team" class="block font-semibold text-[#E2E8F0] mb-1 flex items-center gap-1.5">
                <Shirt class="w-3.5 h-3.5 text-[#70E1F8]" />
                <span>FPL-lag</span>
              </label>
              <select
                id="onboard-fpl-team"
                bind:value={selectedFplEntryId}
                onchange={(event) => {
                  const team = fplTeams.find((t) => t.entryId === Number(event.currentTarget.value));
                  if (!validatedTargetRoomId && team?.roomId) selectedRoomId = team.roomId;
                }}
                class="w-full px-3.5 py-2.5 rounded-xl bg-black/20 border border-white/10 text-white focus:border-[#9FE88D] focus:outline-none"
              >
                <option value={null}>-- Jeg velger lag senere / ikke på listen ennå --</option>
                {#each availableFplTeams as team (team.entryId)}
                  <option value={team.entryId}>
                    {team.teamName} ({team.managerName})
                  </option>
                {/each}
              </select>
              {#if availableFplTeams.length === 0}
                <p class="text-[11px] text-[#70E1F8] mt-1.5 leading-relaxed">
                  💡 Finner du ikke laget ditt? Ingen problem! Registrer deg nå, så kan du eller administrator koble til laget ditt etterpå.
                </p>
              {/if}
            </div>

            <!-- Velg Rom A1–A12 -->
            <div>
              <label for="onboard-room" class="block font-semibold text-[#E2E8F0] mb-1 flex items-center gap-1.5">
                <Users class="w-3.5 h-3.5 text-[#9FE88D]" />
                <span>Ditt rom</span>
              </label>
              {#if validatedTargetRoomId}
                <div class="p-2.5 rounded-xl bg-black/20 border border-white/10 text-white font-semibold flex items-center justify-between">
                  <span>{rooms.find((r) => r._id === validatedTargetRoomId)?.name || "Tildelt rom"}</span>
                  <span class="text-[10px] text-[#9FE88D] font-bold">Låst av invitasjonskode</span>
                </div>
              {:else}
                <select
                  id="onboard-room"
                  bind:value={selectedRoomId}
                  class="w-full px-3.5 py-2.5 rounded-xl bg-black/20 border border-white/10 text-white focus:border-[#9FE88D] focus:outline-none"
                >
                  <option value="" disabled>Velg rom</option>
                  {#each rooms as room}
                    <option value={room._id}>
                      {room.name} ({room.teams?.length || 0} spillere)
                    </option>
                  {/each}
                </select>
              {/if}
            </div>

            <div class="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onclick={() => (step = 1)}
                class="px-4 py-3 rounded-xl bg-black/20 hover:bg-white/[0.04] text-[#AEB9CC] hover:text-white border border-white/10 text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <ArrowLeft class="w-4 h-4" />
                <span>Tilbake</span>
              </button>

              <button
                type="button"
                onclick={handleSubmit}
                disabled={isSubmitting}
                class="flex-1 py-3 rounded-xl bg-[#9FE88D] hover:bg-[#8ce078] disabled:opacity-50 text-[#16380c] font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2"
              >
                <span>{isSubmitting ? "Oppretter konto..." : "Fullfør registrering"}</span>
                <ArrowRight class="w-4 h-4" />
              </button>
            </div>
          </div>
        {/if}

      <!-- MODUS 2: INNLOGGING -->
      {:else}
        <div class="space-y-3.5 animate-in fade-in duration-150">
          <div>
            <label for="login-username" class="block font-semibold text-[#E2E8F0] mb-1">
              Brukernavn
            </label>
            <input
              id="login-username" autocomplete="username"
              type="text"
              bind:value={username}
              placeholder="F.eks. Stian eller Admin"
              class="w-full px-3.5 py-2.5 rounded-xl bg-black/20 border border-white/10 text-white focus:border-[#9FE88D] focus:outline-none"
            />
          </div>

          <div>
            <label for="login-password" class="block font-semibold text-[#E2E8F0] mb-1 flex items-center gap-1">
              <Lock class="w-3.5 h-3.5 text-[#AEB9CC]" />
              <span>Passord / PIN</span>
            </label>
            <input
              id="login-password" autocomplete="current-password"
              type="password"
              bind:value={password}
              onkeydown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder="Passord eller PIN"
              class="w-full px-3.5 py-2.5 rounded-xl bg-black/20 border border-white/10 text-white focus:border-[#9FE88D] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onclick={handleSubmit}
            disabled={isSubmitting}
            class="w-full py-3 rounded-xl bg-[#9FE88D] hover:bg-[#8ce078] disabled:opacity-50 text-[#16380c] font-bold text-xs transition-all shadow-md flex items-center justify-center gap-2 mt-3"
          >
            <span>{isSubmitting ? "Logger inn..." : "Logg inn"}</span>
            <ArrowRight class="w-4 h-4" />
          </button>
        </div>
      {/if}
    </div>
  </div>
</div>
