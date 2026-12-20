<script lang="ts">
  // Erstatter nettleserens standard hoverboks for alle elementer med `title`.
  // Teksten lånes fra attributtet mens boksen vises, og legges tilbake etterpå.
  import { onMount, tick } from "svelte";

  const DELAY = 380;
  const GAP = 9;
  const EDGE = 8;

  let box: HTMLDivElement;
  let text = $state("");
  let visible = $state(false);
  let left = $state(0);
  let top = $state(0);

  let target: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hiddenAt = 0;

  // Svelte kan oppdatere teksten mens boksen er åpen (f.eks. «Maksimer» → «Gjenopprett»).
  const changes = new MutationObserver(() => {
    const next = target?.getAttribute("title");
    if (!target || next == null) return;
    target.removeAttribute("title");
    text = next;
    if (visible) void place();
  });

  function release() {
    clearTimeout(timer);
    changes.disconnect();
    if (target && !target.hasAttribute("title")) target.setAttribute("title", text);
    if (visible) hiddenAt = performance.now();
    target = null;
    visible = false;
    if (box?.matches(":popover-open")) box.hidePopover();
  }

  /** Gjentar boksen bare en tekst som allerede kan leses i sin helhet? */
  function redundant(el: Element) {
    if ((el as HTMLElement).innerText?.trim() !== text.trim()) return false;
    return [el, ...el.querySelectorAll("*")].every(e => e.scrollWidth <= e.clientWidth + 1 || !e.clientWidth);
  }

  async function place() {
    await tick();
    if (!target) return;
    const at = target.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    if (target.closest(".side-menu nav")) {
      left = at.right + GAP;
      top = at.top + (at.height - h) / 2;
    } else {
      left = at.left + (at.width - w) / 2;
      top = at.bottom + GAP + h > innerHeight - EDGE ? at.top - h - GAP : at.bottom + GAP;
    }
    left = Math.min(Math.max(left, EDGE), innerWidth - w - EDGE);
    top = Math.min(Math.max(top, EDGE), innerHeight - h - EDGE);
  }

  async function open() {
    if (!target?.isConnected || redundant(target)) return;
    // Popover legger boksen over dialoger og menyer.
    box.showPopover();
    await place();
    visible = !!target;
  }

  function enter(from: EventTarget | null, now = false) {
    const next = from instanceof Element ? from.closest("[title]") : null;
    if (!next) {
      if (target && !(from instanceof Node && target.contains(from))) release();
      return;
    }
    release();
    const value = next.getAttribute("title") ?? "";
    if (!value.trim()) return;
    target = next;
    text = value;
    next.removeAttribute("title");
    changes.observe(next, { attributes: true, attributeFilter: ["title"] });
    timer = setTimeout(open, now || performance.now() - hiddenAt < 250 ? 0 : DELAY);
  }

  onMount(() => {
    const over = (e: PointerEvent) => { if (e.pointerType !== "touch") enter(e.target); };
    const focus = (e: FocusEvent) => {
      if (e.target instanceof Element && e.target.matches(":focus-visible")) enter(e.target, true);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") release(); };
    const on = { capture: true, passive: true };
    document.addEventListener("pointerover", over, on);
    document.documentElement.addEventListener("pointerleave", release);
    document.addEventListener("pointerdown", release, on);
    document.addEventListener("scroll", release, on);
    document.addEventListener("focusin", focus, on);
    document.addEventListener("focusout", release, on);
    document.addEventListener("keydown", key, on);
    window.addEventListener("blur", release);
    return () => {
      release();
      document.removeEventListener("pointerover", over, on);
      document.documentElement.removeEventListener("pointerleave", release);
      document.removeEventListener("pointerdown", release, on);
      document.removeEventListener("scroll", release, on);
      document.removeEventListener("focusin", focus, on);
      document.removeEventListener("focusout", release, on);
      document.removeEventListener("keydown", key, on);
      window.removeEventListener("blur", release);
    };
  });
</script>

<div bind:this={box} class="tooltip" class:visible popover="manual" role="tooltip" style:left={left + "px"} style:top={top + "px"}>{text}</div>

<style>
  .tooltip{
    position:fixed;inset:auto;margin:0;width:max-content;max-width:min(290px,calc(100vw - 16px));padding:7px 12px;
    pointer-events:none;white-space:pre-line;overflow-wrap:anywhere;overflow:visible;
    font-size:12px;font-weight:550;line-height:1.4;color:var(--ink);
    background:var(--surface-2);border:1px solid var(--edge);border-radius:12px;
    box-shadow:0 10px 28px #04091166;opacity:0
  }
  .visible{opacity:1;transition:opacity .13s}
</style>
