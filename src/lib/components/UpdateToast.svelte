<script lang="ts">
  // Oppdateringer vises som et kort nederst til høyre, så appen kan brukes videre imens.
  import { ArrowDownToLine, Check, RefreshCw, Sparkles, TriangleAlert, X } from "lucide-svelte";
  import { onMount } from "svelte";
  import { fly } from "svelte/transition";
  import { prefersReducedMotion } from "svelte/motion";
  import { check, type Update } from "@tauri-apps/plugin-updater";
  import { relaunch } from "@tauri-apps/plugin-process";
  import { invoke, isTauri } from "@tauri-apps/api/core";
  import { listen } from "@tauri-apps/api/event";
  import { isNewerVersion, parseReleaseNotes, type NoteLine } from "$lib/utils/releaseNotes";
  import { version as currentVersion } from "../../../package.json";

  const REPO_API = "https://api.github.com/repos/takoie/Atlantasy/releases";
  const PREVIEW_LINES = 4;

  type Status = "hidden" | "checking" | "available" | "downloading" | "ready" | "current" | "error";
  type Release = { tag_name: string; body?: string; html_url: string; assets?: { name: string; browser_download_url: string }[] };

  let status = $state<Status>("hidden");
  let version = $state("");
  let notes = $state<NoteLine[]>([]);
  let showAll = $state(false);
  let errorMessage = $state("");
  let downloaded = $state(0);
  let total = $state(0);
  let retry = $state<() => void>(() => {});
  let update: Update | null = null;
  let downloadUrl = "";
  let busy = false;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  let percent = $derived(total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : null);
  let visibleNotes = $derived(showAll ? notes : notes.slice(0, PREVIEW_LINES));
  const mb = (bytes: number) => (bytes / 1048576).toLocaleString("nb-NO", { maximumFractionDigits: 1 });
  const tag = (v: string) => "v" + v.replace(/^v/i, "");

  function show(next: Status) {
    clearTimeout(hideTimer);
    status = next;
    if (next === "current") hideTimer = setTimeout(hide, 5000);
  }
  function hide() {
    clearTimeout(hideTimer);
    status = "hidden";
  }
  function fail(message: string, again: () => void) {
    errorMessage = message;
    retry = again;
    show("error");
  }

  async function fetchRelease(path: string): Promise<Release> {
    const res = await fetch(`${REPO_API}/${path}`, { headers: { Accept: "application/vnd.github.v3+json" } });
    if (!res.ok) throw new Error(`GitHub svarte med status ${res.status}`);
    return res.json();
  }

  function offer(next: string, body?: string) {
    version = tag(next);
    notes = parseReleaseNotes(body);
    showAll = false;
    show("available");
  }

  export async function checkForUpdates(manual = false) {
    if (busy || status === "downloading" || status === "ready") return;
    if (!isTauri()) {
      if (manual) fail("Oppdateringer er bare tilgjengelige i Windows-appen.", () => checkForUpdates(true));
      return;
    }
    busy = true;
    if (manual) show("checking");
    try {
      try {
        update = await check();
      } catch (err) {
        console.warn("Tauri-oppdateringen svarte ikke, prøver GitHub direkte:", err);
        update = null;
      }
      if (update) {
        // Manifestet har bare et versjonsnavn; endringsloggen ligger på GitHub-utgivelsen.
        const body = await fetchRelease(`tags/${tag(update.version)}`).then(r => r.body, () => update?.body);
        offer(update.version, body);
        return;
      }
      const release = await fetchRelease("latest");
      if (isNewerVersion(release.tag_name, currentVersion)) {
        downloadUrl = release.assets?.find(a => a.name.toLowerCase().endsWith(".exe"))?.browser_download_url ?? "";
        offer(release.tag_name, release.body);
      } else if (manual) show("current");
    } catch (err) {
      console.warn("Kunne ikke se etter oppdateringer:", err);
      if (manual) fail("Fikk ikke kontakt med GitHub. Sjekk nettforbindelsen og prøv igjen.", () => checkForUpdates(true));
    } finally {
      busy = false;
    }
  }

  async function install() {
    downloaded = total = 0;
    show("downloading");
    try {
      if (update) {
        await update.downloadAndInstall(event => {
          if (event.event === "Started") total = event.data.contentLength ?? 0;
          else if (event.event === "Progress") downloaded += event.data.chunkLength;
        });
        show("ready");
      } else if (downloadUrl) {
        // Rust laster ned, starter installasjonsprogrammet og lukker appen.
        await invoke("download_and_launch_installer", { url: downloadUrl });
      } else throw new Error("Fant ingen installasjonsfil i utgivelsen.");
    } catch (err: any) {
      console.error("Oppdateringen feilet:", err);
      fail(err?.message || String(err), install);
    }
  }

  async function restart() {
    try { await relaunch(); }
    catch (err) {
      console.error("Kunne ikke starte appen på nytt:", err);
      fail("Lukk og åpne Atlantasy selv for å ta i bruk den nye versjonen.", restart);
    }
  }

  onMount(() => {
    if (!isTauri()) return;
    const progress = listen<{ downloaded: number; total: number }>("update-progress", ({ payload }) => {
      downloaded = payload?.downloaded ?? 0;
      total = payload?.total ?? 0;
    });
    progress.catch(err => console.warn("Kunne ikke følge nedlastingen:", err));
    const first = setTimeout(() => checkForUpdates(), 4000);
    return () => {
      clearTimeout(first);
      clearTimeout(hideTimer);
      progress.then(stop => stop(), () => {});
    };
  });
</script>

{#if status !== "hidden"}
  <section class="toast" role="status" aria-label="Oppdatering" transition:fly={{ y: 24, duration: prefersReducedMotion.current ? 0 : 260 }}>
    <header>
      <i class:bad={status === "error"} class:spin={status === "checking"}>
        {#if status === "error"}<TriangleAlert size={19}/>
        {:else if status === "checking"}<RefreshCw size={19}/>
        {:else if status === "downloading"}<ArrowDownToLine size={19}/>
        {:else if status === "available"}<Sparkles size={19}/>
        {:else}<Check size={19}/>{/if}
      </i>
      <div>
        <strong>
          {#if status === "available"}Ny versjon er klar
          {:else if status === "checking"}Ser etter oppdateringer …
          {:else if status === "downloading"}Laster ned {version}
          {:else if status === "ready"}{version} er installert
          {:else if status === "current"}Du har nyeste versjon
          {:else}Noe gikk galt{/if}
        </strong>
        <small>
          {#if status === "available"}{tag(currentVersion)} → <b>{version}</b>
          {:else if status === "downloading"}Du kan bruke appen imens
          {:else if status === "ready"}Start på nytt for å ta den i bruk
          {:else if status === "error"}{errorMessage}
          {:else}Atlantasy {tag(currentVersion)}{/if}
        </small>
      </div>
      {#if status !== "downloading" && status !== "checking"}
        <button class="close" aria-label="Lukk" title="Lukk" onclick={hide}><X size={16}/></button>
      {/if}
    </header>

    {#if status === "available"}
      <div class="notes">
        <h3>Dette er nytt</h3>
        {#each visibleNotes as line}
          <p class:item={line.kind === "item"} class:title={line.kind === "heading"}>{line.text}</p>
        {:else}
          <p>Mindre forbedringer og feilrettinger.</p>
        {/each}
      </div>
      {#if notes.length > PREVIEW_LINES}
        <button class="more" aria-expanded={showAll} onclick={() => showAll = !showAll}>{showAll ? "Vis mindre" : `Vis alt (${notes.length - PREVIEW_LINES} til)`}</button>
      {/if}
      <footer>
        <button class="quiet" onclick={hide}>Senere</button>
        <button class="go" onclick={install}><ArrowDownToLine size={15}/>Oppdater nå</button>
      </footer>
    {:else if status === "downloading"}
      <div class="track" class:unknown={percent === null} role="progressbar" aria-label="Nedlasting" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent ?? undefined}>
        <div style:width={(percent ?? 35) + "%"}></div>
      </div>
      <p class="amount"><span>{percent === null ? "Starter …" : `${mb(downloaded)} av ${mb(total)} MB`}</span><b>{percent === null ? "" : percent + " %"}</b></p>
    {:else if status === "ready"}
      <footer><button class="quiet" onclick={hide}>Senere</button><button class="go" onclick={restart}><RefreshCw size={15}/>Start på nytt</button></footer>
    {:else if status === "error"}
      <footer><button class="go" onclick={retry}><RefreshCw size={15}/>Prøv igjen</button></footer>
    {/if}
  </section>
{/if}

<style>
  .toast{
    position:fixed;right:28px;bottom:28px;z-index:90;width:min(350px,calc(100vw - 32px));padding:16px;
    display:flex;flex-direction:column;gap:13px;max-height:min(560px,calc(100vh - 100px));
    color:var(--ink);font-size:13px;border:1px solid var(--edge);border-radius:20px;
    background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 9%,var(--surface-2)),var(--surface-2) 55%);
    box-shadow:0 18px 50px #04091180
  }
  header,footer,.go,.amount{display:flex;align-items:center}
  header{gap:12px}
  header div{flex:1;min-width:0}
  header strong{display:block;font-size:15px;letter-spacing:-.25px}
  small{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
  small b{color:var(--link)}
  i{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:14px;color:var(--link);background:var(--wash)}
  i.bad{color:var(--negative);background:color-mix(in srgb,var(--negative) 14%,transparent)}
  .close{align-self:flex-start;padding:5px;margin:-4px -4px 0 0;border-radius:9px;color:var(--muted)}
  .close:hover{color:var(--ink);background:var(--hairline)}
  .notes{min-height:0;overflow-y:auto;scrollbar-width:thin;padding:12px 14px;border-radius:14px;background:var(--inset-bg);line-height:1.45;user-select:text}
  h3{font-size:11px;font-weight:650;color:var(--muted);margin-bottom:6px}
  .notes p{margin-top:5px}
  .notes .title{font-weight:700;margin-top:9px}
  .notes .item{position:relative;padding-left:15px}
  .notes .item::before{content:"";position:absolute;left:2px;top:.55em;width:5px;height:5px;border-radius:50%;background:var(--link)}
  .more{align-self:flex-start;margin-top:-5px;font-size:12px;font-weight:600;color:var(--link)}
  .more:hover{text-decoration:underline}
  footer{justify-content:flex-end;gap:6px}
  footer button{padding:9px 15px;border-radius:20px;font-weight:650}
  .quiet{color:var(--muted)}
  .quiet:hover{color:var(--ink);background:var(--hairline)}
  .go{gap:8px;background:var(--accent);color:#102414}
  .go:hover{filter:brightness(1.07)}
  .track{height:7px;border-radius:7px;background:var(--inset-bg);overflow:hidden}
  .track div{height:100%;border-radius:inherit;background:var(--link);transition:width .2s}
  .amount{justify-content:space-between;margin-top:-5px;font-size:12px;color:var(--muted)}
  .amount b{color:var(--ink)}
  @media(prefers-reduced-motion:no-preference){
    .spin :global(svg){animation:spin 1s linear infinite}
    .unknown div{animation:slide 1.3s ease-in-out infinite alternate}
  }
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes slide{to{transform:translateX(186%)}}
</style>
