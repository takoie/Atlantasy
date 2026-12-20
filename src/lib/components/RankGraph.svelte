<script lang="ts">
  // Plassering per runde. Alle linjer er nedtonet; ditt eget lag og de du velger får farge.
  import { ArrowUpRight, Search, Shirt, Users, X } from "lucide-svelte";

  type Point = { gw: number; rank: number; cumNet: number };
  type Series = { entryId: number; managerName: string; teamName: string; roomName: string; points: Point[] };
  type Mode = "teams" | "rooms";
  type Line = { key: string; name: string; sub: string; entryId: number; points: Point[]; last: number; search: string };
  type Pin = { key: string; slot: number };

  let { teams = [], rooms = [], teamGws = [], roomGws = [], scope, myEntryId, onOpenProfile }: {
    teams?: Series[];
    rooms?: Series[];
    teamGws?: number[];
    roomGws?: number[];
    scope: string;
    myEntryId?: number | null;
    onOpenProfile: (entryId: number) => void;
  } = $props();

  const SLOTS = 4;
  const TOP = 30;
  const SIDE = 26;

  let mode = $state<Mode>("teams");
  let search = $state("");
  let width = $state(700);
  // undefined = standardvalget (topp tre) til brukeren selv endrer.
  let chosen = $state<Record<Mode, Pin[] | undefined>>({ teams: undefined, rooms: undefined });
  let hover = $state<{ key: string; gw: number } | null>(null);

  let lines = $derived<Line[]>((mode === "teams" ? teams : rooms).map(s => {
    const name = mode === "teams" ? s.teamName : s.managerName;
    const sub = mode === "teams" ? s.managerName : s.teamName;
    return { key: s.entryId ? String(s.entryId) : s.teamName, name, sub, entryId: s.entryId, points: s.points,
      last: s.points.at(-1)?.rank ?? 0, search: `${name} ${sub} ${s.roomName}`.toLowerCase() };
  }));
  let gws = $derived(mode === "teams" ? teamGws : roomGws);
  let myRoom = $derived(teams.find(t => t.entryId === myEntryId)?.roomName);
  let mine = $derived(mode === "teams" ? lines.find(l => l.entryId === myEntryId) : lines.find(l => l.name === myRoom));
  let pins = $derived<Pin[]>(chosen[mode]
    ?? lines.filter(l => l !== mine).slice(0, 3).map((l, slot) => ({ key: l.key, slot })));
  let byKey = $derived(new Map(lines.map(l => [l.key, l])));
  let query = $derived(search.trim().toLowerCase());
  let matches = $derived(query ? lines.filter(l => l.search.includes(query)) : []);

  // Høyden følger antall lag, så linjene aldri presses sammen.
  let size = $derived(Math.max(2, ...lines.flatMap(l => l.points.map(p => p.rank))));
  let row = $derived(Math.min(38, Math.max(25, 440 / size)));
  let height = $derived(TOP * 2 + size * row);
  let step = $derived(gws.length > 1 ? (width - SIDE * 2) / (gws.length - 1) : 0);
  let everyNth = $derived(step && step < 30 ? Math.ceil(30 / step) : 1);
  const x = (gw: number) => gws.length > 1 ? SIDE + gws.indexOf(gw) * step : width / 2;
  const y = (rank: number) => TOP + (rank - 0.5) * row;

  function path(points: Point[]) {
    return points.map((p, i) => {
      if (!i) return `M${x(p.gw)},${y(p.rank)}`;
      const from = points[i - 1], mid = (x(from.gw) + x(p.gw)) / 2;
      return `C${mid},${y(from.rank)} ${mid},${y(p.rank)} ${x(p.gw)},${y(p.rank)}`;
    }).join("");
  }
  function color(key: string) {
    if (key === mine?.key) return "var(--ink)";
    const pin = pins.find(p => p.key === key);
    if (pin) return `var(--slot-${pin.slot})`;
    return hover?.key === key || matches.some(m => m.key === key) ? "var(--link)" : null;
  }
  // Fremhevede linjer tegnes sist, så de ligger øverst.
  let ordered = $derived([...lines].sort((a, b) =>
    Number(!!color(a.key)) - Number(!!color(b.key)) || Number(a.key === hover?.key) - Number(b.key === hover?.key)));

  function toggle(key: string) {
    if (key === mine?.key) return;
    if (pins.some(p => p.key === key)) { chosen[mode] = pins.filter(p => p.key !== key); return; }
    const kept = pins.length < SLOTS ? pins : pins.slice(1);
    const slot = [0, 1, 2, 3].find(s => !kept.some(p => p.slot === s)) ?? 0;
    chosen[mode] = [...kept, { key, slot }];
  }
  function setMode(next: Mode) { mode = next; search = ""; hover = null; }
  function point(e: PointerEvent & { currentTarget: SVGSVGElement }) {
    const box = e.currentTarget.getBoundingClientRect();
    const index = step ? Math.round((e.clientX - box.left - SIDE) / step) : 0;
    const gw = gws[Math.min(gws.length - 1, Math.max(0, index))];
    const rank = (e.clientY - box.top - TOP) / row + 0.5;
    let best: Line | undefined, distance = Infinity;
    for (const line of lines) {
      const p = line.points.find(p => p.gw === gw);
      if (p && Math.abs(p.rank - rank) < distance) { best = line; distance = Math.abs(p.rank - rank); }
    }
    hover = best ? { key: best.key, gw } : null;
  }
  let tip = $derived.by(() => {
    const line = hover && byKey.get(hover.key);
    const i = line ? line.points.findIndex(p => p.gw === hover!.gw) : -1;
    if (!line || i < 0) return null;
    const p = line.points[i], before = line.points[i - 1];
    return { line, p, moved: before ? before.rank - p.rank : 0,
      left: Math.min(Math.max(x(p.gw), 105), Math.max(105, width - 105)), top: y(p.rank), below: y(p.rank) < 110 };
  });
  const fmt = (n: number) => n.toLocaleString("nb-NO", { maximumFractionDigits: 1 });
</script>

<div class="graph">
  <div class="controls">
    <div class="modes" role="group" aria-label="Vis plassering for">
      <button aria-pressed={mode === "teams"} onclick={() => setMode("teams")}><Shirt size={15}/>Lag</button>
      <button aria-pressed={mode === "rooms"} onclick={() => setMode("rooms")}><Users size={15}/>Rom</button>
    </div>
    <small>{scope}</small>
    <label><Search size={15}/><input type="search" bind:value={search} aria-label="Finn i grafen"
      placeholder={mode === "teams" ? "Finn lag eller manager" : "Finn rom"}
      onkeydown={e => {
        if (e.key === "Enter" && matches[0]) {
          if (!pins.some(p => p.key === matches[0].key)) toggle(matches[0].key);
          search = "";
        } else if (e.key === "Escape") search = "";
      }}/></label>
  </div>

  {#if !lines.length || !gws.length}
    <p class="empty">Grafen tegnes så snart den første runden har poeng.</p>
  {:else}
    <div class="chosen">
      {#if mine}<span class="chip"><i style:background="var(--ink)"></i><b>{mine.name}</b><small>{mode === "teams" ? "deg" : "ditt rom"}</small></span>{/if}
      {#each pins as pin (pin.key)}
        {@const line = byKey.get(pin.key)}
        {#if line}
          <span class="chip"><i style:background={`var(--slot-${pin.slot})`}></i><b>{line.name}</b>
            <button aria-label={`Fjern ${line.name}`} title="Fjern" onclick={() => toggle(pin.key)}><X size={13}/></button></span>
        {/if}
      {/each}
      <small>{query ? `${matches.length} treff · Enter fremhever det øverste` : `Trykk på ${mode === "teams" ? "et lag" : "et rom"} for å fremheve det`}</small>
    </div>

    <div class="plot">
      <div class="canvas" bind:clientWidth={width}>
        <!-- Listen ved siden av gir samme valg med tastatur. -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <svg {width} {height} role="img" aria-label="Plassering per runde. Nåværende plassering står i listen ved siden av."
          onpointermove={point} onpointerleave={() => hover = null} onclick={() => hover && toggle(hover.key)}>
          {#each gws as gw, i}
            <line class="grid" class:active={hover?.gw === gw} x1={x(gw)} x2={x(gw)} y1={TOP} y2={height - TOP}/>
            {#if (gws.length - 1 - i) % everyNth === 0}
              <text x={x(gw)} y={TOP - 12} class:active={hover?.gw === gw}>R{gw}</text>
              <text x={x(gw)} y={height - TOP + 20} class:active={hover?.gw === gw}>R{gw}</text>
            {/if}
          {/each}
          {#each ordered as line (line.key)}
            {@const tint = color(line.key)}
            <path d={path(line.points)} class:lit={!!tint} class:strong={line.key === hover?.key || line.key === mine?.key} style:stroke={tint}/>
            {#if tint || line.points.length === 1}
              {#each line.points as p}<circle cx={x(p.gw)} cy={y(p.rank)} r={hover?.key === line.key && hover.gw === p.gw ? 6 : 4} style:fill={tint ?? "var(--muted)"}/>{/each}
            {/if}
          {/each}
        </svg>
        {#if tip}
          <div class="tip" class:below={tip.below} style:left={tip.left + "px"} style:top={tip.top + "px"}>
            <strong>{tip.line.name}</strong><small>{tip.line.sub}</small>
            <p><b>{tip.p.rank}. plass</b> etter runde {tip.p.gw}</p>
            <small>{fmt(tip.p.cumNet)} p totalt{tip.moved ? ` · ${tip.moved > 0 ? "opp" : "ned"} ${Math.abs(tip.moved)}` : ""}</small>
          </div>
        {/if}
      </div>
      <ol style:height={height + "px"}>
        {#each lines as line (line.key)}
          {@const tint = color(line.key)}
          <li class:lit={!!tint} class:dim={query && !matches.includes(line)} class:hot={hover?.key === line.key}
            style:top={y(line.last) - row / 2 + "px"} style:height={row + "px"}
            onpointerenter={() => hover = { key: line.key, gw: gws[gws.length - 1] }} onpointerleave={() => hover = null}>
            <button class="pick" aria-pressed={line.key === mine?.key || pins.some(p => p.key === line.key)} title={line.name + " · " + line.sub} onclick={() => toggle(line.key)}>
              <span>{line.last}</span><i style:background={tint ?? "var(--line)"}></i><b>{line.name}</b>
            </button>
            {#if line.entryId}<button class="open" aria-label={`Gå til ${line.name}`} title="Gå til laget" onclick={() => onOpenProfile(line.entryId)}><ArrowUpRight size={14}/></button>{/if}
          </li>
        {/each}
      </ol>
    </div>
  {/if}
</div>

<style>
  .graph{
    --slot-0:#338ced;--slot-1:#e76624;--slot-2:#d28e05;--slot-3:#e24d8b;
    --line:color-mix(in srgb,var(--muted) 34%,transparent);
    border:1px solid var(--edge);border-radius:19px;background:var(--surface);padding:14px 16px;container-type:inline-size
  }
  :global([data-palette=light]) .graph{--slot-0:#257de0;--slot-1:#f47230;--slot-2:#f2a600;--slot-3:#ee7fac}
  .controls,.modes,.modes button,label,.chosen,.chip,li,.pick{display:flex;align-items:center}
  small{color:var(--muted);font-size:11px}
  .controls{gap:12px}
  .modes{gap:2px;padding:3px;border-radius:13px;background:var(--inset-bg)}
  .modes button{gap:7px;padding:7px 14px;border-radius:10px;font-weight:650;color:var(--muted)}
  .modes button[aria-pressed=true]{background:var(--raised);color:var(--ink)}
  label{margin-left:auto;gap:9px;padding:9px 14px;border-radius:20px;background:var(--inset-bg);color:var(--muted)}
  label:focus-within{box-shadow:0 0 0 1px var(--link)}
  input{width:190px;background:transparent;outline:none;color:var(--ink);font-size:12px}
  .chosen{flex-wrap:wrap;gap:7px;margin:12px 0 4px;min-height:28px}
  .chosen>small{margin-left:4px}
  .chip{gap:7px;padding:5px 10px;border-radius:16px;background:var(--inset-bg)}
  .chip b{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650}
  .chip button{color:var(--muted);padding:2px;margin-right:-4px}
  .chip button:hover{color:var(--ink)}
  i{width:9px;height:9px;border-radius:50%;flex:none}
  .plot{display:grid;grid-template-columns:minmax(0,1fr) 215px}
  .canvas{position:relative;min-width:0}
  svg{display:block;cursor:pointer}
  .grid{stroke:var(--hairline)}
  .grid.active{stroke:var(--muted)}
  text{fill:var(--muted);font-size:11px;text-anchor:middle}
  text.active{fill:var(--ink);font-weight:700}
  path{fill:none;stroke:var(--line);stroke-width:1.5;stroke-linecap:round}
  path.lit{stroke-width:2.5}
  path.strong{stroke-width:3.5}
  circle{stroke:var(--surface);stroke-width:2}
  .tip{position:absolute;z-index:3;width:210px;transform:translate(-50%,calc(-100% - 14px));pointer-events:none;padding:10px 13px;border-radius:13px;background:var(--surface-2);border:1px solid var(--edge);box-shadow:0 10px 28px #04091166}
  .tip.below{transform:translate(-50%,14px)}
  .tip strong,.tip small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tip p{margin:5px 0 1px}
  ol{position:relative}
  li{position:absolute;inset-inline:0;border-radius:8px;color:var(--muted)}
  li.lit{color:var(--ink)}
  li.hot{background:var(--wash);color:var(--ink)}
  li.dim{opacity:.35}
  .pick{flex:1;min-width:0;height:100%;gap:8px;padding:0 4px 0 2px;text-align:left}
  .pick span{width:20px;text-align:right;font-variant-numeric:tabular-nums}
  .pick b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
  .open{flex:none;padding:4px;opacity:0}
  li:hover .open,.open:focus-visible{opacity:1}
  .open:hover{color:var(--link)}
  .empty{padding:60px 20px;text-align:center;color:var(--muted)}
  @container(max-width:620px){
    .controls{flex-wrap:wrap}
    .plot{grid-template-columns:minmax(0,1fr) 130px}
  }
</style>
