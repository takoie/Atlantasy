<script lang="ts">
  import type {FunctionReturnType} from "convex/server"
  import type {api} from "../../../convex/_generated/api"
  import TrophyCup,{type TrophyShape} from "./TrophyCup.svelte"
  type Profile=NonNullable<FunctionReturnType<typeof api.rooms.getTeamProfile>>
  let {profile}:{profile:Profile}=$props()

  const number=new Intl.NumberFormat("nb-NO")
  // Gull øverst i skapet, deretter sølv og bronse. Nyeste først innenfor hver valør.
  let trophies=$derived([
    ...profile.cupTrophies.map(t=>({shape:"cup" as TrophyShape,place:t.place,date:t.date??0,title:"Cupen",line:(t.season?t.cupName.replace(t.season,""):t.cupName).trim(),detail:t.season??"",room:""})),
    ...profile.monthlyTrophies.map(t=>({
      shape:(t.category==="room"?"room":"manager") as TrophyShape,place:t.place,date:t.date,
      title:t.category==="room"?"Månedens rom":"Månedens manager",
      line:t.monthName,detail:number.format(t.score)+" p",room:t.roomName??"",
    })),
  ].sort((a,b)=>a.place-b.place||b.date-a.date))
  const ghosts=[["manager",2],["cup",1],["room",3]] as const
</script>

<section class="cabinet" aria-label="Troféskap">
  <header>
    {#each ["Gull","Sølv","Bronse"] as name,i}
      <span class="metal-{i+1}"><i></i>{name}<b>{trophies.filter(t=>t.place===i+1).length}</b></span>
    {/each}
  </header>
  {#if trophies.length}
    <ul>
      {#each trophies as t,i}
        <li class="metal-{t.place}">
          <div class="stand"><TrophyCup shape={t.shape} place={t.place} delay={i*.7%4}/></div>
          <strong>{t.title}</strong>
          <span title={t.line}>{t.line}</span>
          <small>{t.place}. plass{t.detail?" · "+t.detail:""}</small>
          {#if t.room}<small title={t.room}>{t.room}</small>{/if}
        </li>
      {/each}
    </ul>
  {:else}
    <ul class="empty">
      {#each ghosts as [shape,place]}<li><div class="stand"><TrophyCup {shape} {place}/></div></li>{/each}
    </ul>
    <p><strong>Skapet er tomt ennå</strong>Topp 3 i cupen eller i en måned gir en pokal her.</p>
  {/if}
</section>

<style>
  /* Skapet er mørkt i alle temaer (som banen i lagoppstillingen), så metallet får skinne. */
  .cabinet{
    --ink:#eef5fb;--muted:#a9bac8;--row:250px;--shelf:158px;--tone:color-mix(in srgb,var(--rail-glow) 70%,#0a131c);
    position:relative;overflow:hidden;isolation:isolate;border-radius:22px;padding:0 14px 8px;color:var(--ink);
    background:linear-gradient(90deg,#0007,transparent 7% 93%,#0007),linear-gradient(var(--tone),#0a131c);
    box-shadow:inset 0 0 0 1px #ffffff14,inset 0 0 0 7px #0d1822,inset 0 0 0 8px #ffffff12,inset 0 18px 34px #000a
  }
  :global([data-palette=light]) .cabinet{--tone:#1f4a41}
  /* Glasset i døren */
  .cabinet::after{content:"";position:absolute;inset:8px;border-radius:15px;pointer-events:none;background:linear-gradient(112deg,transparent 22%,#ffffff0b 22.2% 33%,transparent 33.2% 37%,#ffffff07 37.2% 41%,transparent 41.2%)}
  header{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 30px;padding:22px 10px 10px;font-size:12px;color:var(--muted)}
  header span{display:flex;align-items:center;gap:8px}
  header i{width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 28%,color-mix(in srgb,var(--metal) 35%,white),var(--metal) 55%,color-mix(in srgb,var(--metal) 60%,black))}
  header b{font-size:17px;color:var(--metal);font-variant-numeric:tabular-nums}
  .metal-1{--metal:#f6cb62;--light:26%}
  .metal-2{--metal:#c9d5e0;--light:13%}
  .metal-3{--metal:#cf9468;--light:7%}
  ul{
    display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));grid-auto-rows:var(--row);margin:0 -6px;padding:0;list-style:none;
    /* Én hylle per rad, i hele skapets bredde */
    background:linear-gradient(transparent var(--shelf),#d5f0ff66 var(--shelf) calc(var(--shelf) + 1.5px),#b9dcf026 calc(var(--shelf) + 1.5px) calc(var(--shelf) + 9px),#0009 calc(var(--shelf) + 9px),transparent calc(var(--shelf) + 24px)) 0 0/100% var(--row)
  }
  li{position:relative;min-width:0;text-align:center;padding:0 10px;display:flex;flex-direction:column;align-items:center}
  /* Spotlyset over hver pokal */
  li::before{content:"";position:absolute;z-index:-1;inset:0 0 auto;height:var(--shelf);background:
    radial-gradient(ellipse 46% 7% at 50% 99%,color-mix(in srgb,var(--metal,#9ab) 60%,transparent),transparent),
    radial-gradient(ellipse 50% 62% at 50% 58%,color-mix(in srgb,var(--metal,#9ab) var(--light,5%),transparent),transparent)}
  .stand{flex:none;width:118px;height:138px;margin-top:20.5px;transition:transform .25s ease;transform-origin:50% 100%}
  li:hover .stand{transform:scale(1.06)}
  li>*{max-width:100%}
  li>strong{margin-top:17px;font-size:13px;line-height:1.35;color:var(--metal)}
  li>span,li>small{font-size:12px;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  li>small{color:var(--muted);font-size:11.5px}
  .empty{grid-template-columns:repeat(3,1fr);--row:176px}
  .empty .stand{filter:brightness(0);opacity:.34}
  .empty li:hover .stand{transform:none}
  p{text-align:center;font-size:12px;color:var(--muted);padding:6px 10px 24px}
  p strong{display:block;font-size:15px;color:var(--ink);margin-bottom:3px}
  @media(prefers-reduced-motion:reduce){.stand{transition:none}}
</style>
