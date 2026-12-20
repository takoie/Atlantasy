<script lang="ts">
  import TrophyCup from "./TrophyCup.svelte"
  import type {TrophyShape} from "$lib/room/art"
  type Trophy={shape:TrophyShape;place:1|2|3;date:number;title:string;line:string;detail:string;room?:string}
  let {trophies,empty}:{trophies:Trophy[];empty:string}=$props()

  // Gull øverst i skapet, deretter sølv og bronse. Nyeste først innenfor hver valør.
  let sorted=$derived([...trophies].sort((a,b)=>a.place-b.place||b.date-a.date))
  const ghosts=[["manager",2],["cup",1],["room",3]] as const
</script>

<section class="cabinet" aria-label="Troféskap">
  <header>
    {#each ["Gull","Sølv","Bronse"] as name,i}
      <span class="metal-{i+1}"><i></i>{name}<b>{trophies.filter(t=>t.place===i+1).length}</b></span>
    {/each}
  </header>
  {#if sorted.length}
    <ul>
      {#each sorted as t}
        <li class="metal-{t.place}">
          <div class="stand"><TrophyCup shape={t.shape} place={t.place}/></div>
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
    <p><strong>Skapet er tomt ennå</strong>{empty}</p>
  {/if}
</section>

<style>
  /* Papirskapet fra klubbrommet: treramme, lilla bakvegg og hyller. Likt i alle temaer. */
  .cabinet{
    --ink:#fffdf6;--muted:#c9c2e6;--row:254px;--shelf:160px;
    border-radius:20px;padding:0 14px 10px;color:var(--ink);overflow:hidden;
    border:9px solid #b5713b;outline:2px solid #2a2440;outline-offset:-2px;
    background:radial-gradient(ellipse at 50% 0,#ffe9b82e,transparent 70%),#3b3262;
    box-shadow:inset 0 0 0 3px #2a2440
  }
  header{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 30px;padding:18px 10px 8px;font-size:12px;color:var(--muted)}
  header span{display:flex;align-items:center;gap:8px}
  header i{width:14px;height:14px;border-radius:50%;background:linear-gradient(90deg,var(--metal) 50%,var(--dark) 50%);box-shadow:0 0 0 1.5px #2a2440,0 0 0 3.5px #fffdf6}
  header b{font-size:17px;color:var(--metal);font-variant-numeric:tabular-nums}
  .metal-1{--metal:#ffd95e;--dark:#e9a823}
  .metal-2{--metal:#eef3f7;--dark:#aebccb}
  .metal-3{--metal:#e8a877;--dark:#b8703f}
  ul{
    display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));grid-auto-rows:var(--row);margin:0 -14px;padding:0 8px;list-style:none;
    /* Én hylle per rad, i hele skapets bredde */
    background:linear-gradient(transparent var(--shelf),#2a2440 var(--shelf) calc(var(--shelf) + 2px),#e0a566 calc(var(--shelf) + 2px) calc(var(--shelf) + 11px),#2a2440 calc(var(--shelf) + 11px) calc(var(--shelf) + 13px),#0003 calc(var(--shelf) + 13px) calc(var(--shelf) + 18px),transparent calc(var(--shelf) + 18px)) 0 0/100% var(--row)
  }
  li{min-width:0;text-align:center;padding:0 10px;display:flex;flex-direction:column;align-items:center}
  .stand{flex:none;width:118px;height:136px;margin-top:27px;transition:transform .25s ease;transform-origin:50% 100%}
  li:hover .stand{transform:rotate(-3deg) scale(1.05)}
  li>*{max-width:100%}
  li>strong{margin-top:17px;font-size:13px;line-height:1.35;color:var(--metal)}
  li>span,li>small{font-size:12px;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  li>small{color:var(--muted);font-size:11.5px}
  .empty{grid-template-columns:repeat(3,1fr);--row:184px}
  .empty .stand{filter:brightness(0);opacity:.3}
  .empty li:hover .stand{transform:none}
  p{text-align:center;font-size:12px;color:var(--muted);padding:8px 10px 24px}
  p strong{display:block;font-size:15px;color:var(--ink);margin-bottom:3px}
  @media(prefers-reduced-motion:reduce){.stand{transition:none}}
</style>
