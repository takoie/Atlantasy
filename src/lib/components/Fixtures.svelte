<script lang="ts">
  import {untrack} from 'svelte'
  import {invoke} from '@tauri-apps/api/core'
  import {ChevronLeft, ChevronRight, CalendarDays, RefreshCw} from 'lucide-svelte'
  type Club={id:number;code:number;name:string}
  type Fixture={
    id:number;event:number|null;team_h:number;team_a:number;kickoff_time:string|null
    team_h_score:number|null;team_a_score:number|null;started:boolean|null
    finished:boolean;finished_provisional:boolean
  }
  type Schedule={
    updatedAt?:number
    teams:Club[]
    events:{id:number;is_current:boolean;is_next:boolean}[]
    fixtures:Fixture[]
  }
  let {snapshot,revision=0}:{snapshot?:Schedule;revision?:number}=$props()
  let data=$state.raw<Schedule>()
  let busy=$state(false), failed=$state(false), selected=$state<number>(), club=$state(0)
  const oslo={timeZone:'Europe/Oslo'}
  const date=new Intl.DateTimeFormat('nb-NO',{...oslo,weekday:'long',day:'numeric',month:'long',year:'numeric'})
  const clock=new Intl.DateTimeFormat('nb-NO',{...oslo,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  const stamp=new Intl.DateTimeFormat('nb-NO',{...oslo,day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})

  async function load(){
    if(busy)return
    busy=true
    failed=false
    try{
      const result=await invoke<Schedule>('get_fixtures')
      data={...result,updatedAt:Date.now()}
    }catch{failed=true}
    finally{busy=false}
  }
  $effect(()=>{
    void revision
    if(snapshot)data=snapshot
    else void untrack(load)
  })
  let current=$derived(data?.events.find(e=>e.is_current)?.id ?? data?.events.find(e=>e.is_next)?.id ?? data?.events.at(-1)?.id ?? 1)
  let rounds=$derived([...(data?.events.map(e=>e.id)??[]),...(data?.fixtures.some(f=>f.event===null)?[0]:[])])
  let week=$derived(selected!=null && rounds.includes(selected)?selected:current)
  let index=$derived(rounds.indexOf(week))
  let clubs=$derived(new Map(data?.teams.map(t=>[t.id,t])))
  let groups=$derived.by(()=>{
    const days=new Map<string,Fixture[]>()
    const matches=(data?.fixtures??[]).filter(f=>(f.event??0)===week && (!club || f.team_h===club || f.team_a===club))
      .sort((a,b)=>(a.kickoff_time??'z').localeCompare(b.kickoff_time??'z'))
    for(const game of matches){
      const day=game.kickoff_time?date.format(new Date(game.kickoff_time)):'Dato ikke fastsatt'
      if(!days.has(day))days.set(day,[])
      days.get(day)!.push(game)
    }
    return days
  })
</script>

{#snippet side(id:number,home:boolean)}
  {@const team=clubs.get(id)}
  <div class="side" class:home>
    <span>{team?.name??'Ukjent lag'}</span>
    {#if team}<img src={'https://resources.premierleague.com/premierleague/badges/70/t'+team.code+'.png'} alt="" width="26" height="26" onerror={e=>(e.currentTarget as HTMLImageElement).style.visibility='hidden'}/>{/if}
  </div>
{/snippet}

<div class="schedule">
  <div class="controls">
    <div class="pager">
      <button aria-label="Forrige runde" disabled={index<=0} onclick={()=>selected=rounds[index-1]}><ChevronLeft size={19}/></button>
      <select aria-label="Velg runde" value={week} onchange={e=>selected=Number(e.currentTarget.value)}>
        {#each rounds as n}<option value={n}>{n?'Runde '+n:'Uten runde'}</option>{/each}
      </select>
      <button aria-label="Neste runde" disabled={index<0||index===rounds.length-1} onclick={()=>selected=rounds[index+1]}><ChevronRight size={19}/></button>
    </div>
    {#if week!==current}<button class="back" onclick={()=>selected=undefined}>Til runde {current}</button>{/if}
    <select aria-label="Filtrer på klubb" bind:value={club}>
      <option value={0}>Alle klubber</option>
      {#each data?.teams??[] as t}<option value={t.id}>{t.name}</option>{/each}
    </select>
    {#if !snapshot}
      <button title="Oppdater kampene" aria-label="Oppdater kampene" disabled={busy} onclick={load}><RefreshCw size={16} class={busy?'animate-spin':''}/></button>
    {/if}
  </div>
  <div class="meta">Premier League · Norsk tid
    {#if data?.updatedAt}<span>{snapshot?'Uttrekk':'Oppdatert'} {stamp.format(data.updatedAt)}</span>{/if}
  </div>
  {#if failed}<p role="alert">Kunne ikke oppdatere kampene fra FPL. <button onclick={load}>Prøv igjen</button></p>{/if}
  {#if data}
    {#each [...groups] as [day,matches]}
      <section>
        <h2><CalendarDays size={16}/><span>{day}</span></h2>
        {#each matches as match (match.id)}
          {@const done=match.finished||match.finished_provisional}
          {@const live=match.started&&!done}
          {@const score=match.team_h_score!=null && match.team_a_score!=null}
          {@const time=match.kickoff_time?clock.format(new Date(match.kickoff_time)):'Ikke fastsatt'}
          <div class="game">
            {@render side(match.team_h,true)}
            <div class="score" class:live class:done>
              {#if score && (done||live)}
                <strong>{match.team_h_score} – {match.team_a_score}</strong>
                <small>{done?'Slutt':snapshot?'Pågikk':'Pågår'} · {time}</small>
              {:else}
                <strong>{time}</strong>
              {/if}
            </div>
            {@render side(match.team_a,false)}
          </div>
        {/each}
      </section>
    {:else}<p>Ingen kamper i denne runden for valgt filter.</p>{/each}
  {:else if busy}<p role="status">Henter kampoppsettet …</p>{/if}
</div>

<style>
  .schedule{width:100%;max-width:1080px;margin-inline:auto;font-variant-numeric:tabular-nums}
  .controls,.pager,button,.meta,.side,h2{display:flex;align-items:center;gap:12px}
  .controls{flex-wrap:wrap;gap:9px}
  button,select{padding:9px 12px;border-radius:13px;background:var(--hairline-soft);font-size:13px;font-weight:650;color:var(--ink)}
  button:hover:not(:disabled){background:var(--hairline)}
  .pager{gap:0;background:var(--inset-bg);border-radius:16px}
  .pager select,.pager button{background:none}
  .pager select{font-size:17px;color:var(--link);border:0}
  .controls>select{margin-left:auto}
  .meta{justify-content:space-between;font-size:12px;color:var(--muted);margin:14px 0 20px}
  section{margin-bottom:22px}
  h2{color:var(--muted);font-size:13px;font-weight:650;margin:10px 0;gap:8px}
  h2 span:first-letter{text-transform:uppercase}
  .game{display:grid;grid-template-columns:1fr 132px 1fr;align-items:center;min-height:60px;margin-bottom:3px;border-radius:13px;background:var(--hairline-soft)}
  .game:nth-child(even){background:var(--hairline-soft)}
  .side{font-size:15px;font-weight:650;flex-direction:row-reverse;justify-content:flex-end}
  .home{flex-direction:row;text-align:right}
  img{object-fit:contain;flex-shrink:0}
  .score{text-align:center;color:var(--muted)}
  .score strong{font-size:15px}
  .score small{display:block;font-size:10px;color:var(--muted)}
  .done strong{font-size:18px;color:var(--ink)}
  .live strong,.live small,.back{color:var(--link)}
  p{padding:20px;text-align:center;color:var(--muted)}
  @container(max-width:560px){
    .pager select{font-size:13px;padding-inline:5px}
    .controls>select{max-width:44%;padding:6px}
    .back{order:3}
    .side{font-size:12px;gap:5px}
    .game{grid-template-columns:1fr 78px 1fr;padding:0 4px}
    .meta{font-size:10px}
    img{width:18px}
  }
</style>
