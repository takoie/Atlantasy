<script lang="ts">
  import {
    Minus,
    Square,
    Copy,
    X,
    ChevronDown, UserRound, Info,
    LogOut,
    LogIn,
  } from "lucide-svelte";
  import { onMount } from "svelte";
  import { getCurrentWindow } from "@tauri-apps/api/window";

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
  let isMaximized = $state(false);
  let appWindow: any = null;
  let headerElement: HTMLElement | null = $state(null);

  async function syncWindowState() {
    try {
      const win = await getWin();
      if (win) {
        isMaximized = await win.isMaximized();
      }
    } catch {}
  }

  onMount(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;
    try {
      appWindow = getCurrentWindow();
      void syncWindowState();
      appWindow.onResized(syncWindowState).then((stop: () => void) => {
        if (disposed) stop();
        else unlisten = stop;
      }).catch(console.warn);
    } catch {
      // Nettleseren har ingen Tauri-vindushåndtak.
    }

    const handleDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && !target.closest(".titlebar-no-drag")) {
        handleToggleMaximize();
      }
    };

    if (headerElement) {
      headerElement.addEventListener("dblclick", handleDblClick);
    }

    const handleKeyDown = async (e: KeyboardEvent) => {
      if (e.key === "F11") {
        e.preventDefault();
        try {
          const win = await getWin();
          if (win) {
            const isFs = await win.isFullscreen();
            await win.setFullscreen(!isFs);
            await syncWindowState();
          }
        } catch {}
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      disposed = true;
      unlisten?.();
      if (headerElement) {
        headerElement.removeEventListener("dblclick", handleDblClick);
      }
      window.removeEventListener("keydown", handleKeyDown);
    };
  });



  async function getWin() {
    if (appWindow) return appWindow;
    try {
      appWindow = getCurrentWindow();
      return appWindow;
    } catch {
      return null;
    }
  }

  async function handleMinimize() {
    try {
      const win = await getWin();
      if (win) {
        await win.minimize();
      }
    } catch (err) {
      console.error("Kunne ikke minimere vindu:", err);
    }
  }

  async function handleToggleMaximize() {
    try {
      const win = await getWin();
      if (win) {
        if (await win.isFullscreen()) {
          await win.setFullscreen(false);
        }
        await win.toggleMaximize();
        await syncWindowState();
      }
    } catch (err) {
      console.error("Kunne ikke toggle maksimering:", err);
    }
  }

  async function handleClose() {
    try {
      const win = await getWin();
      if (win) {
        await win.close();
      }
    } catch (err) {
      console.error("Kunne ikke lukke vindu:", err);
    }
  }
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
  <div class="window-buttons titlebar-no-drag">
    <!-- Windows Vinduskontroller (Minimer, Maksimer/Gjenopprett, Lukk) -->
      <button
        type="button"
        onclick={handleMinimize}
        class="hover:bg-white/[0.09] text-[#AEB9CC] hover:text-white transition-colors"
        title="Minimer"
      >
        <Minus class="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onclick={handleToggleMaximize}
        class="hover:bg-white/[0.09] text-[#AEB9CC] hover:text-white transition-colors"
        title={isMaximized ? "Gjenopprett" : "Maksimer"}
      >
        {#if isMaximized}
          <Copy class="w-3 h-3 rotate-180" />
        {:else}
          <Square class="w-3 h-3" />
        {/if}
      </button>
      <button
        type="button"
        onclick={handleClose}
        class="hover:bg-[#FB6F84] text-[#AEB9CC] hover:text-white transition-colors"
        title="Lukk"
      >
        <X class="w-4 h-4" />
      </button>
  </div>
</header>

<style>
  /* Helt oppe i hjørnet, som i andre Windows-programmer. */
  .window-buttons{position:absolute;top:0;right:0;display:flex}
  .window-buttons button{display:grid;place-items:center;width:46px;height:32px}
  .account-menu{position:fixed;inset:auto;margin:0;padding:6px;min-width:186px;max-width:280px;background:var(--surface-2);color:var(--ink);border:1px solid var(--edge);border-radius:16px;box-shadow:0 16px 44px #04091180}
  .account-menu p{font-size:12px;color:var(--muted);padding:8px 12px;overflow-wrap:anywhere}
  .account-menu button{display:flex;gap:9px;align-items:center;padding:10px 12px;border-radius:10px;width:100%;font-size:13px}
  .account-menu button:hover{background:var(--wash);color:var(--link)}
</style>
