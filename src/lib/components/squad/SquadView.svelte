<script lang="ts">
  import type {SquadPlayer} from './squadTypes'
  import type {FunctionReturnType} from "convex/server"
  type Team=FunctionReturnType<typeof api.rooms.getIndividualLeaderboard>[number]
  type Live={chips?:{name:string;gw:string;status:string}[];pitch:SquadPlayer[];bench:SquadPlayer[];gameweek:number;squadPoints:number;clubShorts:Record<string,string>;activeChip?:string|null;eventTransfersCost:number}

  import {Shirt, Trophy, TrendingUp, Zap, Settings, ExternalLink, Star, Armchair, ArrowDownUp, ChartNoAxesColumn, RefreshCw} from "lucide-svelte"
  import ProfileSettings from "../ProfileSettings.svelte"
  import ProfileRecords from "../ProfileRecords.svelte"
  import {openExternalUrl} from "$lib/utils/openUrl"
  import {useAction,useQuery} from "$lib/convex.svelte"
  import {api} from "../../../../convex/_generated/api"
  import {armband, CHIP_LABELS, POSITION_NAMES} from "$lib/components/squad/squadTypes"
  import TeamPicker from "./TeamPicker.svelte"
  import SquadPlayerSheet from "$lib/components/squad/SquadPlayerSheet.svelte"
  import {tick} from "svelte"

  let {preview=false,currentUser,team,list,history,gw,revision,deduct,favorite=$bindable(),onTeam,onRoom}:{preview?:boolean;currentUser?:{_id:string;role:string;fplEntryId?:number}|null;team:Team;list:Team[];history:{gw:number;rank:number}[];gw:number;revision:number;deduct:boolean;favorite:number|null;onTeam:(id:number)=>void;onRoom?:(id:string)=>void}=$props()
  const fetchSquad=useAction(api.fpl.fetchLiveTeamSquad)
  const colors:Record<string,string>={ARS:'#ef5058',AVL:'#ab4670',BOU:'#e74955',BRE:'#fc5359',BHA:'#529efa',BUR:'#ab4462',CHE:'#457af3',CRY:'#527afa',EVE:'#4878df',FUL:'#e8edef',IPS:'#618ae6',LEE:'#f4f7fa',LEI:'#477aea',LIV:'#fa494e',MCI:'#83cef5',MUN:'#ed4546',NEW:'#edeeee',NFO:'#ee414d',SOU:'#f24548',SUN:'#ed5357',TOT:'#eaeef6',WHU:'#aa4761',WOL:'#f9ad39'}
  const positions=['GKP','DEF','MID','FWD']
  let entry=$derived(team.entryId)
  const details=useQuery(api.rooms.getTeamProfile,()=>({entryId:entry}))
  let profile=$derived(details.data?.entryId===entry?details.data:null)
  let canEdit=$derived(preview || (!!profile?.user && !!currentUser && (currentUser.role==="admin" || currentUser._id===profile.user._id || currentUser.fplEntryId===entry)))
  const tabs=[["pitch","Lagoppstilling",Shirt],["trophies","Trofeer",Trophy],["stats","Statistikk",TrendingUp],["chips","Chips",Zap],["settings","Innstillinger",Settings]] as const
  let editingEntry=$state<number>()
  let tab=$state<typeof tabs[number][0]>("pitch")
  $effect(()=>{ if(tab==='settings' && !canEdit)tab='pitch' })
  let squad=$state<Live|null>(null),focus=$state<SquadPlayer|null>(null),failed=$state(false),retry=$state(0)
  let detail=$state<HTMLDivElement>()
  $effect(()=>{
    const id=entry
    void revision
    void retry
    void gw
    let stale=false
    squad=null
    focus=null
    failed=false
    fetchSquad.execute({entryId:id}).then(r=>{
      if(stale)return
      if(r?.success && r.pitch?.length)squad=r as Live
      else failed=true
    }).catch(()=>{if(!stale)failed=true})
    return ()=>{stale=true}
  })
  let rows=$derived(positions.map(pos=>squad?.pitch.filter(p=>p.pos===pos)??[]))
  let bench=$derived(squad?.bench??[])
  let subs=$derived(bench.filter(p=>!p.counts).reduce((n,p)=>n+p.rawPoints,0))
  let cost=$derived(deduct ? squad?.eventTransfersCost??0 : 0)
  let points=$derived(squad ? squad.squadPoints-cost : null)
  let captain=$derived(squad?.pitch.find(p=>p.counts && p.multiplier>1))
  let picked:HTMLElement
  async function inspect(p:SquadPlayer,event:MouseEvent & {currentTarget:HTMLButtonElement}){
    picked=event.currentTarget
    focus=p
    await tick()
    detail?.focus({preventScroll:true})
    detail?.scrollIntoView({block:"nearest"})
  }
  async function closeDetail(){
    focus=null
    await tick()
    picked?.focus()
  }
</script>

{#snippet jersey(p:SquadPlayer)}
  {@const color=p.pos==='GKP'?'#f9c96a':colors[p.club]??'#94daca'}
  {@const band=armband(p)}
  <span class="shirt">
    <svg viewBox="0 0 56 50" fill={color} aria-hidden="true">
      <path d="M18 3Q28 10 38 3L48 7L55 19L45 25L41 20V47Q28 50 15 47V20L11 25L1 19L8 7Z" stroke="#ffffff50"/>
      <path d="M18 3Q28 20 38 3Q28 9 18 3" fill="#102735"/>
      <path d="M9 8L17 6L15 18L11 25L1 19Z M47 8L39 6L41 18L45 25L55 19Z" fill={p.pos!=='GKP' && p.club==='ARS'?'#fff':'#ffffff30'}/>
      <path d="M15 20L20 46L15 47ZM41 20L36 46L41 47Z" fill="#07161e25"/>
      {#if p.pos!=='GKP' && ['NEW','BRE','SUN','BHA','BOU','CRY'].includes(p.club)}
        <path d="M20 9V47M28 13V48M36 9V47" fill="none" stroke={['NEW','BOU'].includes(p.club)?'#152331':p.club==='CRY'?'#db3543':'#fff'} stroke-width="4"/>
      {/if}
      <path d="M32 15h6v5l-3 2-3-2z" fill="#132331" stroke="#ffffffaa"/>
    </svg>
    {#if band}<b class:vice={band.kind==='vice'} class:out={band.kind==='out'}>{band.label}</b>{/if}
  </span>
{/snippet}

<div class="profile">
  <div class="identity">
    {#if profile?.user?.avatar}<img class="portrait" src={profile.user.avatar} alt=""/>{/if}
    <div class="team">
      <TeamPicker {team} {list} {onTeam}/>
      <p>{profile?.user?.username??team.managerName} · {#if team.roomId && onRoom}{@const roomId=team.roomId}<button class="room-link" onclick={()=>onRoom(roomId)}>{team.roomName}</button>{:else}{team.roomName??"Uten rom"}{/if} · #{entry}</p>
    </div>
    <button class="fav" title={favorite===entry?"Fjern markering":"Marker laget i tabellen"} aria-label="Favorittlag" aria-pressed={favorite===entry} onclick={()=>favorite=favorite===entry?null:entry}><Star size={20} fill={favorite===entry?"currentColor":"none"}/></button>
    <div class="metrics">
      <span>{team.monthName??"Måned"}<b>{team.monthPoints??"–"}</b></span>
      <span>Sesong<b>{team.seasonPoints??"–"}</b></span>
      <span class="total">Runde {squad?.gameweek??gw}<b>{points??team.livePoints??"–"} p</b></span>
    </div>
  </div>
  <nav class="profile-tabs" aria-label="Spillerprofil">
    {#each tabs as [key,label,Icon]}
      {#if key!=='settings' || canEdit}
        <button aria-pressed={tab===key} onclick={()=>{tab=key;focus=null;if(key==='settings')editingEntry=entry}}>
          <Icon size={16}/>{label}
          {#if key==='trophies' && profile}<small>{profile.cupTrophies.length+profile.monthlyTrophies.length}</small>{/if}
        </button>
      {/if}
    {/each}
    {#if profile?.fplUrl}
      <button class="external" title="Åpne laget i Fantasy Premier League" onclick={()=>openExternalUrl(profile?.fplUrl)}>FPL<ExternalLink size={14}/></button>
    {/if}
  </nav>
  {#if canEdit && profile && (editingEntry===entry || tab==='settings')}
    {#key profile.entryId}
      <div hidden={tab!=='settings'}><ProfileSettings {profile} {preview}/></div>
    {/key}
  {/if}
  {#if tab==='stats'||tab==='trophies'}
    {#if profile}
      <ProfileRecords {profile} stats={tab==='stats'}/>
    {:else}
      <p role="status">{details.isLoading?'Henter historikk …':'Kunne ikke hente historikk for laget.'}</p>
    {/if}
  {:else if tab==='chips'}
    <div class="chips">
      {#each squad?.chips??[] as chip}
        <div><Zap size={17}/><strong>{CHIP_LABELS[chip.name]??chip.name}</strong><span>{chip.status} · {chip.gw}</span></div>
      {:else}
        {#if failed}<button onclick={()=>retry++}>Kunne ikke hente chips. Prøv igjen</button>
        {:else}<p>{squad?'Ingen brukte chips registrert.':'Henter chips …'}</p>{/if}
      {/each}
    </div>
  {:else if tab==="pitch"}
  {#if squad}
    <div class="formation"><strong>Startellever</strong> {rows.slice(1).map(r=>r.length).join(" – ")}
      {#if squad.activeChip}<b>{CHIP_LABELS[squad.activeChip]??squad.activeChip}</b>{/if}
    </div>
    <div class="layout">
      <div class="field">
        <div class="markings" aria-hidden="true"><i></i></div>
        {#each rows as row}
          <div class="line" class:five={row.length===5}>
            {#each row as p}
              <button class="player" aria-pressed={focus?.id===p.id} title={p.name+' · '+p.club+' · '+p.minutes+' min'} onclick={e=>inspect(p,e)}>
                {@render jersey(p)}
                <span class="tag"><strong>{p.name}</strong><b class:high={p.points>=8}>{p.counts?p.points:0}</b></span>
                <small>{p.club} · {p.autoSub ? (p.autoSub==='in'?'Inn':'Ut') : p.minutes?p.minutes+'′':p.opponent??'0′'}</small>
              </button>
            {/each}
          </div>
        {/each}
      </div>
      <div class="rail">
        {#if focus}
          {#key focus.id}
            <div class="detail" tabindex="-1" bind:this={detail}>
              <SquadPlayerSheet player={focus} gameweek={squad.gameweek} clubShorts={squad.clubShorts??{}} onBack={closeDetail}/>
            </div>
          {/key}
        {:else}
          <div class="summary">
            <h3><ArrowDownUp size={16}/> Rundepoeng</h3>
            <p>Spillerpoeng <b>{squad.squadPoints}</b></p>
            {#if captain}<p class="note">{captain.name} · kaptein <b>{captain.rawPoints} × {captain.multiplier} = {captain.points}</b></p>{/if}
            <p>Byttekostnad <b>{cost?'−'+cost:0}</b></p>
            <p class="net">Tellende poeng <b>{points}</b></p>
          </div>
        {/if}
        <div class="bench">
          <h3><Armchair size={17}/> Benk <small>{subs} p utenfor laget</small></h3>
          {#each bench as p,i}
            <button aria-pressed={focus?.id===p.id} onclick={e=>inspect(p,e)}>
              <small>{p.pos==="GKP"?"K":i}</small>
              {@render jersey(p)}
              <span><strong>{p.name}</strong><small>{p.club} · {POSITION_NAMES[p.pos]} · {p.minutes}′</small></span>
              <b class:counted={p.counts}>{p.counts?'Teller · ':''}{p.counts?p.points:p.rawPoints} p</b>
            </button>
          {/each}
        </div>
      </div>
    </div>
  {:else}
    <div class="waiting" role="status">
      {#if failed}
        Lagoppstillingen er ikke tilgjengelig akkurat nå.
        <button onclick={()=>retry++}><RefreshCw size={16}/> Prøv igjen</button>
      {:else}<RefreshCw size={21} class="animate-spin"/> Henter lagoppstillingen …{/if}
    </div>
  {/if}
  {#if history.length}
    <div class="history">
      <h3><ChartNoAxesColumn size={17}/> Plassering i ligaen</h3>
      {#each history.slice(-8) as p}<span>R{p.gw} <b>{p.rank}.</b></span>{/each}
    </div>
  {/if}
  {/if}
</div>

<style>
  .profile-tabs,.profile-tabs button,.chips div{display:flex;align-items:center;gap:8px}
  .profile-tabs{flex-wrap:wrap;gap:4px;margin-bottom:18px}
  .profile-tabs button{font-size:13px;font-weight:650;white-space:nowrap;padding:10px 14px;border-radius:20px;color:var(--muted);transition:background .15s,color .15s}
  .profile-tabs button:hover{background:var(--hairline-soft);color:var(--ink)}
  .profile-tabs button[aria-pressed=true]{background:var(--green);color:#122821}
  .profile-tabs small{color:inherit;opacity:.8}
  .profile-tabs .external{margin-left:auto}
  .portrait{width:42px;height:42px;object-fit:contain;border-radius:14px}
  .chips{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:12px}
  .chips div{padding:16px;border-radius:16px;background:var(--inset-bg);color:var(--link)}
  .chips strong{color:var(--ink)}
  .chips span{margin-left:auto;font-size:12px;color:var(--muted)}
  @container(max-width:805px){.profile-tabs button{font-size:12px;padding:9px 10px;gap:6px}}
  @container(max-width:560px){.profile-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}.portrait{display:none}}
  .profile{font-size:14px;--green:var(--accent)}
  .identity,.metrics,.formation,.line,.bench button,.summary p,h3,.history,.waiting,.waiting button{display:flex;align-items:center;gap:10px}
  .identity{margin-bottom:17px}
  .team{min-width:0}
  .team p,.metrics span,small,.formation,.history span{color:var(--muted);font-size:12px}
  .room-link{color:var(--link)}
  .room-link:hover{text-decoration:underline}
  .fav{padding:7px;color:var(--muted)}
  .fav:hover,.fav[aria-pressed=true]{color:var(--gold)}
  .metrics{margin-left:auto;gap:clamp(14px,3vw,56px);white-space:nowrap}
  .metrics b{display:block;color:var(--ink);font-size:20px;line-height:1.3}
  .metrics .total,.metrics .total b,.counted,.net{color:var(--link)}
  .formation{margin-bottom:10px;font-variant-numeric:tabular-nums}
  .formation strong{font-size:14px;color:var(--ink)}
  .formation b{color:var(--gold)}
  .layout{display:grid;grid-template-columns:minmax(0,1fr) clamp(252px,29%,380px);gap:clamp(14px,2vw,32px);align-items:start}
  .field{position:relative;isolation:isolate;background:repeating-linear-gradient(0deg,#ffffff03 0 10%,transparent 10% 20%),radial-gradient(ellipse at top,#255649,#133638);border-radius:22px;padding:10px 5px;display:grid;grid-template-rows:repeat(4,1fr);gap:6px;min-height:clamp(430px,63vh,640px)}
  .markings{position:absolute;inset:17px;border:1px solid #cbffe527;z-index:-1;background:linear-gradient(transparent calc(50% - .5px),#cbffe527 50%,transparent calc(50% + .5px))}
  .markings:before,.markings:after{content:"";position:absolute;left:28%;width:44%;height:16%;border:1px solid #cbffe527}
  .markings:before{top:-1px}.markings:after{bottom:-1px}
  .markings i{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:21%;aspect-ratio:1;border:1px solid #cbffe527;border-radius:50%}
  .line{justify-content:space-evenly;gap:3px}
  .player{width:23%;max-width:135px;min-width:0;display:grid;justify-items:center;gap:3px;transition:transform .18s}
  .player:hover{transform:translateY(-3px)}
  .shirt{position:relative;display:block;width:clamp(36px,5cqw,54px);filter:drop-shadow(0 4px 4px #06191840)}
  .shirt b{position:absolute;right:-8px;top:0;background:#ffdb82;color:#20231a;border-radius:50%;font-weight:800;font-size:10px;width:19px;line-height:19px}
  .shirt .vice{background:#cce3f9}.shirt .out{background:#a7a9ad;text-decoration:line-through}
  .tag{display:flex;align-items:center;max-width:100%;min-width:0;background:#0b1d25ed;padding-left:9px;gap:7px;border-radius:8px;overflow:hidden;font-size:13px}
  .tag strong,.bench strong,.player small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
  .tag b{background:#e2f5ed;color:#14292b;line-height:25px;min-width:26px;padding:0 4px}
  .tag .high{background:var(--green)}
  .player[aria-pressed=true] .tag{outline:2px solid var(--green)}
  .player small{color:#c2ded2;font-size:11px}
  .rail{min-width:0}
  .summary{background:var(--inset-bg);padding:16px 18px;border-radius:18px}
  h3{font-size:14px;font-weight:700}
  .summary p{font-size:13px;margin-top:10px;justify-content:space-between}
  .summary .note{color:var(--muted);font-size:11px;margin-top:3px}
  .summary .net{font-size:15px;font-weight:700}
  .bench{margin-top:21px}
  .bench h3{margin-bottom:8px}
  .bench h3 small,.bench button b{margin-left:auto;font-size:11px;white-space:nowrap}
  .bench h3 small{font-weight:500}
  .bench button{width:100%;text-align:left;padding:8px 4px;border-radius:10px;gap:9px}
  .bench button:hover,.bench button[aria-pressed=true]{background:var(--hairline-soft)}
  .bench .shirt{width:33px;flex:none}
  .bench span{min-width:0}
  .bench strong,.bench small{display:block}
  .bench small{font-size:11px}
  .detail{max-height:clamp(340px,60vh,650px);overflow:auto;padding:4px 9px 8px 2px;scrollbar-width:thin}
  .history{justify-content:space-between;flex-wrap:wrap;margin:22px 0 10px}
  .history b{margin-left:4px;color:var(--ink)}
  .waiting{justify-content:center;flex-direction:column;min-height:260px}
  .waiting button{color:var(--link)}
  @container(max-width:870px){
    .tag{font-size:11px;gap:4px;padding-left:5px}
    .tag b{min-width:20px;line-height:21px}
    .bench button{gap:6px}
  }
  @container(max-width:705px){
    .layout{grid-template-columns:minmax(0,1fr)}
    .identity{flex-wrap:wrap}.team{max-width:80%}
    .metrics{width:100%;justify-content:space-between}
    .metrics b{font-size:17px}
    .five .tag{flex-direction:column;padding:2px;gap:1px;width:100%}
    .five .tag b{width:100%;border-radius:5px;line-height:16px}
    .player small{font-size:10px}
    .field{min-height:395px}
    .detail{max-height:none}
  }
  @media(prefers-reduced-motion:reduce){.player:hover{transform:none}}
</style>
