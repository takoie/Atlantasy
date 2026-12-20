<script lang="ts">
  import Kickoff from './Kickoff.svelte'
  import {readTheme} from '$lib/palette'
  let {done}:{done:()=>void}=$props()
</script>

<div class="splash">
  <Kickoff variant={1} {done}/>
  <div role="status">Starter<span class:blue={readTheme()==="blue"} aria-hidden="true">.<i>.</i><i>.</i></span></div>
</div>

<style>
  .splash{position:relative;width:100%;height:100%;font-family:'Public Sans',sans-serif}
  [role=status]{position:absolute;top:72%;width:100%;text-align:center;font-size:14px;color:#c2d5d7;letter-spacing:.03em}
  span{position:absolute;color:#abf578;letter-spacing:2px;font-weight:800}
  .blue{color:#7dbdff}
  i{font-style:normal;animation:dots 1.05s steps(1,end) infinite}
  i+i{animation-name:last}
  @keyframes dots{0%{opacity:0}33.33%{opacity:1}}
  @keyframes last{0%{opacity:0}66.67%{opacity:1}}
  @media(prefers-reduced-motion:reduce){i{animation:none}}
</style>
