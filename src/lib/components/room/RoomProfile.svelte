<script lang="ts">
  import {ArrowUpRight,BookOpen,Check,Copy,Download,Heart,History,Medal,Paintbrush,Swords,Trophy,Users} from "lucide-svelte"
  import {useMutation,useQuery} from "$lib/convex.svelte"
  import {api} from "../../../../convex/_generated/api"
  import type {Id} from "../../../../convex/_generated/dataModel"
  import {BADGE_KEYS,GREETINGS,STATS,type Greeting,type RoomDesign} from "../../../../convex/roomDesign"
  import {BADGES,scene} from "$lib/room/art"
  import {download,scenePng} from "$lib/room/image"
  import TrophyCabinet from "../TrophyCabinet.svelte"
  import RoomBadge from "./RoomBadge.svelte"
  import RoomEditor from "./RoomEditor.svelte"
  import RoomPicker from "./RoomPicker.svelte"

  type Room={_id:string;name:string;roomNumber:number;accentColor?:string}
  let {roomId,rooms,myRoomId,userId,canEdit,onRoom,openTeam}:{
    roomId:string
    rooms:Room[]
    /** Rommet der brukeren har lag, eller null. */
    myRoomId:string|null
    userId:string
    canEdit:boolean
    onRoom:(id:string)=>void
    openTeam:(entryId:number)=>void
  }=$props()

  const query=useQuery(api.roomProfile.getRoomProfile,()=>({roomId:roomId as Id<"rooms">,userId:userId as Id<"users">}))
  const saveDesign=useMutation(api.roomProfile.saveDesign)
  const greet=useMutation(api.roomProfile.greet)
  const vote=useMutation(api.roomProfile.vote)
  const challenge=useMutation(api.roomProfile.challenge)
  const answer=useMutation(api.roomProfile.answerChallenge)

  let data=$derived(query.data?.room._id===roomId?query.data:null)
  let mine=$derived(roomId===myRoomId)
  let current=$derived(rooms.find(r=>r._id===roomId))
  let asUser=$derived(userId as Id<"users">)
  let asRoom=$derived(roomId as Id<"rooms">)

  /* ---------- Innredning: et utkast som bare du ser, til det lagres ---------- */
  let draft=$state.raw<RoomDesign|null>(null)
  let changed=$state.raw<(keyof RoomDesign)[]>([])
  let editing=$state(false)
  let saveError=$state("")
  $effect(()=>{void roomId;stopEditing()})
  function stopEditing(){draft=null;changed=[];editing=false;saveError=""}
  let design=$derived(draft??data?.design)
  let dirty=$derived(!!draft && !!data && JSON.stringify(draft)!==JSON.stringify(data.design))
  function change<K extends keyof RoomDesign>(key:K,value:RoomDesign[K]){
    if(!design)return
    draft={...design,[key]:value}
    changed=[key]
    saveError=""
  }
  /** Convex pakker meldingen inn i «[CONVEX …] Uncaught Error: … at handler». */
  const reason=(e:unknown)=>(e instanceof Error && /Uncaught Error: (.+?)(?:\s+at |\n|$)/.exec(e.message)?.[1]) || "Det gikk ikke. Prøv igjen."
  async function save(){
    if(!draft)return
    try{
      await saveDesign.mutate({userId:asUser,roomId:asRoom,design:draft})
      stopEditing()
    }catch(e){saveError=reason(e)}
  }

  let svg=$derived(data && design ? scene({name:data.room.name,trophies:data.trophies,pennant:data.pennant},design,changed) : "")

  /* ---------- Handlinger ---------- */
  let notice=$state("")
  $effect(()=>{void roomId;notice=""})
  async function act(work:()=>Promise<unknown>,done:string){
    notice=""
    try{await work();notice=done}catch(e){notice=reason(e)}
  }
  const saveImage=()=>act(async()=>download(await scenePng(svg),`${data!.room.name.replace(/[\\/:*?"<>|]/g,"").trim()||"klubbrom"}.png`),"Bildet er lagret i nedlastingene dine.")
  const copyImage=()=>act(()=>navigator.clipboard.write([new ClipboardItem({"image/png":scenePng(svg)})]),"Bildet er kopiert. Lim det inn der du vil dele det.")

  /* ---------- Visning ---------- */
  const tabs=[["folk","Medlemmer og tall",Users],["merker","Merker",Medal],["pokaler","Pokaler",Trophy],["duell","Dueller",Swords],["gjester","Gjestebok",BookOpen],["historie","Historie",History]] as const
  type Stat=keyof typeof STATS
  const statKeys=Object.keys(STATS) as Stat[]
  let tab=$state<typeof tabs[number][0]>("folk")
  const fmt=(n:number)=>n.toLocaleString("nb-NO",{maximumFractionDigits:1})
  const day=(at:number)=>new Date(at).toLocaleDateString("nb-NO",{day:"numeric",month:"long"})
  const shortMonth=(name:string)=>name.split(" ")[0].toLowerCase()
  function monthTitle(key:string){
    const name=new Date(key+"-15").toLocaleDateString("nb-NO",{month:"long",year:"numeric"})
    return name[0].toUpperCase()+name.slice(1)
  }
  function stat(key:Stat){
    const n=data!.numbers
    switch(key){
      case "snitt":return n.snitt===null?"–":fmt(n.snitt)
      case "topp":return n.topp?`${fmt(n.topp.score)} p`:"–"
      case "plass":return n.plass?`${n.plass}. av ${n.rooms}`:"–"
      case "minus":return n.minus?`−${fmt(n.minus)}`:"0"
      default:return fmt(n[key])
    }
  }
  let earned=$derived(data?.badges.map(b=>b.key)??[])
  // Merkene man helst vil skjule, ser gjester bare hvis rommet selv har hengt dem opp.
  let badges=$derived(BADGE_KEYS.map(key=>({key,got:data?.badges.find(b=>b.key===key),...BADGES[key]}))
    .filter(b=>!b.shame || mine || data?.design.badges.includes(b.key)))
  let gotCount=$derived(badges.filter(b=>b.got).length)
  const missions={
    minus:["Ingen minuspoeng for bytter","minuspoeng så langt"],
    snitt:["Romsnitt på minst 60 poeng per runde","i snitt så langt"],
    kaptein:["Kapteiner med minst 7 poeng i snitt","i snitt så langt"],
    benk:["Høyst 8 poeng per lag igjen på benken i snitt","i snitt så langt"],
  } as const
  let progress=$derived.by(()=>{
    const m=data?.mission
    if(!m || !m.played)return "Ikke i gang"
    if(m.state==="glapp")return "Glapp denne måneden"
    return (m.key==="minus"||m.key==="benk"?m.value<=m.target:m.value>=m.target)?"På sporet":"Må opp noen hakk"
  })
  let waiting=$derived(data?.duels.filter(d=>d.status==="pending")??[])
  let next=$derived(data?.duels.find(d=>d.status==="accepted" && !d.result))
  let story=$derived.by(()=>{
    const groups=new Map<string,string[]>()
    for(const s of data?.story??[])groups.set(s.monthKey,[...(groups.get(s.monthKey)??[]),s.text])
    return [...groups]
  })
  const verdict={vant:"Vant",tapte:"Tapte",uavgjort:"Uavgjort"} as const
  let myGreeting=$derived(data?.greetings.find(g=>g.mine)?.kind)
  type Duel=NonNullable<typeof data>["duels"][number]
</script>

{#snippet pending(d:Duel)}
  <div class="pending">
    <span>{d.challenged?`Venter på svar fra ${d.opponentName}`:`${d.opponentName} har utfordret ${mine?"dere":"rommet"}`} (runde {d.gameweek})</span>
    {#if mine}
      {#if d.challenged}
        <button disabled={answer.isPending} onclick={()=>act(()=>answer.mutate({userId:asUser,duelId:d._id,answer:"withdraw"}),"Utfordringen er trukket.")}>Trekk</button>
      {:else}
        <button class="primary" disabled={answer.isPending} onclick={()=>act(()=>answer.mutate({userId:asUser,duelId:d._id,answer:"accept"}),`Duellen mot ${d.opponentName} er avtalt.`)}>Godta</button>
        <button disabled={answer.isPending} onclick={()=>act(()=>answer.mutate({userId:asUser,duelId:d._id,answer:"decline"}),"Dere takket nei.")}>Takk nei</button>
      {/if}
    {/if}
  </div>
{/snippet}

{#if !current}
  <p class="empty">Rommet finnes ikke lenger.</p>
{:else}
<div class="room">
  <div class="identity">
    <div class="who">
      <RoomPicker room={current} {rooms} mine={myRoomId} {onRoom}/>
      <p>A{current.roomNumber}{data?` · ${data.members.length} lag`:""}{data?.changed?.by?` · Innredet av ${data.changed.by} ${day(data.changed.at)}`:""}</p>
    </div>
    {#if data && design}
      <div class="metrics">
        {#each design.stats as key (key)}<span>{STATS[key]}<b>{stat(key)}</b></span>{/each}
      </div>
    {/if}
  </div>

  {#if query.error}
    <p class="empty" role="alert">Kunne ikke hente rommet.</p>
  {:else if !data || !design}
    <div class="stage waiting" role="status">Låser opp …</div>
  {:else}
    <div class="layout" class:editing>
      <div>
        <div class="stage">{@html svg}</div>
        <div class="actions">
          {#if canEdit && !editing}
            <button class="primary" onclick={()=>editing=true}><Paintbrush size={15}/>Innred rommet</button>
          {/if}
          {#if !mine && data.vote}
            {@const voted=data.vote.mine===roomId}
            <button class:primary={!voted} disabled={voted||vote.isPending} title="Én stemme per måned. Den kan flyttes til måneden er over."
              onclick={()=>act(()=>vote.mutate({userId:asUser,roomId:asRoom}),`Stemmen din ligger på ${current!.name}.`)}>
              {#if voted}<Check size={15}/>Du stemte på dette rommet{:else}<Heart size={15}/>{data.vote.mine?"Flytt stemmen hit":"Stem på rommet"}{/if}
            </button>
          {/if}
          {#if !mine && myRoomId && data.openGw}
            <button disabled={challenge.isPending} onclick={()=>act(()=>challenge.mutate({userId:asUser,opponentRoomId:asRoom}),"Utfordringen er sendt. De må svare før runden starter.")}><Swords size={15}/>Utfordre til runde {data.openGw}</button>
          {/if}
          <span class="spread"></span>
          <button onclick={saveImage}><Download size={15}/>Lagre bilde</button>
          <button onclick={copyImage}><Copy size={15}/>Kopier bilde</button>
        </div>
        <p class="notice" role="status">{notice}</p>
      </div>

      {#if editing}
        <RoomEditor {design} saved={data.design} {earned} {dirty} busy={saveDesign.isPending} error={saveError} onChange={change} onSave={save} onClose={stopEditing}/>
      {:else}
        <aside>
          {#if waiting.length || next}
            <section>
              <h3>Duell</h3>
              {#if next}<p class="lead">Runde {next.gameweek} mot {next.opponentName}</p><p>Det beste romsnittet vinner motstanderens vimpel.</p>{/if}
              {#each waiting as d (d._id)}{@render pending(d)}{/each}
            </section>
          {/if}
          {#if data.mission}
            {@const m=data.mission}
            <section>
              <h3>Oppdraget i {shortMonth(m.monthName)}</h3>
              <p class="lead">{missions[m.key][0]}</p>
              <div class="steps" role="img" aria-label={`${m.played} av ${m.rounds} runder spilt`}>
                {#each {length:m.rounds} as _,i}<i class:on={i<m.played} class:lost={m.state==="glapp"}></i>{/each}
              </div>
              <p><strong class:lost={m.state==="glapp"}>{progress}</strong>{m.played?`${fmt(m.value)} ${missions[m.key][1]}`:""}</p>
            </section>
          {/if}
          {#if data.rival}
            {@const r=data.rival}
            <section>
              <h3>Rivalen</h3>
              <button class="lead link" onclick={()=>onRoom(r.roomId)}>{r.name}<ArrowUpRight size={14}/></button>
              <p>Høyst tre poeng skilte rommene i {r.close} av {r.met} runder.
                {r.wins===r.losses?"Det står likt,":`${r.wins>r.losses?data.room.name:r.name} leder`} {Math.max(r.wins,r.losses)}–{Math.min(r.wins,r.losses)} i runder{r.draws?` (${r.draws} uavgjort)`:""}.</p>
            </section>
          {/if}
          {#if data.vote}
            <section>
              <h3>Ligaens fineste rom</h3>
              <p><strong>{data.vote.count===0?"Ingen stemmer":data.vote.count===1?"Én stemme":`${data.vote.count} stemmer`}</strong>i {shortMonth(data.vote.monthName)}. Rommet med flest får et eget merke når måneden er over.</p>
            </section>
          {/if}
        </aside>
      {/if}
    </div>

    <nav class="tabs" aria-label="Romprofil">
      {#each tabs as [key,label,Icon]}
        {@const count=key==="merker"?gotCount:key==="pokaler"?data.trophies.length:key==="gjester"?data.greetings.length:0}
        <button aria-pressed={tab===key} onclick={()=>tab=key}><Icon size={16}/>{label}{#if count}<small>{count}</small>{/if}</button>
      {/each}
    </nav>

    {#if tab==="folk"}
      <dl>{#each statKeys as key}<div><dt>{STATS[key]}</dt><dd>{stat(key)}</dd></div>{/each}</dl>
      <h3>Hvem bærer rommet?</h3>
      <p class="hint">Romsnittet er de to beste lagene i hver runde. Søylen viser hvor ofte hvert lag har vært ett av dem.</p>
      <ul class="members">
        {#each data.members as m (m.entryId)}
          <li><button onclick={()=>openTeam(m.entryId)}>
            {#if m.avatar}<img src={m.avatar} alt=""/>{:else}<span class="face">{m.managerName[0]}</span>{/if}
            <span class="name"><strong>{m.teamName}</strong><small>{m.managerName}</small></span>
            <span class="meter"><i style:width={(data.numbers.played?m.carried/data.numbers.played*100:0)+"%"}></i></span>
            <span class="share">{m.carried} av {data.numbers.played}</span>
            <span class="points">{m.totalPoints} p</span>
          </button></li>
        {:else}<li class="empty">Ingen lag i rommet ennå.</li>{/each}
      </ul>
    {:else if tab==="merker"}
      <ul class="badges">
        {#each badges as b (b.key)}
          <li class:missing={!b.got}>
            <div><RoomBadge badge={b.key}/></div>
            <strong>{b.name}</strong>
            <small>{b.how}</small>
            {#if b.got}<small class="when">{b.got.when}{b.got.count>1?` · ${b.got.count} ganger`:""}</small>{/if}
          </li>
        {/each}
      </ul>
      {#if mine && earned.some(k=>BADGES[k].shame)}<p class="hint">Gjester ser ikke Benkesliterne og Rød lykt før dere selv henger dem på veggen.</p>{/if}
    {:else if tab==="pokaler"}
      <TrophyCabinet trophies={data.trophies} empty="Topp 3 i cupen eller i en måned gir en pokal her."/>
    {:else if tab==="duell"}
      {#each data.duels as d (d._id)}
        <div class="duel">
          <span>Runde {d.gameweek}</span>
          <button class="link" onclick={()=>onRoom(d.opponentId)}>{d.opponentName}</button>
          {#if d.result && d.ours!==null && d.theirs!==null}
            <strong class={d.result}>{verdict[d.result]} {fmt(d.ours)}–{fmt(d.theirs)}</strong>
          {:else if d.status==="pending"}{@render pending(d)}
          {:else}<small>{d.status==="accepted"?"Avtalt":d.status==="declined"?(d.challenged?"De takket nei":"Takket nei"):"Ingen svarte i tide"}</small>{/if}
        </div>
      {:else}
        <p class="empty"><strong>Ingen dueller ennå</strong>{mine?"Besøk et annet rom og utfordre det. ":""}Vinneren av runden henger taperens vimpel på veggen til neste runde er ferdigspilt.</p>
      {/each}
    {:else if tab==="gjester"}
      {#if !mine}
        <div class="greet">
          {#each Object.entries(GREETINGS) as [key,text]}
            <button aria-pressed={myGreeting===key} disabled={greet.isPending} onclick={()=>act(()=>greet.mutate({userId:asUser,roomId:asRoom,kind:key as Greeting}),"Hilsenen står i gjesteboka.")}>{text}</button>
          {/each}
        </div>
      {/if}
      <ul class="guests">
        {#each data.greetings as g (g._id)}
          <li><strong>{GREETINGS[g.kind]}</strong><small>{g.from}{g.room?`, ${g.room}`:""} · {day(g.createdAt)}</small></li>
        {:else}<li class="empty"><strong>Gjesteboka er tom</strong>{mine?"Her står hilsenene fra dem som har vært innom.":"Bli den første som legger igjen en hilsen."}</li>{/each}
      </ul>
    {:else}
      <ol class="story">
        {#each story as [month,lines] (month)}
          <li><h3>{monthTitle(month)}</h3>{#each lines as line}<p>{line}</p>{/each}</li>
        {:else}<li class="empty">Historien begynner når den første runden er ferdigspilt.</li>{/each}
      </ol>
    {/if}
  {/if}
</div>
{/if}

<style>
  .room{font-size:14px}
  .identity,.metrics,.actions,.actions button,.tabs,.tabs button,.members button,.duel,.pending,.greet,.link{display:flex;align-items:center;gap:10px}
  .identity{margin-bottom:17px}
  .who{min-width:0}
  .who p,.metrics span,small,.hint{color:var(--muted);font-size:12px}
  .metrics{margin-left:auto;gap:clamp(14px,3vw,44px);white-space:nowrap}
  .metrics b{display:block;color:var(--ink);font-size:20px;line-height:1.3;font-variant-numeric:tabular-nums}
  .layout{display:grid;grid-template-columns:minmax(0,1fr) clamp(270px,30%,360px);gap:clamp(14px,2vw,28px);align-items:start;margin-bottom:14px}
  /* Hele rommet skal synes sammen med toppen av siden, også i lave vinduer. */
  .stage{border-radius:18px;overflow:hidden;background:#2a2440;aspect-ratio:1000/560;max-width:calc((100dvh - 250px)*1.786);min-width:min(100%,560px);margin-inline:auto}
  .stage :global(svg){display:block;width:100%;height:auto}
  .waiting{display:grid;place-content:center;color:#d9d4ee}
  .stage :global(.flip){transform-box:fill-box;transform-origin:50% 100%}
  @media(prefers-reduced-motion:no-preference){.stage :global(.flip){animation:paper-flip .42s ease-out}}
  @keyframes -global-paper-flip{0%{transform:scaleX(-1)}50%{transform:scaleX(.04) translateY(-14px)}80%{transform:scaleX(1.06)}100%{transform:none}}

  /* Under innredningen skal rommet alltid være synlig ved siden av valgene. */
  .editing>:first-child{position:sticky;top:0}
  .editing .stage{min-width:0}

  .actions{flex-wrap:wrap;gap:6px;margin-top:12px}
  .spread{flex:1}
  .actions button,.pending button,.greet button{font-size:13px;font-weight:650;gap:7px;padding:9px 13px;border-radius:11px;color:var(--muted);white-space:nowrap}
  .actions button:hover:not(:disabled),.pending button:hover,.greet button:hover{color:var(--ink);background:var(--hairline-soft)}
  .actions button.primary,.pending button.primary{background:var(--accent);color:#122821}
  .actions button:disabled{color:var(--link)}
  .notice{font-size:13px;margin-top:8px;color:var(--link);min-height:20px}

  aside{display:grid;gap:18px;background:var(--inset-bg);border-radius:18px;padding:16px 18px}
  h3{font-size:14px;font-weight:700;color:var(--ink)}
  aside h3{font-size:12px;font-weight:600;color:var(--muted);margin-bottom:3px}
  aside p{font-size:13px;line-height:1.5;color:var(--muted)}
  aside p strong{color:var(--link);margin-right:7px}
  aside .lead{font-size:15px;font-weight:700;color:var(--ink);line-height:1.35}
  .steps{display:flex;gap:4px;margin:9px 0 7px}
  .steps i{flex:1;height:7px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--field-edge)}
  .steps .on{background:var(--link);box-shadow:none}
  .steps .on.lost{background:var(--negative)}
  aside p strong.lost{color:var(--negative)}
  .link{gap:4px;text-align:left}
  .link:hover{color:var(--link)!important}
  .pending{flex-wrap:wrap;gap:4px;font-size:13px}
  .pending span{margin-right:6px}

  .tabs{flex-wrap:wrap;gap:4px;margin-bottom:18px}
  .tabs button{gap:8px;font-size:13px;font-weight:650;white-space:nowrap;padding:10px 14px;border-radius:20px;color:var(--muted);transition:background .15s,color .15s}
  .tabs button:hover{background:var(--hairline-soft);color:var(--ink)}
  .tabs button[aria-pressed=true]{background:var(--accent);color:#122821}
  .tabs small{color:inherit;opacity:.8}

  dl{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 20px;margin-bottom:28px}
  dt{font-size:12px;color:var(--muted)}
  dd{font-size:19px;font-weight:750;color:var(--ink);font-variant-numeric:tabular-nums}
  .hint{margin:2px 0 8px;max-width:65ch}
  .members button{width:100%;text-align:left;padding:9px 8px;border-radius:12px;gap:14px;font-variant-numeric:tabular-nums}
  .members button:hover{background:var(--hairline-soft)}
  .members li+li{border-top:1px solid var(--edge)}
  img,.face{width:36px;height:36px;border-radius:12px;object-fit:contain;flex:none}
  .face{display:grid;place-items:center;background:var(--wash);color:var(--link);font-weight:700}
  .name{flex:0 1 230px;min-width:0}
  .name :is(strong,small){display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .meter{flex:1;height:9px;border-radius:5px;background:var(--inset-bg);overflow:hidden}
  .meter i{display:block;height:100%;border-radius:5px;background:var(--link)}
  .share{color:var(--ink);font-weight:650;white-space:nowrap;min-width:64px}
  .points{color:var(--muted);white-space:nowrap;min-width:58px;text-align:right}

  .badges{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:24px 16px;margin-bottom:14px}
  .badges li{text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px}
  .badges div{width:84px;margin-bottom:6px;transition:transform .2s}
  .badges li:hover div{transform:rotate(-4deg) scale(1.06)}
  .badges strong{font-size:13px;color:var(--ink)}
  .badges .when{color:var(--link)}
  .missing div{filter:grayscale(1);opacity:.3}
  .badges .missing strong{color:var(--muted)}

  .duel{flex-wrap:wrap;gap:6px 18px;padding:12px 8px;border-bottom:1px solid var(--edge)}
  .duel>span{color:var(--muted);min-width:68px}
  .duel>.link{font-weight:700;color:var(--ink)}
  .duel>:is(strong,small,.pending){margin-left:auto}
  .vant{color:var(--positive)}.tapte{color:var(--negative)}
  .greet{flex-wrap:wrap;gap:6px;margin-bottom:14px}
  .greet button{background:var(--inset-bg);color:var(--ink)}
  .greet button[aria-pressed=true]{background:var(--wash);color:var(--link)}
  .guests li:not(.empty){display:flex;justify-content:space-between;gap:4px 16px;flex-wrap:wrap;align-items:baseline;padding:11px 8px;border-bottom:1px solid var(--edge)}
  .story{border-left:2px solid var(--edge);margin-left:6px;padding-left:20px}
  .story li{margin-bottom:18px;position:relative}
  .story li:not(.empty)::before{content:"";position:absolute;left:-26px;top:5px;width:10px;height:10px;border-radius:50%;background:var(--link)}
  .story p{color:var(--muted);line-height:1.7}
  .empty{text-align:center;color:var(--muted);padding:34px 16px;font-size:13px}
  .empty strong{display:block;font-size:15px;color:var(--ink);margin-bottom:3px}
  @container(max-width:880px){
    .layout{grid-template-columns:minmax(0,1fr)}
    .layout.editing{grid-template-columns:minmax(0,1fr) minmax(230px,42%)}
    aside{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
  }
  @container(max-width:620px){
    dl{grid-template-columns:repeat(2,1fr)}
    .identity{flex-wrap:wrap}
    .metrics{width:100%;margin:0;justify-content:space-between}
    .metrics b{font-size:17px}
    .tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin}
    .members .meter{display:none}
    .name{flex:1}
  }
  @media(prefers-reduced-motion:reduce){.badges div{transition:none}}
</style>
