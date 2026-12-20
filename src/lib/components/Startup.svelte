<script lang="ts">
  import type {Snippet} from 'svelte'
  import Splash from './Splash.svelte'
  let {children}:{children:Snippet}=$props()
  let starting=$state(true)
</script>
{#if starting}
  <div class="startup"><div class="popup"><Splash done={()=>starting=false}/></div></div>
{:else}
  {@render children()}
{/if}
<style>
  .startup{position:fixed;inset:0;display:grid;place-items:center;background:#0d151d}
  .popup{width:min(390px,94vw);aspect-ratio:3/2;overflow:hidden;box-shadow:0 18px 60px #0008;border-radius:16px}
</style>
