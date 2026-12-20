<script lang="ts">
  import {
    ChevronDown, UserRound, Info,
    LogOut,
    LogIn,
  } from "lucide-svelte";
  import { onMount } from "svelte";
  import WindowButtons from "./WindowButtons.svelte";

  let {
    heading, onOpenLicenses, onProfile,
    currentUser = null,
    onLogin = () => {},
    onLogout = () => {},
  }: {
    heading:string; onOpenLicenses:()=>void; onProfile:()=>void;
    currentUser?: any;
    onLogin?: () => void;
    onLogout?: () => void;
  } = $props();

  let accountMenu=$state<HTMLDivElement>();
  let headerElement = $state<HTMLElement>();
  let windowButtons = $state<WindowButtons>();

  onMount(() => {
    const header = headerElement;
    const handleDblClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".titlebar-no-drag")) void windowButtons?.toggleMaximize();
    };
    header?.addEventListener("dblclick", handleDblClick);
    return () => header?.removeEventListener("dblclick", handleDblClick);
  });
</script>

<header
  bind:this={headerElement}
  class="bar relative w-full bg-transparent items-center select-none shrink-0 z-40 titlebar-drag-region text-[#E2E8F0] font-sans px-3"
  data-tauri-drag-region
>
  <h1 class="pointer-events-none">{heading}</h1>

  <div class="bar-actions">
  {#if currentUser}
    <button class="account titlebar-no-drag" aria-label="Profil" popovertarget="account-menu"
      onclick={e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        if(accountMenu){
          accountMenu.style.top=rect.bottom+9+"px";
          accountMenu.style.right=innerWidth-rect.right+"px";
        }
      }}>
      <span class="avatar">
        {#if currentUser.avatar}<img src={currentUser.avatar} alt="" class="rounded-full size-full object-cover"/>
        {:else}{currentUser.username.slice(0,2).toUpperCase()}{/if}
      </span>
      <span>{currentUser.username}</span><ChevronDown size={14}/>
    </button>
    <div class="account-menu titlebar-no-drag" id="account-menu" popover="auto" bind:this={accountMenu}>
      <p>{currentUser.role==="admin"?"Administrator":currentUser.fplTeamName||"Spiller"}</p>
      <button onclick={()=>{accountMenu?.hidePopover();onProfile()}}><UserRound size={16}/>Min profil</button>
      <button onclick={()=>{accountMenu?.hidePopover();onOpenLicenses()}}><Info size={16}/>Lisenser</button>
      <button onclick={()=>{accountMenu?.hidePopover();onLogout()}}><LogOut size={16}/>Logg ut</button>
    </div>
  {:else}
    <button class="titlebar-no-drag sync" onclick={onLogin}><LogIn size={16}/>Logg inn</button>
  {/if}
  </div>
  <WindowButtons bind:this={windowButtons}/>
</header>

<style>
  .account-menu{position:fixed;inset:auto;margin:0;padding:6px;min-width:186px;max-width:280px;background:var(--surface-2);color:var(--ink);border:1px solid var(--edge);border-radius:16px;box-shadow:0 16px 44px #04091180}
  .account-menu p{font-size:12px;color:var(--muted);padding:8px 12px;overflow-wrap:anywhere}
  .account-menu button{display:flex;gap:9px;align-items:center;padding:10px 12px;border-radius:10px;width:100%;font-size:13px}
  .account-menu button:hover{background:var(--wash);color:var(--link)}
</style>
