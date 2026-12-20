<script lang="ts">
  import MiniMatch from "./MiniMatch.svelte";
  import {AlarmClock} from "lucide-svelte";
  import {onMount} from "svelte";

  let {epoch, label}: {epoch?: number|null; label:string} = $props();
  let now = $state(Date.now());
  onMount(() => {
    const timer = setInterval(() => now = Date.now(),1000);
    return () => clearInterval(timer);
  });
  const date = new Intl.DateTimeFormat("nb-NO",{weekday:"short", day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  let left = $derived(Math.max(0,Math.ceil(((epoch??now)-now)/1000)));
  let parts = $derived([Math.floor(left/86400), Math.floor(left/3600)%24, Math.floor(left/60)%60,left%60]);
</script>

<div class="clock">
  <MiniMatch/>
  <small><AlarmClock size={15}/> Neste frist {epoch ? '· '+label : ''}</small>
  {#if epoch}
    <strong role="timer">{left ? (parts[0]?parts[0]+'d ':'')+parts.slice(1).map(n=>String(n).padStart(2,'0')).join(':') : 'Fristen er passert'}</strong>
    <time>{date.format(epoch)}</time>
  {:else}<time>Ingen frist tilgjengelig</time>{/if}
</div>
