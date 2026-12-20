<script lang="ts">
  import type {FunctionReturnType} from "convex/server"
  import type {api} from "../../../convex/_generated/api"
  import TrophyCabinet from "./TrophyCabinet.svelte"
  type Profile=NonNullable<FunctionReturnType<typeof api.rooms.getTeamProfile>>
  let {profile,stats}:{profile:Profile;stats:boolean}=$props()
  let ranks=$derived(profile.history.filter(h=>h.leagueRank!=null))
  let peak=$derived(Math.max(1,...profile.history.map(h=>h.points)))
  const number=new Intl.NumberFormat("nb-NO")
  let trophies=$derived([
    ...profile.cupTrophies.map(t=>({shape:"cup" as const,place:t.place,date:t.date??0,title:"Cupen",line:(t.season?t.cupName.replace(t.season,""):t.cupName).trim(),detail:t.season??""})),
    ...profile.monthlyTrophies.map(t=>({
      shape:t.category==="room"?"room" as const:"manager" as const,place:t.place,date:t.date,
      title:t.category==="room"?"Månedens rom":"Månedens manager",
      line:t.monthName,detail:number.format(t.score)+" p",room:t.roomName,
    })),
  ])
  let size=$derived(Math.max(1,profile.leagueSize-1))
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
  <TrophyCabinet {trophies} empty="Topp 3 i cupen eller i en måned gir en pokal her."/>
{/if}

<style>
  .numbers{display:flex;gap:12px 5%;flex-wrap:wrap;padding:12px 0 24px}
  span,p,.bars{color:var(--muted);font-size:12px}
  span b{display:block;color:var(--ink);font-size:18px}
  article{padding:17px 20px;border-radius:18px;background:var(--inset-bg);margin-bottom:14px;min-width:0}
  h3{font-size:15px;font-weight:700;color:var(--ink)}
  .bars,.chart{overflow:auto;scrollbar-width:thin;margin-top:16px}
  .bars{display:flex;gap:8px}
  .bars div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:30px;flex:1;gap:5px}
  i{background:linear-gradient(var(--link),#528d7e);width:80%;max-width:45px;border-radius:6px 6px 1px 1px}
  svg{height:160px;max-width:none;margin:auto}
  text{text-anchor:middle;fill:var(--ink);font-size:11px}
</style>
