<script lang="ts" module>
  export type TrophyShape="cup"|"manager"|"room"
  // Hver pokal består av bolle, hanker og rand. Stett og sokkel er felles.
  const shapes={
    cup:{bowl:"M28 16C29 52 38 74 56 81H64C82 74 91 52 92 16Z",handles:"M31 23C8 15 6 52 39 61M89 23C112 15 114 52 81 61",rim:[60,16,32,5]},
    manager:{bowl:"M39 42C39 66 47 80 56 85H64C73 80 81 66 81 42Z",handles:"M41 49C22 44 25 71 47 72M79 49C98 44 95 71 73 72",rim:[60,42,21,3.6]},
    room:{bowl:"M21 31C23 62 40 79 56 84H64C80 79 97 62 99 31Z",handles:"M24 41C7 36 8 59 32 60M96 41C113 36 112 59 88 60",rim:[60,31,39,5.5]},
  } as const
  const metals=[
    ["#7d4d08","#dd9d2a","#fff3bf","#f3c04a","#a86a10","#f6cf6c","#744507"],
    ["#59646f","#a9b5c0","#eef3f7","#bcc7d1","#7c8894","#c6d0d9","#545e69"],
    ["#5d351c","#94592f","#b5774a","#a3653a","#7d4927","#96592f","#553019"],
  ]
</script>

<script lang="ts">
  let {shape,place,delay=0}:{shape:TrophyShape;place:1|2|3;delay?:number}=$props()
  const id=$props.id()
  let art=$derived(shapes[shape])
  let metal=$derived(metals[place-1])
</script>

<svg class="trophy place-{place}" viewBox="0 0 120 140" aria-hidden="true" style:--delay={delay+"s"}>
  <defs>
    <linearGradient id="{id}m">
      {#each metal as color,i}<stop offset={[0,.18,.32,.46,.68,.84,1][i]} stop-color={color}/>{/each}
    </linearGradient>
    <linearGradient id="{id}h" gradientUnits="userSpaceOnUse" x1="0" y1="18" x2="0" y2="72">
      <stop stop-color={metal[2]}/><stop offset=".45" stop-color={metal[1]}/><stop offset="1" stop-color={metal[0]}/>
    </linearGradient>
    <linearGradient id="{id}d" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a0d02" stop-opacity=".45"/></linearGradient>
    <linearGradient id="{id}b"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="{id}p"><stop stop-color="#10151b"/><stop offset=".3" stop-color="#3c4650"/><stop offset="1" stop-color="#0c1015"/></linearGradient>
    <clipPath id="{id}c">
      <path d={art.bowl}/><path d="M56 80H64C63 91 67 97 76 103L80 111H40L44 103C53 97 57 91 56 80Z"/>
      {#if shape==="manager"}<path d="M41 41C43 27 77 27 79 41Z"/>{/if}
    </clipPath>
  </defs>

  <path d={art.handles} fill="none" stroke={metal[0]} stroke-width="6.5" stroke-linecap="round"/>
  <path d={art.handles} fill="none" stroke="url(#{id}h)" stroke-width="4.5" stroke-linecap="round"/>

  <path d="M56 80H64C63 91 67 97 76 103H44C53 97 57 91 56 80Z" fill="url(#{id}m)"/>
  <ellipse cx="60" cy="89" rx="8" ry="3.6" fill="url(#{id}m)" stroke={metal[0]} stroke-width=".5"/>
  <path d="M44 103H76L80 111H40Z" fill="url(#{id}m)"/>

  {#if shape==="manager"}
    <path d="M41 41C43 27 77 27 79 41Z" fill="url(#{id}m)"/>
    <path d="M58 24H62V31H58Z" fill={metal[1]}/>
    <path d="M60 3L63.3 10.5 71.4 11.3 65.3 16.7 67.1 24.7 60 20.5 52.9 24.7 54.7 16.7 48.6 11.3 56.7 10.5Z" fill={metal[3]} stroke={metal[0]} stroke-width=".7"/>
    <path d="M60 3L63.3 10.5 71.4 11.3 60 14.5Z" fill={metal[2]}/>
  {/if}

  <path d={art.bowl} fill="url(#{id}m)"/>
  <path d={art.bowl} fill="url(#{id}d)"/>
  {#if shape!=="manager"}
    <ellipse cx={art.rim[0]} cy={art.rim[1]} rx={art.rim[2]} ry={art.rim[3]} fill={metal[0]}/>
    <ellipse cx={art.rim[0]} cy={art.rim[1]+1.2} rx={art.rim[2]-3} ry={art.rim[3]-1.8} fill="#1c0f04" opacity=".5"/>
  {/if}
  <ellipse cx={art.rim[0]} cy={art.rim[1]} rx={art.rim[2]} ry={art.rim[3]} fill="none" stroke={metal[2]} stroke-width="1.5"/>

  <!-- Gravyren: ball for cup, krone for manager, hus for rom -->
  <g fill="none" stroke={metal[0]} stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    {#if shape==="cup"}
      <circle cx="60" cy="43" r="12"/><path d="M60 37L65.7 41.1 63.5 47.9H56.5L54.3 41.1ZM60 37V31M65.7 41.1L71.4 39.3M63.5 47.9L67 52.7M56.5 47.9L53 52.7M54.3 41.1L48.6 39.3"/>
    {:else if shape==="manager"}
      <path d="M50 67L48 54 55 60 60 51 65 60 72 54 70 67Z" fill={metal[0]} fill-opacity=".35"/>
    {:else}
      <path d="M46 55L60 43 74 55M50 52.5V67H70V52.5M57 67V58H63V67"/>
    {/if}
  </g>

  {#if place<3}
    <g clip-path="url(#{id}c)"><rect class="shine" x="-46" y="-10" width={place===1?30:20} height="160" fill="url(#{id}b)"/></g>
  {/if}

  <path d="M38 111H82V117H38Z" fill="url(#{id}p)"/><path d="M33 117H87V139H33Z" fill="url(#{id}p)"/>
  <path d="M33 117.5H87M38 111.5H82" stroke="#ffffff2e"/>
  <rect x="47" y="121" width="26" height="14" rx="1.5" fill="url(#{id}m)"/>
  <text x="60" y="132">{place}</text>

  {#if place===1}
    {#each [[art.rim[0]-art.rim[2]+7,art.rim[1],7],[78,64,5],[46,104,4]] as [x,y,r],i}
      <path class="spark" style:--n={i} style:transform-origin="{x}px {y}px" d="M{x} {y-r}Q{x} {y} {x+r} {y}Q{x} {y} {x} {y+r}Q{x} {y} {x-r} {y}Q{x} {y} {x} {y-r}Z"/>
    {/each}
  {/if}
</svg>

<style>
  svg{display:block;width:100%;height:100%;overflow:visible}
  text{text-anchor:middle;font-size:12px;font-weight:800;fill:#1b1208}
  .place-3{filter:saturate(.9)}
  .shine{transform:translateX(0) skewX(-18deg);opacity:.85}
  .place-2 .shine{opacity:.4}
  .spark{fill:#fffbe6;opacity:0;transform:scale(0)}
  @media(prefers-reduced-motion:no-preference){
    .place-1 .shine{animation:sweep 4.5s ease-in-out var(--delay) infinite}
    .place-2 .shine{animation:sweep 10s ease-in-out var(--delay) infinite}
    .spark{animation:spark 4.5s ease-in-out calc(var(--delay) + .5s + var(--n)*.45s) infinite}
  }
  @media(prefers-reduced-motion:reduce){.spark:first-of-type{opacity:.9;transform:none}}
  @keyframes sweep{0%,12%{transform:translateX(0) skewX(-18deg)}42%,100%{transform:translateX(215px) skewX(-18deg)}}
  @keyframes spark{0%,24%,100%{opacity:0;transform:scale(0)}11%{opacity:1;transform:scale(1) rotate(25deg)}}
</style>
