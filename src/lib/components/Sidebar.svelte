<script lang="ts">
  import SidebarTools from "$lib/components/SidebarTools.svelte";
  import type { Theme } from "$lib/palette";
  import {
    ChartNoAxesColumn, UserRound, CalendarDays,
    Sparkles, PanelLeftClose, PanelLeftOpen,
    Swords,
    DoorOpen,
    Shirt,
    UserSearch,
    Coins,
  } from "lucide-svelte";
  import Deadline from "./Deadline.svelte";
  import Logo from "./Logo.svelte";


  let {
    compact = $bindable(false),
    activeView = "leaderboard",
    currentGw = 1,
    currentUser = null,
    deadlineEpoch = null,
    deadlineLabel = "GW 1",
    cupBadge = null,
    roomBadge = null,
    isSyncing = false,
    onSync = () => {},
    onSelectView = (_view: string) => {},
    onOpenAdmin = () => {},
    onOpenClaimTeam = () => {},
    onCheckForUpdates = () => {},
    onThemeChange = () => {},
  }: {
    compact?: boolean;
    activeView?: string;
    currentGw?: number;
    currentUser?: any;
    deadlineEpoch?: number | null;
    deadlineLabel?: string;
    cupBadge?: string | null;
    roomBadge?: string | null;
    isSyncing?: boolean;
    onSync?: () => void;
    onSelectView?: (view: string) => void;
    onOpenAdmin?: () => void;
    onOpenClaimTeam?: () => void;
    onCheckForUpdates?: () => void;
    onThemeChange?: (theme: Theme) => void;
  } = $props();

  const menu=[
    ["leaderboard","Ligaoversikt",ChartNoAxesColumn],["cup","Cup",Swords],["profile","Spillerprofil",UserRound],["room","Romprofil",DoorOpen],
    ["fixtures","Fixtures",CalendarDays],["insights","Ligainnsikt",Sparkles],["players","Spilleranalyse",UserSearch],["prices","Priser",Coins]
  ] as const;
  const sectionStart=menu.findIndex(item=>item[0]==="fixtures");
  let step=$derived(menu.findIndex(item=>item[0]===activeView));
</script>
<aside class="side-menu" style:--step={step} style:--after-split={step>=sectionStart?1:0}>
  <div class="brand-lockup"><Logo/><b>Atlantasy</b></div>
  <nav aria-label="Hovedmeny" class="app-nav">
    {#each menu as [id,label,Icon],i}
      {#if i===sectionStart}<hr/>{/if}
      <button title={label} aria-label={label} aria-current={activeView===id?'page':undefined} class:active={activeView===id} onclick={()=>onSelectView(id)}>
        <Icon size={18}/><span>{label}</span>
        {#if id==='cup' && cupBadge}<span class="badge">{cupBadge}</span>{/if}
        {#if id==='room' && roomBadge}<span class="badge">{roomBadge}</span>{/if}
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
    <SidebarTools {onSync} {isSyncing} onAdmin={currentUser?.role==="admin"?onOpenAdmin:undefined} {onCheckForUpdates} theme={currentUser?.theme} {onThemeChange}/>
  </div>
</aside>
<style>
  /* Temafargen glir over navnet omtrent hvert åttende sekund. */
  .brand-lockup b{position:relative}
  .brand-lockup b::after{
    content:"Atlantasy";position:absolute;inset:0;color:transparent;text-shadow:none;pointer-events:none;
    background:linear-gradient(105deg,transparent 40%,var(--shine) 47% 53%,transparent 60%) 100% 0/300% 100% no-repeat;
    -webkit-background-clip:text;background-clip:text
  }
  @media(prefers-reduced-motion:no-preference){
    .brand-lockup b::after{animation:shine 8s ease-in-out 1.5s infinite}
  }
  @keyframes shine{0%{background-position:100% 0}24%,100%{background-position:0 0}}
  .badge{font-size:10px;overflow:hidden;text-overflow:ellipsis;margin-left:auto}
</style>
