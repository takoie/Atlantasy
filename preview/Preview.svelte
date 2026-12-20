<script>
  import SidebarTools from "$lib/components/SidebarTools.svelte";
  import {tick, onMount} from 'svelte'
  import {Trophy, Crown, Swords, Sparkles, Coins, UserSearch, X, Menu, PanelLeftOpen, PanelLeftClose, UserRound, ChevronDown, RefreshCw, ChartNoAxesColumn, CalendarDays} from 'lucide-svelte'
  import Fixtures from "$lib/components/Fixtures.svelte"
  import fixtures from "./fixtures.json"
  import FormTable from '$lib/components/FormTable.svelte'
  import SquadView from "$lib/components/squad/SquadView.svelte"
  import "../src/window.css"
  import Deadline from "$lib/components/Deadline.svelte"
  import Startup from "$lib/components/Startup.svelte"
  import {useAction,useQuery} from '$lib/convex.svelte'
  import {api} from '../convex/_generated/api'
  import LeagueStatsPanel from '$lib/components/LeagueStatsPanel.svelte'
  import CupView from '$lib/components/CupView.svelte'
  import PlayerAnalysis from '$lib/components/analysis/PlayerAnalysis.svelte'
  import PriceTracker from '$lib/components/analysis/PriceTracker.svelte'
  import mark from '../app-icon.svg'

  let page = $state('Ligaoversikt')
  let period = $state('month')
  let mobileMenu = $state(false)
  let selected = $state(null)
  let table = $state()
  let favorite = $state(null)
  import adminScreenshot from "./admin.png"
  let content, adminDialog, profileDialog
  let compact=$state(false)
  let month=$state('')
  let now=$state(Date.now())
  const months=useQuery(api.rooms.listAvailableMonths)
  const monthArg=()=>period==='month'&&month?{monthKey:month}:{}
  let followed=$derived(teams.data?.find(t=>t.entryId===favorite))
  const fetchDeadline=useAction(api.fpl.fetchNextDeadline)
  let deadline=$state(null)
  let delayed = $state(false)
  let refreshing=$state(false)
  let revision=$state(0)
  async function refresh(){
    if(refreshing)return
    refreshing=true
    try{deadline=await fetchDeadline.execute({})}
    catch{deadline=null}
    finally{refreshing=false}
  }
  function sync(){
    revision++
    void refresh()
  }
  function standings(){
    // Resubscribe to the live read-only tables without resetting the selected view.
    void revision
    return {sortBy:period,...monthArg()}
  }
  onMount(()=>{
    refresh()
    const ticker=setInterval(()=>now=Date.now(),1000)
    const interval=setInterval(refresh,900000)
    const timer=setTimeout(()=>delayed=true,9000)
    return ()=>{clearInterval(ticker);clearTimeout(timer);clearInterval(interval)}
  })
  const menu = [
    ['Ligaoversikt',ChartNoAxesColumn],['Cup',Swords],['Spillerprofil',UserRound],['Fixtures',CalendarDays],['Ligainnsikt',Sparkles],
    ['Spilleranalyse',UserSearch],['Priser',Coins]
  ]
  const settings = useQuery(api.admin.getSettings)
  const winners = useQuery(api.admin.getRoundAndRoomWinnersStatus)
  const history = useQuery(api.rooms.getLeagueFunStats,()=>({timeframe:'season'}))
  const facts = useQuery(api.rooms.getLeagueFunStats,()=>period==='season'?undefined:{timeframe:period==='live'?'round':'month',...monthArg()})
  const teams = useQuery(api.rooms.getIndividualLeaderboard,standings)
  const rooms = useQuery(api.rooms.getLeaderboard,standings)
  const players = useQuery(api.players.listPlayers,()=>['Spilleranalyse','Priser'].includes(page)?{}:undefined)
  const movers = useQuery(api.players.listPriceMovers,()=>page==='Priser'?{}:undefined)
  const changes = useQuery(api.players.recentPriceChanges,()=>page==='Priser'?{limit:80}:undefined)

  let gw = $derived(settings.data?.currentGameweek ?? history.data?.rankGraphGws?.at(-1))
  let winner = $derived(winners.data?.activeRoundWinner)
  let bestRoom = $derived(winners.data?.activeTopRoom)
  let activeEntry = $derived(selected ?? favorite ?? teams.data?.[0]?.entryId)
  let profile = $derived(teams.data?.find(t=>t.entryId===activeEntry))
  let selectedGraph = $derived(history.data?.rankGraph?.find(t=>t.entryId===activeEntry)?.points??[])
  const fmt = n=>n==null?'–':n.toLocaleString('nb-NO',{maximumFractionDigits:1})
  function openTeam(id){
    selected=id
    go('Spillerprofil')
  }
  async function go(name){
    page=name
    mobileMenu=false
    await tick()
    content.scrollTop=0
  }
</script>
<svelte:head><link rel="icon" href={mark}/></svelte:head>
<Startup>
<div class="shell" class:compact>
  <header class="bar">
    <button class="mobile" aria-label="Meny" aria-expanded={mobileMenu} onclick={()=>mobileMenu=!mobileMenu}><Menu size={21}/></button>
    <h1>{page}</h1>
    <span class="status"><i class:online={teams.data && !teams.error}></i>{teams.error?'Frakoblet':teams.data?'Tilkoblet':'Kobler til'}</span>
    <button class="sync" aria-label="Synk" title="Hent ligadata på nytt i forhåndsvisningen" disabled={refreshing} onclick={sync}><RefreshCw size={16}/>Synk</button>
    <button class="account" aria-label="Profil" onclick={()=>favorite?openTeam(favorite):profileDialog.showModal()}>
      <span class="avatar">{#if followed}{followed.teamName.slice(0,2).toUpperCase()}{:else}<UserRound size={18}/>{/if}</span>
      <span>{followed?.teamName ?? 'Gjest'}</span><ChevronDown size={14}/>
    </button>
  </header>
  {#if mobileMenu}<button class="scrim" aria-label="Lukk meny" onclick={()=>mobileMenu=false}></button>{/if}
  <aside class="side-menu" class:opened={mobileMenu} style:--step={menu.findIndex(entry=>entry[0]===page)}>
    <div class="brand-lockup"><img src={mark} alt="Atlantasy"/><b>Atlantasy</b></div>
    <nav aria-label="Hovedmeny">
      {#each menu as entry}
        {@const Icon=entry[1]}
        <button class:active={page===entry[0]} aria-current={page===entry[0]?'page':undefined} title={entry[0]} onclick={()=>go(entry[0])}><Icon size={18}/><span>{entry[0]}</span></button>
      {/each}
      <button class="rail-toggle" aria-expanded={!compact} title={compact?"Utvid meny":"Trekk inn meny"} aria-label={compact?"Utvid meny":"Trekk inn meny"} onclick={()=>compact=!compact}>
        {#if compact}<PanelLeftOpen size={18}/>{:else}<PanelLeftClose size={18}/><span>Trekk inn meny</span>{/if}
      </button>
    </nav>
    <div class="bottom">
      <Deadline epoch={deadline?.deadlineEpoch} label={deadline?.name??""}/>
      <SidebarTools onAdmin={()=>{mobileMenu=false;adminDialog.showModal()}}/>
    </div>
  </aside>
  <main bind:this={content}>
  {#if page==='Ligaoversikt'||page==='Ligainnsikt'}
    <div class="heading">
      {#if period==='month' && months.data?.length}
        <label class="month"><CalendarDays size={17}/><select aria-label="Velg måned" bind:value={month}>
          <option value="">{months.data.find(m=>m.isCurrent)?.monthName??'Denne måneden'}</option>
          {#each months.data.filter(m=>!m.isCurrent) as m}<option value={m.monthKey}>{m.monthName}</option>{/each}
        </select></label>
      {:else}<strong>{period==='season'?'Hele sesongen':'Runde '+Math.max(gw??1,deadline?.displayWeek??0)}</strong>{/if}
      <div class="seg">
        {#each [['live','Uke'],['month','Måned'],['season','Sesong']] as option}
          <button aria-pressed={period===option[0]} onclick={()=>period=option[0]}>{option[1]}</button>
        {/each}
      </div>
    </div>
    {#if teams.error||rooms.error||history.error||((!teams.data||!rooms.data)&&delayed)}
      <p class="notice">Kunne ikke hente alle ligadata. Sjekk tilkoblingen og <button onclick={()=>location.reload()}>prøv igjen</button>.</p>
    {/if}
    {#if page==='Ligaoversikt'}
    {#if winner||bestRoom}
    <div class="leaders">
      {#if bestRoom}
        <button class="best" onclick={()=>table.revealRoom(bestRoom.roomId)}>
          <i class="award"><Trophy size={20}/></i><span><small>Beste rom · GW {gw}</small><strong>{bestRoom.name}</strong></span>
          <b>{fmt(bestRoom.score)} p</b>
        </button>
      {/if}
      {#if winner}
        <button class="solo" onclick={()=>openTeam(winner.entryId)}>
          <i class="award"><Crown size={21}/></i><span><small>Rundevinner · GW {gw}</small><strong>{winner.teamName}</strong></span>
          <b>{fmt(winner.points)} p</b>
        </button>
      {/if}
    </div>
    {/if}

    <FormTable week={Math.max(gw??1,deadline?.displayWeek??0)} pending={deadline?.gameweek===gw&&deadline?.deadlineEpoch>now} currentGw={gw??1} monthRounds={facts.isLoading||rooms.isLoading?[]:[...(facts.data?.gameweeksInWindow??[]),...(rooms.data??[]).flatMap(r=>r.monthBreakdown.map(b=>b.gw))]} deductHits={settings.data?.deductTransferHits??true} rooms={rooms.data??[]} teams={teams.data??[]} history={history.data} {period}
      busy={rooms.isLoading||teams.isLoading} {favorite} {openTeam} bind:this={table}/>
    {/if}
    <section id="insights">
      <LeagueStatsPanel funStats={period==='season'?history.data:facts.data}
        timeframe={period==='live'?'round':period} onOpenProfile={openTeam}/>
    </section>
  {:else if page==='Spillerprofil'}
    {#if profile}
      <SquadView preview team={profile} list={teams.data} history={selectedGraph} {gw} {revision}
        deduct={settings.data?.deductTransferHits??true} bind:favorite onTeam={openTeam}/>
    {:else}
      <p class="notice">{teams.isLoading?'Henter lag …':'Ingen lag tilgjengelig.'}</p>
    {/if}
  {:else if page==='Fixtures'}
    <Fixtures snapshot={fixtures}/>
  {:else if page==='Cup'}
    <div class="module"><CupView onOpenProfile={openTeam}/></div>
  {:else}
    <div class="module">
      {#if page==='Spilleranalyse'}
        <PlayerAnalysis players={players.data?.players??[]} clubs={players.data?.clubs??[]}/>
      {:else}
        <PriceTracker players={players.data?.players??[]} clubs={players.data?.clubs??[]} movers={movers.data?.players??[]} changes={changes.data??[]}/>
      {/if}
    </div>
  {/if}
  </main>
</div>
<dialog bind:this={profileDialog} aria-label="Velg lag">
  <button class="close" aria-label="Lukk profil" onclick={()=>profileDialog.close()}><X size={19}/></button>
  <h2>Velg favorittlag</h2>
  <p class="text-sm text-slate-400 my-3">Marker et lag i denne forhåndsvisningen.</p>
  {#each teams.data??[] as team}
    <button class="block w-full p-2 text-left rounded-lg hover:bg-white/10" onclick={()=>{favorite=team.entryId;profileDialog.close();openTeam(favorite)}}>{team.teamName}</button>
  {/each}
</dialog>
<dialog class="admin-preview" bind:this={adminDialog} aria-label="Forhåndsvisning av administrasjon">
  <button class="close" aria-label="Lukk administrasjon" onclick={()=>adminDialog.close()}><X size={19}/></button>
  <p>Skjermbilde med eksempeldata · Endringer gjøres i appen</p>
  <img src={adminScreenshot} alt="Lagoppsett med sidemeny, ledige lag og romfordeling"/>
</dialog>


</Startup>
<style>
  :global(:root){--app-bg:#0e141c;--surface:#161f2b;--surface-2:#202c3a;--accent:#a4e896;--muted:#9dadc0;--edge:#273342;--hairline:#ffffff0e}
  .module{display:flex;align-items:center}
  h2{font-size:24px;font-weight:750}
  section{height:max(560px,81vh)}
  .notice{padding:24px;text-align:center;color:var(--muted)}
  .notice button{text-decoration:underline}
  .module{height:100%;align-items:stretch;flex-direction:column;gap:16px}
  dialog{margin:auto;background:var(--surface);color:var(--ink);padding:26px;width:min(435px,94vw);border-radius:18px;border:1px solid var(--edge)}
  .admin-preview{width:min(1270px,96vw);padding:12px;background:var(--inset-bg)}
  .admin-preview p{font-size:13px;padding:10px 44px 18px 8px}
  .admin-preview img{margin:auto;max-height:80vh}
  dialog::backdrop{background:#080f1cc9;backdrop-filter:blur(4px)}
  dialog h2{margin-top:9px}
  .close{position:absolute;top:15px;right:15px;padding:7px}
</style>
