<script>
  import Kickoff from '$lib/components/Kickoff.svelte'
  import {RotateCcw,Play} from 'lucide-svelte'
  const options=['Vristen','Rett i kamera','Skruballen']
  let choice=$state(1),run=$state(0),playing=$state(true)
  function play(n){choice=n;run++;playing=true}
</script>
<main>
  <header><h1>Atlantasy <span> / Oppstart</span></h1><small>2,3 sek</small></header>
  <section>
    {#key run}<Kickoff variant={choice} demo done={()=>playing=false}/>{/key}
  </section>
  <nav>
    {#each options as name,i}
      <button aria-pressed={choice===i+1} onclick={()=>play(i+1)}><span>0{i+1}</span>{name}</button>
    {/each}
    <button onclick={()=>play(choice)}>{#if playing}<RotateCcw size={17}/>{:else}<Play size={17}/>{/if}Spill igjen</button>
  </nav>
</main>
<style>
  main{margin:auto;width:min(980px,96vw);height:100dvh;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:20px 0}
  header,nav,button{display:flex;align-items:center;gap:10px}
  h1{font-weight:800;letter-spacing:-.6px;font-size:23px}
  span,small{font-weight:500;color:#aebdcd}
  small,button:last-child{margin-left:auto}
  section{height:min(68vh,570px);min-height:0;border-radius:28px;overflow:hidden;border:1px solid #263843}
  nav{flex-wrap:wrap}
  button{background:#192531;border-radius:14px;padding:13px 17px;color:#edf7fa;font-weight:650;font-size:14px}
  button:hover{background:#293947}
  button[aria-pressed=true]{background:#abf578;color:#12291c}
  button[aria-pressed=true] span{color:#376139}
  @media(max-width:700px){nav{display:grid;grid-template-columns:1fr 1fr}button{width:100%;padding:10px 8px;font-size:12px}}
</style>
