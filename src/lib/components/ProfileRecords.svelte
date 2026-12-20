<script lang="ts">
  import type {FunctionReturnType} from "convex/server"
  import type {api} from "../../../convex/_generated/api"
  import {Medal,Trophy} from "lucide-svelte"
  type Profile=NonNullable<FunctionReturnType<typeof api.rooms.getTeamProfile>>
  let {profile,stats}:{profile:Profile;stats:boolean}=$props()
  let awards=$derived([...profile.cupTrophies,...profile.monthlyTrophies].sort((a,b)=>(b.date??0)-(a.date??0)))
  let ranks=$derived(profile.history.filter(h=>h.leagueRank!=null))
  let peak=$derived(Math.max(1,...profile.history.map(h=>h.points)))
  let size=$derived(Math.max(1,profile.leagueSize-1))
  const colors=["#f6cf88","#c3d2e6","#dfa47c"]
  const date=new Intl.DateTimeFormat("nb-NO",{day:"numeric",month:"short",year:"numeric"})
</script>

{#if stats}
  <div class="numbers">
    <span>Ligaplassering<b>{profile.leagueRank} av {profile.totalManagers}</b></span>
    <span>Sesong<b>{profile.totalPoints} p</b></span>
    <span>Byttekostnad i runden<b>{profile.currentGwTransfersCost} p</b></span>
    <span title="Standardverdi fra ligaen, ikke løpende markedsverdi">Lagverdi (standard)<b>{profile.teamValue}</b></span>
  </div>
  <article>
    <h3>Poeng per runde</h3>
    <div class="bars">
      {#each profile.history as h}
        <div title={'Runde '+h.gw+' · '+h.netPoints+' poeng etter bytter'}>
          <b>{h.points}</b><i style:height={Math.max(2,h.points/peak*112)+'px'}></i>R{h.gw}
        </div>
      {:else}<p>Ingen runder registrert ennå.</p>{/each}
    </div>
  </article>
  <article>
    <h3>Plassering i ligaen</h3>
    {#if ranks.length>1}
      <div class="chart">
        <svg viewBox={'0 0 '+ranks.length*44+' 152'} role="img" aria-label="Plassering per runde, med førsteplass øverst">
          <polyline points={ranks.map((h,i)=>[i*44+22,22+((h.leagueRank??1)-1)*100/size].join(',')).join(' ')}
            stroke="#efcc8b" fill="none" stroke-width="2"/>
          {#each ranks as h,i}
            {@const y=22+((h.leagueRank??1)-1)*100/size}
            <circle cx={i*44+22} cy={y} r="4" fill="#efcc8b"/>
            <text x={i*44+22} y={y-10}>#{h.leagueRank}</text>
            <text x={i*44+22} y={148}>R{h.gw}</text>
          {/each}
        </svg>
      </div>
    {:else}<p>Grafen vises etter to runder med plassering.</p>{/if}
  </article>
{:else}
  <div class="numbers medals">
    {#each ["Gull","Sølv","Bronse"] as name,i}
      <span style:color={colors[i]}><Medal size={20}/>{name}<b>{awards.filter(t=>t.place===i+1).length}</b></span>
    {/each}
  </div>
  {#if awards.length}
    <div class="awards">
      {#each awards as award}
        <article style:--metal={colors[award.place-1]}>
          <Trophy size={23}/>
          <div>
            <small>{'cupName' in award ? [award.cupName,award.season,award.format].filter(Boolean).join(' · ') : award.monthName+' · '+(award.category==="room"?"Romkrigen":"Alle mot alle")}</small>
            <h3>{award.title}</h3>
            <small>{award.place}. plass {'score' in award?' · '+award.score+' p':''} {award.date?' · '+date.format(award.date):''}</small>
          </div>
        </article>
      {/each}
    </div>
  {:else}
    <div class="empty"><Trophy size={30}/><h3>Ingen trofeer ennå</h3><p>Her vises pallplasser i cupen og månedskonkurransene.</p></div>
  {/if}
{/if}

<style>
  .numbers{display:flex;gap:12px 5%;flex-wrap:wrap;padding:12px 0 24px}
  span,small,p,.bars{color:var(--muted);font-size:12px}
  span b{display:block;color:var(--ink);font-size:18px}
  .medals span,.awards article,.empty{display:flex;gap:10px;align-items:center}
  article{padding:17px 20px;border-radius:18px;background:var(--inset-bg);margin-bottom:14px;min-width:0}
  h3{font-size:15px;font-weight:700;color:var(--ink)}
  .bars,.chart{overflow:auto;scrollbar-width:thin;margin-top:16px}
  .bars{display:flex;gap:8px}
  .bars div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:30px;flex:1;gap:5px}
  i{background:linear-gradient(var(--link),#528d7e);width:80%;max-width:45px;border-radius:6px 6px 1px 1px}
  svg{height:160px;max-width:none;margin:auto}
  text{text-anchor:middle;fill:var(--ink);font-size:11px}
  .awards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(295px,100%),1fr));column-gap:14px}
  .awards article{color:var(--metal);background:linear-gradient(110deg,color-mix(in srgb,var(--metal) 11%,var(--inset-bg)),var(--inset-bg));gap:16px}
  .awards article :global(svg){flex:none}
  .empty{flex-direction:column;text-align:center;color:var(--gold);padding:60px 10px}
</style>
