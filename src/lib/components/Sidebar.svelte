<script lang="ts">
  import SidebarTools from "$lib/components/SidebarTools.svelte";
  import {
    ChartNoAxesColumn, UserRound, CalendarDays,
    Sparkles, PanelLeftClose, PanelLeftOpen,
    Swords,
    Shirt,
    UserSearch,
    Coins,
  } from "lucide-svelte";
  import Deadline from "./Deadline.svelte";


  let {
    compact = $bindable(false),
    activeView = "leaderboard",
    currentGw = 1,
    currentUser = null,
    deadlineEpoch = null,
    deadlineLabel = "GW 1",
    cupBadge = null,
    isSyncing = false,
    onSync = () => {},
    onSelectView = (_view: string) => {},
    onOpenAdmin = () => {},
    onOpenClaimTeam = () => {},
    onCheckForUpdates = () => {},
  }: {
    compact?: boolean;
    activeView?: string;
    currentGw?: number;
    currentUser?: any;
    deadlineEpoch?: number | null;
    deadlineLabel?: string;
    cupBadge?: string | null;
    isSyncing?: boolean;
    onSync?: () => void;
    onSelectView?: (view: string) => void;
    onOpenAdmin?: () => void;
    onOpenClaimTeam?: () => void;
    onCheckForUpdates?: () => void;
  } = $props();

  const logo=new URL("../../../app-icon.svg",import.meta.url).href;
  const menu=[
    ["leaderboard","Ligaoversikt",ChartNoAxesColumn],["cup","Cup",Swords],["profile","Spillerprofil",UserRound],
    ["fixtures","Fixtures",CalendarDays],["insights","Ligainnsikt",Sparkles],["players","Spilleranalyse",UserSearch],["prices","Priser",Coins]
  ] as const;
  const sectionStart=menu.findIndex(item=>item[0]==="fixtures");
  let step=$derived(menu.findIndex(item=>item[0]===activeView));
</script>
<aside class="side-menu" style:--step={step} style:--after-split={step>=sectionStart?1:0}>
  <div class="brand-lockup"><img src={logo} alt="Atlantasy"/><b>Atlantasy</b></div>
  <nav aria-label="Hovedmeny" class="app-nav">
    {#each menu as [id,label,Icon],i}
      {#if i===sectionStart}<hr/>{/if}
      <button title={label} aria-label={label} aria-current={activeView===id?'page':undefined} class:active={activeView===id} onclick={()=>onSelectView(id)}>
        <Icon size={18}/><span>{label}</span>
        {#if id==='cup' && cupBadge}<span class="badge">{cupBadge}</span>{/if}
      </button>
    {/each}
    <button class="rail-toggle" aria-expanded={!compact} title={compact?"Utvid meny":"Trekk inn meny"} aria-label={compact?"Utvid meny":"Trekk inn meny"} onclick={()=>compact=!compact}>
      {#if compact}<PanelLeftOpen size={18}/>{:else}<PanelLeftClose size={18}/>{/if}
    </button>
  </nav>
  <div class="bottom">
    <Deadline epoch={deadlineEpoch} label={deadlineEpoch?deadlineLabel:"GW "+currentGw}/>
    {#if currentUser && !currentUser.fplEntryId}
      <button onclick={onOpenClaimTeam} title="Koble FPL-lag"><Shirt size={17}/><span>Koble FPL-lag</span></button>
    {/if}
    <SidebarTools {onSync} {isSyncing} onAdmin={currentUser?.role==="admin"?onOpenAdmin:undefined} {onCheckForUpdates}/>
  </div>
</aside>
<style>
  .badge{font-size:10px;overflow:hidden;text-overflow:ellipsis;margin-left:auto}
</style>
