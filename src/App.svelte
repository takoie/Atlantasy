<script lang="ts">
  import "./window.css";
  import { invoke, isTauri } from "@tauri-apps/api/core";
  import SquadView from "./lib/components/squad/SquadView.svelte";
  import type { Id } from "../convex/_generated/dataModel";
  import TitleBar from "$lib/components/TitleBar.svelte";
  import WallOfFameBanner from "$lib/components/WallOfFameBanner.svelte";
  import Fixtures from "$lib/components/Fixtures.svelte";
  import LeagueOverview from "$lib/components/LeagueOverview.svelte";
  import AnalysisView from "$lib/components/AnalysisView.svelte";
  import ChatDrawer from "$lib/components/ChatDrawer.svelte";
  import AdminModal from "$lib/components/AdminModal.svelte";
  import RegisterModal from "$lib/components/RegisterModal.svelte";
  import WelcomeOnboarding from "$lib/components/WelcomeOnboarding.svelte";
  import NewsSection from "$lib/components/NewsSection.svelte";
  import CupView from "$lib/components/CupView.svelte";
  import RoomProfile from "$lib/components/room/RoomProfile.svelte";
  import Sidebar from "$lib/components/Sidebar.svelte";
  import WindowButtons from "$lib/components/WindowButtons.svelte";
  import Tooltip from "$lib/components/Tooltip.svelte";
  import UpdateToast from "$lib/components/UpdateToast.svelte";
  import LicensesModal from "$lib/components/LicensesModal.svelte";
  import ClaimFplTeamModal from "$lib/components/ClaimFplTeamModal.svelte";

  import { useQuery, useMutation, useAction } from "$lib/convex.svelte";
  import { api } from "../convex/_generated/api";
  import { Trophy, ArrowLeft, Crown, Sparkles, Flame, Award } from "lucide-svelte";
  import { onMount } from "svelte";

  // Reaktiv Convex Queries
  const communityEnabled = false;
  const roomsQuery = useQuery(api.rooms.listRooms);
  const settingsQuery = useQuery(api.admin.getSettings);
  const monthWinnersQuery = useQuery(api.admin.getMonthWinners);
  const standingLeadersQuery = useQuery(api.rooms.getStandingLeaders);
  const inviteCodesQuery = useQuery(api.admin.listInviteCodes);
  const usersQuery = useQuery(api.auth.listUsers);
  const articlesQuery = useQuery(api.articles.listArticles, () => communityEnabled ? {} : undefined);
  const allTeamsQuery = useQuery(api.rooms.getAllFplTeams);
  // Samme spørring som Cup-visningen bruker, så Convex deler abonnementet.
  const activeCupQuery = useQuery(api.cups.getActiveCup);
  let cupBadge = $derived.by(() => {
    const cup = activeCupQuery.data;
    return cup && cup.status === "active" ? `Runde ${cup.currentRound} av ${cup.totalRounds}` : null;
  });

  // Reaktiv State med Svelte 5 Runes
  let activeView = $state("leaderboard"); // "leaderboard" | "wall_of_fame" | "news"
  let workspaceBody=$state<HTMLDivElement>()
  $effect(()=>{void activeView; if(workspaceBody)workspaceBody.scrollTop=0})
  let profileId=$state<number|null>(null)
  let revision=$state(0)
  const headings:Record<string,string>={leaderboard:'Ligaoversikt',cup:'Cup',fixtures:'Fixtures',profile:'Spillerprofil',room:'Romprofil',insights:'Ligainnsikt',players:'Spilleranalyse',prices:'Priser'}
  const profiles=useQuery(api.rooms.getIndividualLeaderboard,()=>activeView==="profile"?{sortBy:"month"}:undefined)
  const ranks=useQuery(api.rooms.getLeagueFunStats,()=>activeView==="profile"?{timeframe:"season"}:undefined)
  let viewed=$derived(profiles.data?.find(t=>t.entryId===profileId)??profiles.data?.[0])
  let activeSort = $state<"live" | "month" | "season">("month");
  let selectedMonthKey = $state<string | null>(null); // null = inneværende måned
  let selectedRoomId = $state<string | null>(null);
  let activeChatChannel = $state("banter"); // "banter" | "room"
  let activeUserId = $state(localStorage.getItem("atlantasy_current_user_id"));
  let isSyncing = $state(false);
  let isChatOpen = $state(false);
  let showOnboarding = $state(false);

  // Modals state
  let isAdminModalOpen = $state(false);
  let isRegisterModalOpen = $state(false);
  let updateToast = $state<UpdateToast>();
  let isLicensesModalOpen = $state(false);
  let isClaimTeamModalOpen = $state(false);

  // Convex Mutations
  const sendMessageMutation = useMutation(api.chat.sendMessage);
  const deleteMessageMutation = useMutation(api.chat.deleteMessage);
  const editMessageMutation = useMutation(api.chat.editMessage);
  const updateSettingsMutation = useMutation(api.admin.updateSettings);
  const createInviteMutation = useMutation(api.admin.createInviteCode);
  const createManualUserMutation = useMutation(api.admin.createManualUser);
  const declareWinnerMutation = useMutation(api.admin.declareMonthWinner);
  const unpinAnnouncementMutation = useMutation(api.admin.unpinAnnouncement);
  const registerMutation = useMutation(api.auth.registerWithInvite);
  const loginOrRegisterMutation = useMutation(api.auth.loginOrRegister);
  const validateStep1Mutation = useMutation(api.auth.validateRegistrationStep1);
  const savePreferencesMutation = useMutation(api.auth.savePreferences);
  const claimMyFplTeamMutation = useMutation(api.auth.claimMyFplTeam);
  const adminLinkUserTeamMutation = useMutation(api.admin.adminLinkUserTeam);
  const setUserRoleMutation = useMutation(api.auth.setUserRole);
  const batchAssignMutation = useMutation(api.rooms.batchSaveRoomAssignments);
  const clearAllAssignmentsMutation = useMutation(api.rooms.clearAllRoomAssignments);
  const updateRoomMutation = useMutation(api.rooms.updateRoom);
  const createRoomMutation = useMutation(api.rooms.createRoom);
  const deleteRoomMutation = useMutation(api.rooms.deleteRoom);
  const updateTeamNameMutation = useMutation(api.rooms.updateTeamName);
  const startNewSeasonMutation = useMutation(api.admin.startNewSeason);
  const createArticleMutation = useMutation(api.articles.createArticle);
  const updateArticleMutation = useMutation(api.articles.updateArticle);
  const toggleArchiveArticleMutation = useMutation(api.articles.toggleArchiveArticle);
  const togglePinArticleMutation = useMutation(api.articles.togglePinArticle);
  const likeArticleMutation = useMutation(api.articles.likeArticle);
  const deleteArticleMutation = useMutation(api.articles.deleteArticle);
  const wipePreseededMutation = useMutation(api.admin.wipeAllPreseededData);
  const deleteAllUsersMutation = useMutation(api.admin.deleteAllUsers);
  const deleteUserMutation = useMutation(api.admin.deleteUser);
  const deleteInviteMutation = useMutation(api.admin.deleteInviteCode);
  const clearChatMutation = useMutation(api.admin.adminClearChat);
  const setWinnerOverridesMutation = useMutation(api.admin.setRoundAndRoomOverrides);
  const resetWinnerOverridesMutation = useMutation(api.admin.resetRoundAndRoomOverrides);

  // Convex Actions for Live FPL API Integration
  const syncLiveFplAction = useAction(api.fpl.syncLiveFplData);
  const fetchFplLeagueAction = useAction(api.fpl.fetchFplLeagueStandings);
  const fetchDeadlineAction = useAction(api.fpl.fetchNextDeadline);

  let nextDeadlineInfo = $state<{
    gameweek: number;
    name: string;
    displayWeek?: number;
    deadlineTime: string;
    deadlineEpoch: number;
  } | null>(null);

  // Utledet data med fallback
  let rooms = $derived(roomsQuery.data ?? []);
  let standingLeaders = $derived(standingLeadersQuery.data ?? null);
  let settings = $derived(settingsQuery.data ?? null);
  let monthWinners = $derived(monthWinnersQuery.data ?? null);
  let roomWinner = $derived(monthWinners?.roomWinner ?? null);
  let soloWinner = $derived(monthWinners?.soloWinner ?? null);
  let winnerHistory = $derived(monthWinners?.history ?? []);
  let inviteCodes = $derived(inviteCodesQuery.data ?? []);
  let users = $derived(usersQuery.data ?? []);
  let articles = $derived(articlesQuery.data ?? []);
  let fplTeams = $derived(allTeamsQuery.data ?? []);

  // Nåværende aktiv bruker (eller null hvis utlogget)
  let currentUser = $derived(
    activeUserId ? (users.find((u) => u._id === activeUserId) || null) : null
  );

  // Rommet der brukeren har laget sitt. Bare de som har lag i rommet (og administrator) kan innrede.
  let myTeamRoomId = $derived(fplTeams.find((t) => t.entryId === currentUser?.fplEntryId)?.roomId ?? null);
  let visitedRoomId = $state<string | null>(null); // null = eget rom
  let shownRoomId = $derived(visitedRoomId ?? myTeamRoomId ?? currentUser?.roomId ?? rooms[0]?._id ?? null);
  const challengesQuery = useQuery(api.roomProfile.countChallenges, () =>
    myTeamRoomId ? { roomId: myTeamRoomId } : undefined);

  // Brukerens egne valg ligger på brukeren i Convex, så de huskes til neste gang.
  let favorite = $derived(currentUser?.favoriteEntryId ?? null);
  let compact = $derived(currentUser?.compactMenu ?? false);
  function savePreferences(prefs: Omit<Parameters<typeof savePreferencesMutation.mutate>[0], "userId">) {
    if (!currentUser) return;
    savePreferencesMutation.mutate({ userId: currentUser._id, ...prefs })
      .catch((err) => console.error("Kunne ikke lagre valget:", err));
  }

  // Chat Query reaktiv på aktivt rom
  let activeRoomId = $derived(
    selectedRoomId || (currentUser?.roomId ?? rooms[0]?._id)
  );
  let currentRoom = $derived(rooms.find((r) => r._id === activeRoomId) || rooms[0]);

  const chatQuery = useQuery(api.chat.getMessages, () => !communityEnabled ? undefined : ({
    channel: activeChatChannel,
    roomId: activeChatChannel === "room" ? (activeRoomId as any) : undefined,
  }));
  let messages = $derived(chatQuery.data ?? []);

  let isConvexConnected = $derived(
    !roomsQuery.error && roomsQuery.data !== undefined
  );

  // A pending subscription is not evidence that the saved user has signed out.
  let timedOut = $state(false);
  let checkingUser = $derived(!!activeUserId && usersQuery.data === undefined);
  let connectionProblem = $derived(checkingUser && (timedOut || !!usersQuery.error));
  let readySent = false;
  $effect(() => {
    if (readySent || (checkingUser && !connectionProblem)) return;
    readySent = true;
    if (isTauri()) void invoke("startup_ready").catch(console.error);
  });

  onMount(() => {
    const timeout = setTimeout(() => timedOut = true, 8000);
    void refreshDeadline();
    const timer = setInterval(refreshDeadline, 15 * 60_000);
    return () => { clearInterval(timer); clearTimeout(timeout); };
  });

  async function refreshDeadline() {
    try {
      nextDeadlineInfo = await fetchDeadlineAction.execute({});
    } catch {
      nextDeadlineInfo = null;
    }
  }

  // Handlers
  function handleOnboardingComplete(userId: string, _userData: any) {
    activeUserId = userId;
    localStorage.setItem("atlantasy_current_user_id", userId);
    localStorage.setItem("atlantasy_has_onboarded", "true");
    showOnboarding = false;
  }


  function handleLogout() {
    activeUserId = null;
    profileId=null;
    visitedRoomId = null;
    activeSort = "month";
    selectedMonthKey = null;
    activeView = "leaderboard";
    selectedRoomId = null;
    isAdminModalOpen = false;
    isClaimTeamModalOpen = false;
    localStorage.removeItem("atlantasy_current_user_id");
    localStorage.removeItem("atlantasy_has_onboarded");
    showOnboarding = true;
  }

  async function handleSendMessage(content: string, channel: string, roomId?: string, imageUrl?: string) {
    if ((!content.trim() && !imageUrl) || !currentUser) return;
    try {
      await sendMessageMutation.mutate({
        senderId: currentUser._id,
        senderName: currentUser.username,
        senderRole: currentUser.role,
        senderAvatar: currentUser.avatar,
        channel,
        roomId: (roomId as any) || undefined,
        content: content.trim(),
        imageUrl: imageUrl || undefined,
      });
    } catch (err) {
      console.error("Kunne ikke sende melding:", err);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    if (!currentUser) return;
    try {
      await deleteMessageMutation.mutate({
        messageId: messageId as any,
        userId: currentUser._id,
      });
    } catch (err: any) {
      console.error("Kunne ikke slette melding:", err);
      alert(err.message || "Kunne ikke slette melding.");
    }
  }

  async function handleEditMessage(messageId: string, newContent: string) {
    if (!currentUser) return;
    try {
      await editMessageMutation.mutate({
        messageId: messageId as any,
        userId: currentUser._id,
        content: newContent,
      });
    } catch (err: any) {
      console.error("Kunne ikke redigere melding:", err);
      alert(err.message || "Kunne ikke redigere melding.");
    }
  }

  // Manuell synk. Den ordinære oppdateringen kjøres av serveren etter siste kamp
  // i hver runde (convex/autoSync.ts); knappen i sidemenyen er for alle innloggede brukere.
  // Serveren hopper over synken hvis den er kjørt for under 30 minutter siden (unntatt for admin).
  async function handleRefreshFpl() {
    if (!currentUser) return;
    isSyncing = true;
    try {
      const res = await syncLiveFplAction.execute({ userId: currentUser._id });
      if (res && res.success) {
        if ("skipped" in res) {
          console.log("FPL ble synket for under 30 minutter siden – bruker eksisterende data.");
        } else {
          console.log(`FPL synkronisert for GW ${res.gameweek}: ${res.syncedCount} lag.`);
        }
      } else if (res) {
        console.warn("FPL-synk avvist:", res.error);
      }
    } catch (err) {
      console.warn("FPL Live Sync feilet (bruker eksisterende data):", err);
    } finally {
      revision++;
      isSyncing = false;
    }
  }


  function handleOpenProfile(entryId: number) {
    profileId=entryId;
    activeView="profile";
  }

  function handleOpenRoom(roomId: string) {
    visitedRoomId = roomId;
    activeView = "room";
  }

  async function handleUpdateRoomName(roomId: string, newName: string, newTag?: string) {
    try {
      await updateRoomMutation.mutate({
        roomId: roomId as any,
        name: newName,
        tag: newTag,
        userId: currentUser?._id as any,
      });
    } catch (err: any) {
      alert(err.message || "Kunne ikke oppdatere rommet.");
    }
  }
</script>

<main
  class="flex flex-col h-screen w-screen text-[#E2E8F0] overflow-hidden font-sans select-none"
>
  <!-- Velkomstside for registrering & Innlogging (Låst uten gjestemodus) -->
  {#if checkingUser || showOnboarding || !activeUserId || !currentUser}
    <!-- Uten topplinjen må vinduet likevel kunne flyttes og lukkes. -->
    <div class="login-bar titlebar-drag-region" data-tauri-drag-region><WindowButtons /></div>
  {/if}
  {#if checkingUser}
    <div class="grid h-full place-content-center text-center gap-4" role="status">
      {#if connectionProblem}
        <h1 class="text-xl font-bold">Får ikke kontakt med ligaen</h1>
        <p>Vi prøver fortsatt å hente profilen din.</p>
        <button class="text-[color:var(--link)]" onclick={()=>location.reload()}>Prøv igjen</button>
      {:else}
        Henter profil …
      {/if}
    </div>
  {:else if showOnboarding || !activeUserId || !currentUser}
    <WelcomeOnboarding
      {rooms}
      {fplTeams}
      {users}
      onComplete={handleOnboardingComplete}
      onLoginOrRegister={(data) => loginOrRegisterMutation.mutate(data)}
      onValidateStep1={(data) => validateStep1Mutation.mutate(data)}
    />
  {:else}
  <div class="shell desktop" class:compact>
  <!-- Frameless Custom Titlebar -->
  <TitleBar
    onOpenLicenses={() => (isLicensesModalOpen = true)}
    heading={headings[activeView]??'Atlantasy'}
    onProfile={()=>currentUser?.fplEntryId?handleOpenProfile(currentUser.fplEntryId):isClaimTeamModalOpen=true}
    {currentUser}
    onLogin={() => (showOnboarding = true)}
    onLogout={handleLogout}
  />

  <!-- Hovedlayout med Venstremeny (Sidebar) og Dedikerte Sider -->

    <!-- Venstremeny (Sidebar) -->
    <Sidebar bind:compact={() => compact, (value) => savePreferences({ compactMenu: value })}
      {activeView}
      {cupBadge}
      roomBadge={challengesQuery.data ? "Duell" : null}
      onSync={handleRefreshFpl}
      {isSyncing}
      currentGw={settings?.currentGameweek ?? 1}
      {currentUser}
      deadlineEpoch={nextDeadlineInfo?.deadlineEpoch}
      deadlineLabel={nextDeadlineInfo?.name ? (nextDeadlineInfo.name.match(/GW\s*\d+/i)?.[0] || `GW ${settings?.currentGameweek ?? 1}`) : `GW ${settings?.currentGameweek ?? 1}`}
      onSelectView={(view) => {
        if(view==="profile")profileId=currentUser?.fplEntryId??favorite??profileId;
        if (view === "room") visitedRoomId = null;
        activeView = view;
        selectedRoomId = null;
      }}
      onOpenAdmin={() => {
        if (currentUser?.role === "admin") {
          isAdminModalOpen = true;
        }
      }}
      onOpenClaimTeam={() => (isClaimTeamModalOpen = true)}
      onCheckForUpdates={() => updateToast?.checkForUpdates(true)}
      onThemeChange={(theme) => savePreferences({ theme })}
    />

    <!-- Hovedinnholdsområde for valgt modul/side -->
    <div class="workspace-body" bind:this={workspaceBody}>
      <!-- Samlet ligaoversikt -->
      {#if activeView === "leaderboard" || activeView === "insights"}
        <LeagueOverview
          week={Math.max(settings?.currentGameweek ?? 1, nextDeadlineInfo?.displayWeek ?? 0)}
          pending={nextDeadlineInfo?.gameweek === settings?.currentGameweek && (nextDeadlineInfo?.deadlineEpoch ?? 0) > Date.now()}
          {favorite}
          insightsOnly={activeView === "insights"}
          currentGw={settings?.currentGameweek ?? 1}
          deductHits={settings?.deductTransferHits ?? true}
          bind:sortBy={activeSort}
          bind:selectedMonthKey
          bind:selectedRoomId
          {currentUser} onUpdateRoomName={handleUpdateRoomName}
          onOpenProfile={handleOpenProfile}
          onOpenRoom={handleOpenRoom}
        >
          {#if communityEnabled && (roomWinner || soloWinner)}
            <WallOfFameBanner
              {roomWinner}
              {soloWinner}
              onSelectRoom={(rId) => {
                selectedRoomId = rId;
                activeView = "leaderboard";
              }}
              onOpenWallOfFame={() => {
                activeView = "wall_of_fame";
                selectedRoomId = null;
              }}
            />
          {/if}
        </LeagueOverview>

      {:else if activeView==="profile"}
        {#if viewed}
          <SquadView {currentUser} team={viewed} list={profiles.data??[]} history={ranks.data?.rankGraph?.find(r=>r.entryId===viewed?.entryId)?.points??[]}
            gw={settings?.currentGameweek??1} deduct={settings?.deductTransferHits??true} {revision} bind:favorite={() => favorite, (entryId) => savePreferences({ favoriteEntryId: entryId ?? null })} onTeam={handleOpenProfile} onRoom={handleOpenRoom}/>
        {:else}
          <p>{profiles.isLoading?'Henter lag …':'Ingen lag tilgjengelig.'}</p>
        {/if}
      {:else if activeView === "room"}
        {#if shownRoomId}
          <RoomProfile roomId={shownRoomId} {rooms} myRoomId={myTeamRoomId} userId={currentUser._id}
            canEdit={currentUser.role === "admin" || shownRoomId === myTeamRoomId}
            onRoom={handleOpenRoom} openTeam={handleOpenProfile} />
        {:else}
          <p>{roomsQuery.isLoading ? "Henter rommet …" : "Ingen rom tilgjengelig."}</p>
        {/if}
      <!-- 3. Cup & Playoffs (Double Elimination) -->
      {:else if activeView === "fixtures"}
        <Fixtures {revision}/>
      {:else if activeView === "cup"}
        <CupView
          {currentUser}
          onOpenAdmin={() => (isAdminModalOpen = true)}
          onOpenProfile={handleOpenProfile}
        />

      <!-- Spilleranalyse og priser -->
      {:else if activeView === "players" || activeView === "prices"}
        <AnalysisView tab={activeView} />

      <!-- 4. Sanntids Liga-Chat & Banter (Fullskjerm / Dedikert Side) -->
      {:else if communityEnabled && activeView === "chat"}
        <ChatDrawer
          isFullPage={true}
          isOpen={true}
          {messages}
          {currentUser}
          {currentRoom}
          {users}
          {rooms}
          {standingLeaders}
          activeChannel={activeChatChannel}
          onSelectChannel={(c) => (activeChatChannel = c)}
          onSendMessage={handleSendMessage}
          onDeleteMessage={handleDeleteMessage}
          onEditMessage={handleEditMessage}
        />

      <!-- 5. Nyheter & Runderapporter -->
      {:else if communityEnabled && activeView === "news"}
        <NewsSection
          {articles}
          {currentUser}
          onBack={() => (activeView = "leaderboard")}
          onCreateArticle={(data) => {
            return createArticleMutation.mutate({
              ...data,
              userId: currentUser?._id,
              authorId: currentUser?._id,
            });
          }}
          onUpdateArticle={(data) => {
            return updateArticleMutation.mutate({
              ...data,
              userId: currentUser?._id,
            });
          }}
          onLikeArticle={(id) => likeArticleMutation.mutate({ articleId: id as any, userId: currentUser?._id || currentUser?.username })}
          onDeleteArticle={(id) => deleteArticleMutation.mutate({ articleId: id as any, userId: currentUser?._id })}
          onToggleArchive={(id) => toggleArchiveArticleMutation.mutate({ articleId: id as any, userId: currentUser?._id })}
          onTogglePin={(id) => togglePinArticleMutation.mutate({ articleId: id as any, userId: currentUser?._id })}
        />

      <!-- 6. Skrytevegg & Hedersvegg (Full Side) -->
      {:else if communityEnabled && activeView === "wall_of_fame"}
        <div class="flex-1 overflow-y-auto space-y-5 pr-1 pb-4 custom-scrollbar text-[#E2E8F0]">
          <div class="flex items-center justify-between pb-3 border-b border-white/10">
            <div class="flex items-center gap-2.5">
              <div class="p-2 rounded-xl bg-[#F4C152]/15 text-[#F4C152] border border-[#F4C152]/30">
                <Trophy class="w-5 h-5" />
              </div>
              <div>
                <h2 class="text-base font-bold text-white">Månedens vinnere og hedersvegg</h2>
                <p class="text-xs text-[#AEB9CC]">Offisiell hedersplass for de skarpeste FPL-rommene og solovinnerne</p>
              </div>
            </div>

            <button
              onclick={() => (activeView = "leaderboard")}
              class="px-3.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.055] text-xs font-semibold text-[#E2E8F0] border border-white/10 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft class="w-3.5 h-3.5" />
              <span>Tilbake til rom-tabell</span>
            </button>
          </div>

          <!-- Aktive Månedsvinnere i Rampelyset -->
          <div class="space-y-2.5">
            <div class="flex items-center gap-2">
              <Sparkles class="w-4 h-4 text-[#F4C152]" />
              <h3 class="text-xs font-bold uppercase tracking-wider text-[#F4C152]">
                Nåværende kårede månedsvinnere
              </h3>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- 🏆 Aktivt Vinnerrom -->
              {#if roomWinner}
                <div class="p-4 rounded-2xl bg-[var(--surface)] border border-[#F4C152]/40 space-y-3 shadow-sm relative overflow-hidden">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold uppercase tracking-wider text-[#F4C152] bg-[#F4C152]/15 px-2.5 py-0.5 rounded-md border border-[#F4C152]/30 flex items-center gap-1">
                      <Trophy class="w-3 h-3" />
                      <span>Månedens vinnerrom • {roomWinner.monthName || "Denne måneden"}</span>
                    </span>
                    <span class="text-2xl">🏆</span>
                  </div>
                  <div>
                    <h4 class="text-lg font-bold text-white">{roomWinner.winningRoom?.name || roomWinner.winnerName || "Vinnerrom"}</h4>
                    <p class="text-xs text-[#E2E8F0] leading-relaxed mt-1">
                      {roomWinner.content}
                    </p>
                  </div>
                  <div class="flex items-center justify-between pt-2 border-t border-white/10">
                    <div class="text-xs text-[#F4C152] font-mono font-bold">
                      Vinnende romsnitt: <strong class="text-white">{roomWinner.winningScore} pts</strong>
                    </div>
                    {#if roomWinner.winningRoomId}
                      <button
                        onclick={() => {
                          selectedRoomId = roomWinner.winningRoomId ?? null;
                          activeView = "leaderboard";
                        }}
                        class="px-2.5 py-1 rounded-lg bg-white/[0.04] text-[#F4C152] hover:bg-white/10 text-xs font-bold transition-colors border border-white/10 flex items-center gap-1"
                      >
                        <span>Se rom</span>
                        <Flame class="w-3.5 h-3.5" />
                      </button>
                    {/if}
                  </div>
                </div>
              {:else}
                <div class="p-5 rounded-2xl bg-white/[0.04] border border-white/10 text-center flex flex-col items-center justify-center space-y-1">
                  <Trophy class="w-8 h-8 text-[#AEB9CC] mb-1" />
                  <span class="text-xs font-bold text-white">Ingen aktiv romvinner kåret</span>
                  <span class="text-[11px] text-[#AEB9CC]">Kår vinnerrom i adminpanelet</span>
                </div>
              {/if}

              <!-- 👑 Aktiv Solovinner -->
              {#if soloWinner}
                <div class="p-4 rounded-2xl bg-[var(--surface)] border border-[#9FE88D]/40 space-y-3 shadow-sm relative overflow-hidden">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold uppercase tracking-wider text-[#9FE88D] bg-[#9FE88D]/15 px-2.5 py-0.5 rounded-md border border-[#9FE88D]/30 flex items-center gap-1">
                      <Crown class="w-3 h-3" />
                      <span>Månedens solovinner • {soloWinner.monthName || "Denne måneden"}</span>
                    </span>
                    <span class="text-2xl">👑</span>
                  </div>
                  <div>
                    <h4 class="text-lg font-bold text-white flex items-center gap-2">
                      <span>{soloWinner.winnerName || "Solovinner"}</span>
                      {#if soloWinner.winnerTeamName}
                        <span class="text-xs text-[#AEB9CC] font-normal">({soloWinner.winnerTeamName})</span>
                      {/if}
                    </h4>
                    <p class="text-xs text-[#E2E8F0] leading-relaxed mt-1">
                      {soloWinner.content}
                    </p>
                  </div>
                  <div class="flex items-center justify-between pt-2 border-t border-white/10">
                    <div class="text-xs text-[#9FE88D] font-mono font-bold">
                      Månedsscore: <strong class="text-white">{soloWinner.winningScore} pts</strong>
                    </div>
                    {#if soloWinner.winningRoomId}
                      <button
                        onclick={() => {
                          selectedRoomId = soloWinner.winningRoomId ?? null;
                          activeView = "leaderboard";
                        }}
                        class="px-2.5 py-1 rounded-lg bg-white/[0.04] text-[#9FE88D] hover:bg-white/10 text-xs font-bold transition-colors border border-white/10 flex items-center gap-1"
                      >
                        <span>Se rom</span>
                        <Crown class="w-3.5 h-3.5" />
                      </button>
                    {/if}
                  </div>
                </div>
              {:else}
                <div class="p-5 rounded-2xl bg-white/[0.04] border border-white/10 text-center flex flex-col items-center justify-center space-y-1">
                  <Crown class="w-8 h-8 text-[#AEB9CC] mb-1" />
                  <span class="text-xs font-bold text-white">Ingen aktiv solovinner kåret</span>
                  <span class="text-[11px] text-[#AEB9CC]">Kår solovinner i adminpanelet</span>
                </div>
              {/if}
            </div>
          </div>

          <!-- Månedshistorikk -->
          {#if winnerHistory && winnerHistory.length > 0}
            <div class="space-y-2.5 pt-2">
              <div class="flex items-center gap-2">
                <Award class="w-4 h-4 text-[#F4C152]" />
                <h3 class="text-xs font-bold uppercase tracking-wider text-white">
                  Tidligere måneders vinnere
                </h3>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                {#each winnerHistory as h}
                  <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                    <div>
                      <span class="text-[11px] font-bold text-[#F4C152]">{h.monthName}</span>
                      <p class="text-xs font-bold text-white mt-0.5">{h.winnerName || h.winningRoom?.name || "Rom"}</p>
                    </div>
                    <span class="text-xs font-mono font-bold text-[#9FE88D] bg-black/20 px-2 py-0.5 rounded border border-white/10">
                      {h.winningScore} pts
                    </span>
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>

  <!-- Chat Drawer (Slide-over fra høyre) -->
  {#if communityEnabled}
  <ChatDrawer
    isOpen={isChatOpen}
    {messages}
    {currentUser}
    {currentRoom}
    {users}
    {rooms}
    {standingLeaders}
    activeChannel={activeChatChannel}
    onClose={() => (isChatOpen = false)}
    onSelectChannel={(ch: string) => (activeChatChannel = ch)}
    onSendMessage={handleSendMessage}
    onDeleteMessage={handleDeleteMessage}
    onEditMessage={handleEditMessage}
  />

  {/if}
  <!-- Modaler -->

  <AdminModal
    {isConvexConnected}
    {communityEnabled}
    isOpen={isAdminModalOpen && currentUser?.role === "admin"}
    {currentUser}
    {settings}
    {rooms}
    {inviteCodes}
    {users}
    {fplTeams}
    monthWinnersData={monthWinners}
    onClose={() => (isAdminModalOpen = false)}
    onUpdateSettings={(s) => updateSettingsMutation.mutate({ ...s, adminUserId: currentUser?._id })}
    onCreateInviteCode={(c) => createInviteMutation.mutate({ ...c, adminUserId: currentUser?._id })}
    onDeclareWinner={(w) => declareWinnerMutation.mutate({ ...w, adminUserId: currentUser?._id })}
    onUnpinWinner={(id) => unpinAnnouncementMutation.mutate({ announcementId: id as any, adminUserId: currentUser?._id })}
    onBatchSaveAssignments={(assignments, clearUnassigned) => batchAssignMutation.mutate({ assignments, clearUnassigned, adminUserId: currentUser?._id })}
    onClearAllAssignments={() => clearAllAssignmentsMutation.mutate({ adminUserId: currentUser?._id })}
    onCreateRoom={(params) => createRoomMutation.mutate({ ...params, adminUserId: currentUser?._id })}
    onDeleteRoom={(roomId) => deleteRoomMutation.mutate({ roomId: roomId as any, adminUserId: currentUser?._id })}
    onUpdateRoomName={(roomId, newName, newTag) => updateRoomMutation.mutate({ roomId: roomId as any, name: newName, tag: newTag, adminUserId: currentUser?._id })}
    onUpdateTeamName={(entryId, newTeamName) => updateTeamNameMutation.mutate({ entryId, newTeamName, userId: currentUser?._id })}
    onStartNewSeason={(params) => startNewSeasonMutation.mutate({ ...params, adminUserId: currentUser?._id })}
    onSetUserRole={(uId, role) => setUserRoleMutation.mutate({ userId: uId as any, role, adminUserId: currentUser?._id })}
    onFetchFplLeague={(lId) => fetchFplLeagueAction.execute({ leagueId: lId })}
    onLinkUserTeam={(targetUserId, fplEntryId) => adminLinkUserTeamMutation.mutate({ targetUserId: targetUserId as any, fplEntryId, adminUserId: currentUser?._id })}
    onWipeAllPreseededData={() => wipePreseededMutation.mutate({ adminUserId: currentUser?._id })}
    onDeleteAllUsers={() => deleteAllUsersMutation.mutate({ adminUserId: currentUser?._id })}
    onDeleteUser={(uId) => deleteUserMutation.mutate({ userId: uId as any, adminUserId: currentUser?._id })}
    onDeleteInviteCode={(cId) => deleteInviteMutation.mutate({ codeId: cId as any, adminUserId: currentUser?._id })}
    onCreateManualUser={(params) => createManualUserMutation.mutate({ ...params, adminUserId: currentUser?._id })}
    onClearChat={(scope, roomId) => clearChatMutation.mutate({ adminUserId: currentUser?._id, scope, roomId: roomId as Id<"rooms"> | undefined })}
    onSetWinnerOverrides={(overrides) => setWinnerOverridesMutation.mutate({ ...overrides, adminUserId: currentUser?._id })}
    onResetWinnerOverrides={(params) => resetWinnerOverridesMutation.mutate({ ...params, adminUserId: currentUser?._id })}
  />

  <RegisterModal
    isOpen={isRegisterModalOpen}
    {rooms}
    onClose={() => (isRegisterModalOpen = false)}
    onRegister={async (data) => {
      try {
        const res = await registerMutation.mutate(data);
        activeUserId = res.userId;
        localStorage.setItem("atlantasy_current_user_id", res.userId);
        localStorage.setItem("atlantasy_has_onboarded", "true");
        isRegisterModalOpen = false;
        alert("Registrering fullført! Velkommen til ligaen.");
      } catch (err: any) {
        alert(err.message || "Kunne ikke fullføre registreringen.");
      }
    }}
  />

  {/if}
  <!-- Automatisk & Manuell Oppdateringsmodal (Tauri v2 + GitHub Releases) -->
  <UpdateToast bind:this={updateToast} />

  {#if currentUser}
  <!-- Lisenser Modal -->
  <LicensesModal
    bind:isOpen={isLicensesModalOpen}
  />

  <!-- Koble FPL-lag Modal for vanlig bruker -->
  <ClaimFplTeamModal
    isOpen={isClaimTeamModalOpen}
    {currentUser}
    {fplTeams}
    {users}
    onClose={() => (isClaimTeamModalOpen = false)}
    onRefreshFpl={handleRefreshFpl}
    onClaim={async (entryId) => {
      if (!currentUser) throw new Error("Logg inn for å koble til et lag.");
      await claimMyFplTeamMutation.mutate({
        userId: currentUser._id,
        fplEntryId: entryId,
      });
      alert("FPL-lag tilkoblet og låst til profilen din!");
    }}
  />
  {/if}
</main>
<Tooltip />
