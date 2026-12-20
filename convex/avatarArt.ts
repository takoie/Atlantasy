/**
 * Atlantasys egne profilfigurer, tegnet som SVG. Alle bygges av de samme delene (kropp, hode,
 * øyne, munn, hår), så streken er lik. Rekkefølgen i `person` er lagene bakfra og frem.
 *
 * `id` står i adressen som lagres på brukeren, så en id må aldri fjernes eller få ny mening.
 */

const INK = "#16202b";
const LINE = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const THIN = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"`;

const shape = (d: string, fill: string, extra = "") => `<path d="${d}" fill="${fill}" ${LINE} ${extra}/>`;
const flat = (d: string, fill: string, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const stroke = (d: string, color = INK, width = 2.6, extra = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, fill: string, extra = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const ring = (x: number, y: number, r: number, fill: string) => dot(x, y, r, fill, LINE);
const at = (x: number, y: number, content: string, rotate = 0, scaleX = 1, scaleY = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scaleX} ${scaleY})">${content}</g>`;
/** Tegner en halvdel og speiler den om midten av figuren. */
const both = (content: string) => `${content}<g transform="matrix(-1 0 0 1 120 0)">${content}</g>`;
const letter = (x: number, y: number, size: number, text: string, rotate = 0) =>
  `<text transform="translate(${x} ${y}) rotate(${rotate})" text-anchor="middle" font-family="Arial" font-weight="900" font-size="${size}" fill="${INK}">${text}</text>`;

// ---------- Bakgrunner ----------

const rays = Array.from(
  { length: 12 },
  (_, i) => `<path d="M60 58L48 -60H72Z" transform="rotate(${i * 30} 60 58)" fill="#fff" opacity=".11"/>`
).join("");
const stripes = [0, 34, 68, 102].map((x) => flat(`M${x} 0H${x + 17}V120H${x}Z`, "#fff", 'opacity=".09"')).join("");
const pitch = `<g fill="none" stroke="#fff" stroke-width="2" opacity=".28"><path d="M0 60H120"/><circle cx="60" cy="60" r="46"/><path d="M-4 -4H14V16H-4M124 -4H106V16H124"/></g>`;
const dots = Array.from({ length: 36 }, (_, i) =>
  dot(8 + (i % 6) * 21, 8 + Math.floor(i / 6) * 21, 3, "#fff", 'opacity=".12"')
).join("");
const bolts = `<g fill="#fff" opacity=".16"><path d="M14 6L4 34H14L8 58L28 26H17L26 6Z"/><path d="M108 4L96 30H106L98 54L120 22H109L118 4Z"/></g>`;
const chalk = (content: string) =>
  `<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".6">${content}</g>`;

const HEAD = "M37 50C37 30 83 30 83 50V62C83 79 71 88 60 88C49 88 37 79 37 62Z";

function frame(from: string, to: string, motif: string, content: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs>` +
    `<radialGradient id="b" cx=".5" cy=".35" r=".8"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></radialGradient>` +
    `<clipPath id="r"><rect width="120" height="120" rx="27"/></clipPath><clipPath id="h"><path d="${HEAD}"/></clipPath></defs>` +
    `<g clip-path="url(#r)"><rect width="120" height="120" fill="url(#b)"/>${motif}${content}</g></svg>`
  );
}

// ---------- Kropp ----------

const TORSO = "M16 126C16 106 30 99 47 95Q60 104 73 95C90 99 104 106 104 126Z";
const kit = (color: string, trim: string, detail = "") =>
  shape(TORSO, color) + detail + stroke(TORSO) +
  stroke("M47 95Q60 108 73 95", INK, 7.5) + stroke("M47 95Q60 108 73 95", trim, 3.4) + stroke("M31 112V122M89 112V122", INK, 2);
const kitStripes = (color: string) => flat("M36 100L46 97V122H36ZM55 103H65V122H55ZM74 97L84 100V122H74Z", color);
const kitSash = (color: string) => flat("M30 101L41 97L84 122H62Z", color);
const suit = (color: string, tie: string, shirt = "#f7fafc") =>
  shape(TORSO, color) + shape("M47 95L60 120L73 95Q60 102 47 95Z", shirt) + shape("M56 101H64L62 106L66 122H54L58 106Z", tie) +
  both(shape("M47 95L38 102L46 107L42 111L58 126H60V120Z", color));

// ---------- Hode og ansikt ----------

const SKIN = {
  light: ["#f9cfa8", "#e3a379"],
  tan: ["#e6ab78", "#c48451"],
  brown: ["#b0713f", "#8d552b"],
  dark: ["#7d4c30", "#5f3620"],
  green: ["#8fb864", "#6a9343"],
} as const;
type Skin = keyof typeof SKIN;

const head = (skin: Skin) => {
  const [base, shade] = SKIN[skin];
  return (
    shape("M51 78H69V97Q60 105 51 97Z", shade) + both(ring(36.5, 61, 6, base)) + shape(HEAD, base) +
    `<g clip-path="url(#h)">${flat("M74 26C84 52 76 80 52 90H92V26Z", shade, 'opacity=".55"')}</g>` + stroke(HEAD)
  );
};
const nose = (skin: Skin) => stroke("M60 62Q64.5 67 59 68.5", SKIN[skin][1], 2.8);

const eye = (x: number, look = 0) =>
  `<ellipse cx="${x}" cy="59" rx="5.8" ry="6.8" fill="#fff" stroke="${INK}" stroke-width="2"/>` +
  dot(x + look, 59.5, 3.3, INK) + dot(x + look + 1.2, 58, 1.2, "#fff");
const eyes = {
  open: eye(49, 0.8) + eye(71, -0.8),
  side: eye(49, 2) + eye(71, 2),
  happy: stroke("M43 60Q49 52 55 60M65 60Q71 52 77 60", INK, 3.2),
  wink: eye(49, 0.8) + stroke("M65 60Q71 54 77 60", INK, 3.2),
  fierce: both(
    flat("M42 55L55 59.5Q54 66 48.5 65.5Q43 64 42 55Z", "#fff", `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`) +
      dot(50, 61.3, 2.7, INK)
  ),
};
const brows = {
  calm: (c: string) => stroke("M42.5 49.5Q48 46 54 49M66 49Q72 46 77.5 49.5", c, 3.6),
  angry: (c: string) => stroke("M41.5 48L55 53.5M78.5 48L65 53.5", c, 4.2),
  raised: (c: string) => stroke("M42.5 49.5Q48 47 54 50M65 46Q71 41.5 77.5 46", c, 3.6),
};
const mouth = {
  smile: stroke("M50 74Q60 82 70 74", INK, 3),
  smirk: stroke("M52 76Q63 79 70 71.5", INK, 3),
  firm: stroke("M52 76H68", INK, 3),
  grin: shape("M48 72H72Q70 84 60 84Q50 84 48 72Z", "#fff") + stroke("M49.5 77.5H70.5M55.5 73V82.5M60 73V83.5M64.5 73V82.5", INK, 1.3),
  shout:
    shape("M49 71Q60 68 71 71Q71 85 60 85Q49 85 49 71Z", "#7b1e2b") + flat("M51 72Q60 70 69 72L68.5 75H51.5Z", "#fff") +
    flat("M53 82Q60 76 67 82Q63 84 60 84Q56 84 53 82Z", "#f0707c"),
};

type Person = {
  skin: Skin;
  body: string;
  back?: string;
  beard?: string;
  eyes: string;
  brows?: string;
  mouth: string;
  hair?: string;
  front?: string;
};
const person = (p: Person) =>
  (p.back ?? "") + p.body + head(p.skin) + (p.beard ?? "") + nose(p.skin) + p.mouth + p.eyes + (p.brows ?? "") + (p.hair ?? "") + (p.front ?? "");

// ---------- Hår og tilbehør ----------

const gloss = (d: string) => stroke(d, "#fff", 2.4, 'opacity=".32"');
const hair = {
  short: (c: string) =>
    shape("M36 53C30 30 43 18 60 19C80 18 90 31 84 53C82 46 79 42 74 40C64 43 50 42 44 38C40 42 37 47 36 53Z", c) + gloss("M52 26Q60 23 69 26"),
  swept: (c: string) =>
    shape("M36 53C31 35 39 24 48 21C44 17 50 13 54 16C70 9 90 20 86 37C88 43 86 49 84 53C82 46 80 42 77 40C62 42 52 36 47 33C43 39 38 45 36 53Z", c) +
    gloss("M55 23Q66 19 76 26"),
  mohawk: (c: string) =>
    shape("M47 37C42 20 49 5 63 3C61 8 72 6 76 14C72 15 79 24 73 37Q60 31 47 37Z", c) + gloss("M57 12Q53 20 55 29M66 13Q63 21 64 29"),
  wild: (c: string) =>
    shape(
      "M38 56L22 60L30 49L14 44L29 38L18 25L35 29L34 12L48 23L60 8L70 22L86 11L85 29L102 25L91 38L106 44L90 49L98 60L82 56C83 46 80 41 74 39Q60 44 46 39C40 41 37 46 38 56Z",
      c
    ),
  fringe: (c: string) =>
    shape("M36 55C31 30 44 18 60 18C78 18 89 30 84 55C82 47 79 42 75 39C70 44 56 46 45 36C42 43 38 47 36 55Z", c) + gloss("M50 25Q60 21 71 26"),
};
const longBack = (c: string) => shape("M34 46C28 18 92 18 86 46C86 66 93 80 96 96Q84 104 74 96H46Q36 104 24 96C27 80 34 66 34 46Z", c);
const fullBeard = (c: string) =>
  shape("M36.5 66C37 86 45 99 60 100C75 99 83 86 83.5 66C80 73 75 73.5 69 71Q60 67 51 71C45 73.5 40 73 36.5 66Z", c);
const moustache = (c: string) => shape("M60 69C54 65 45 68 41 75C49 77 56 76 60 73C64 76 71 77 79 75C75 68 66 65 60 69Z", c);
const headband = (c: string) => shape("M37 47C45 40 75 40 83 47V39C75 32 45 32 37 39Z", c);
const glasses = (c: string) =>
  both(
    `<circle cx="48.5" cy="59" r="10" fill="#dff4ff" fill-opacity=".12" stroke="${c}" stroke-width="3.2"/>` + stroke("M38.5 57L34 55.5", c, 3)
  ) + stroke("M58 57.5Q60 55.5 62 57.5", c, 3);
const shades =
  shape("M38 52H82L80 60Q78 67 71 67Q64 67 61.5 58H58.5Q56 67 49 67Q42 67 40 60Z", "#1b2530") +
  stroke("M44 56L49 62M67 56L72 62", "#fff", 2.4, 'opacity=".55"');
const ball = (x: number, y: number, r: number) =>
  at(
    x, y,
    ring(0, 0, 13, "#fff") + flat("M0 -5.5L5.2 -1.7L3.2 4.4H-3.2L-5.2 -1.7Z", INK) +
      stroke("M0 -5.5V-12M5.2 -1.7L11.5 -4M3.2 4.4L7 10M-3.2 4.4L-7 10M-5.2 -1.7L-11.5 -4", INK, 1.8) +
      flat("M-4 -12.4L4 -12.4L0 -9.5ZM9 -8.5L12.5 -1L9.8 -3.5ZM-9 -8.5L-12.5 -1L-9.8 -3.5Z", INK),
    12, r / 13, r / 13
  );
const glove = (main: string, trim: string) =>
  shape(
    "M-11 15V-1C-11 -5 -5.5 -5 -5.5 -1V-9C-5.5 -13.5 0 -13.5 0 -9V-11C0 -15.5 5.5 -15.5 5.5 -11V-8C5.5 -12 11 -12 11 -8V4L13.5 1C16.5 -2.5 21 1 18.5 5L11 16V21H-11Z",
    main
  ) + stroke("M-5.5 -1V5M0 -9V4M5.5 -8V4", INK, 1.8) + shape("M-12.5 14H12.5V23H-12.5Z", trim) + flat("M-7 7H7V11H-7Z", "#fff", 'opacity=".5"');
const whistle = (x: number, y: number) =>
  at(x, y, shape("M-9 2A7.5 7.5 0 1 0 6 2L14 1V-6H-2A7.5 7.5 0 0 0 -9 2Z", "#f6c944") + dot(-1.5, 2.5, 2.6, INK));
const boxing =
  shape("M-14 12C-19 -2 -13 -15 1 -15C14 -15 18 -5 14 5L11 13V20H-11Z", "#e23b3f") + shape("M-11 4C-18 0 -18 -9 -10 -9C-5 -9 -3 -4 -5 2Z", "#e23b3f") +
  shape("M-12.5 13H12.5V22H-12.5Z", "#fff") + stroke("M0 -10Q8 -9 9 -2", "#fff", 2.6, 'opacity=".5"');

// ---------- Maskoter ----------

const beastEyes = (color: string, y = 0) =>
  at(
    0, y,
    both(
      flat("M41 50L56 56Q55 63 49 62Q42 60 41 50Z", color, `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"`) + dot(50.5, 57.6, 2.6, INK)
    )
  );
const fangs = both(flat("M50 78L52.5 85L55.5 78.5Z", "#fff", THIN));
const mane = (c: string) =>
  Array.from({ length: 13 }, (_, i) => {
    const a = (i / 13) * Math.PI * 2;
    return ring(Math.round(60 + Math.sin(a) * 32), Math.round(54 - Math.cos(a) * 32), 11.5, c);
  }).join("") + dot(60, 54, 34, c);

export type AvatarGroup = "Fotball" | "Skole" | "Rivalisering" | "Maskoter";
type Avatar = { id: string; name: string; group: AvatarGroup; svg: string };
const make = (group: AvatarGroup, id: string, name: string, svg: string): Avatar => ({ id, name, group, svg });

export const AVATARS: Avatar[] = [
  // ===== Fotball =====
  make("Fotball", "keeper", "Keeperen", frame("#59cf8c", "#137a53", pitch, person({
    skin: "light",
    body: kit("#ffb52e", INK, flat("M16 126C16 106 30 99 36 98V126ZM104 126C104 106 90 99 84 98V126Z", "#ef7f1a")),
    eyes: eyes.fierce, brows: brows.angry("#6a3b1d"), mouth: mouth.firm, hair: hair.short("#8a4f28"),
    front: at(19, 85, glove("#f4f8fb", "#e5484d"), -14, 1.05, 1.05) + at(101, 85, glove("#f4f8fb", "#e5484d"), 14, -1.05, 1.05),
  }))),
  make("Fotball", "kaptein", "Kapteinen", frame("#5fb4ff", "#1c4fae", rays, person({
    skin: "brown",
    back: ring(34, 40, 11, "#2b1d18") + ring(41, 25, 12, "#2b1d18") + ring(55, 17, 12, "#2b1d18") + ring(70, 18, 12, "#2b1d18") + ring(82, 28, 12, "#2b1d18") + ring(87, 42, 10, "#2b1d18"),
    body: kit("#e5343d", "#fff", kitSash("#fff")) + shape("M18 112L34 104L38 113L21 121Z", "#ffd84d") + letter(29, 115.5, 9, "C", -26),
    eyes: eyes.open, brows: brows.calm("#2b1d18"), mouth: mouth.smile,
    hair: flat("M39 45C42 24 78 24 81 45Q60 33 39 45Z", "#2b1d18") + headband("#ffd84d"),
  }))),
  make("Fotball", "toppscorer", "Toppscoreren", frame("#ffcf5c", "#e8651e", rays, person({
    skin: "tan", body: kit("#2451c7", "#ffd84d", kitStripes("#8fc2ff")),
    eyes: eyes.happy, brows: brows.calm("#3a2418"), mouth: mouth.shout, hair: hair.mohawk("#ff4f7b"), front: ball(98, 98, 17),
  }))),
  make("Fotball", "dommer", "Dommeren", frame("#c7f06a", "#4d9a2c", pitch, person({
    skin: "light", body: kit("#232d39", "#fff") + stroke("M60 108V122", "#fff", 2),
    beard: flat("M39 66C41 84 50 87 60 87C70 87 79 84 81 66C78 74 72 76 60 76C48 76 42 74 39 66Z", "#b88a6a", 'opacity=".55"'),
    eyes: eyes.fierce, brows: brows.angry("#4a3a30"), mouth: "",
    hair: flat("M39 46C42 34 78 34 81 46Q60 39 39 46Z", "#8a6f5d", 'opacity=".5"') + stroke("M50 36Q58 32 66 34", "#fff", 3, 'opacity=".6"'),
    front: whistle(56, 78) + at(100, 56, shape("M-10 -17H10V17H-10Z", "#ef2f3c") + flat("M-7 -14H-3V12H-7Z", "#fff", 'opacity=".3"'), 10) +
      shape("M91 88H108L112 126H88Z", "#232d39") + shape("M91 74C90 68 97 65 101 69L109 71C113 77 112 86 107 89H95C90 86 89 80 91 74Z", "#f9cfa8") + stroke("M99 76H110M99 82H109", INK, 1.7),
  }))),
  make("Fotball", "trener", "Treneren", frame("#7c93b8", "#27364f", chalk('<circle cx="15" cy="24" r="6"/><path d="M100 14l10 10m0-10l-10 10M24 30Q34 44 18 58M14 52l4 7 7-4M98 46l9 9m0-9l-9 9"/>'), person({
    skin: "light",
    body: shape(TORSO, "#1d2b3d") + shape("M45 94L50 84Q60 92 70 84L75 94L68 106H52Z", "#31445c") + stroke("M60 106V122", "#b9c8da", 2.4),
    beard: fullBeard("#b9c0c6"), eyes: eyes.side, brows: brows.raised("#8d959c"), mouth: stroke("M53 80Q62 83 68 78", INK, 3),
    hair: shape("M35 49C31 20 89 20 85 49Q60 40 35 49Z", "#d23b41") + shape("M34 51Q60 40 86 51V42Q60 31 34 42Z", "#a92a31") + ring(60, 20, 7, "#f5f7f9"),
  }))),
  make("Fotball", "superfan", "Superfansen", frame("#ff7f87", "#a5172f", stripes, person({
    skin: "light", back: both(shape("M42 34C28 36 18 26 20 10C28 12 32 20 48 22Z", "#fff6df")), body: shape(TORSO, "#f4f6f8"),
    beard: `<g clip-path="url(#h)">${flat("M37 64H55V90H37Z", "#e5343d", 'opacity=".85"')}${flat("M65 64H83V90H65Z", "#fff", 'opacity=".85"')}</g>` + stroke(HEAD),
    eyes: eyes.happy, mouth: mouth.shout,
    hair: shape("M34 48C32 18 88 18 86 48Q60 36 34 48Z", "#e5343d") + flat("M53 25.5H67V40.5Q60 39.5 53 40.5Z", "#fff") + stroke("M34 48C32 18 88 18 86 48Q60 36 34 48Z"),
    front: shape("M32 93Q60 110 88 93L92 103Q60 121 28 103Z", "#e5343d") + flat("M45 100.5L55 103V112L43 109ZM65 103L75 100.5L77 109L65 112Z", "#fff") +
      shape("M70 106L86 103L90 126H73Z", "#e5343d") + flat("M72.5 112L86.5 110L87.5 117L73.5 119Z", "#fff"),
  }))),
  make("Fotball", "veteran", "Veteranen", frame("#d9c3f2", "#5d3b92", stripes, person({
    skin: "tan", body: kit("#fff", "#5d3b92", kitStripes("#5d3b92")), beard: fullBeard("#eceff2"),
    eyes: eyes.wink, brows: brows.calm("#d5dade"), mouth: shape("M52 76Q60 73 68 76Q66 83 60 83Q54 83 52 76Z", "#7b1e2b"),
    hair: shape("M36 54C29 34 42 22 60 22C78 22 91 34 84 54C84 44 78 38 72 37H48C42 38 36 44 36 54Z", "#eceff2") + headband("#e5343d"),
  }))),
  make("Fotball", "talent", "Stortalentet", frame("#7fe7dd", "#127a86", dots, person({
    skin: "dark", back: both(ring(35, 25, 13, "#1d1513")), body: kit("#ffd23f", "#19806b"),
    eyes: eyes.open, brows: brows.calm("#1d1513"), mouth: mouth.grin,
    hair: shape("M36 53C32 32 44 24 60 24C76 24 88 32 84 53C80 43 70 38 60 38C50 38 40 43 36 53Z", "#1d1513") + stroke("M60 26V36", "#5b443d", 2) + both(stroke("M40 34L45 30", "#ff6b9a", 5)),
    front: stroke("M47 98L60 110L73 98", "#e5343d", 4) + ring(60, 113, 8.5, "#ffc933") + letter(60, 117, 11, "1"),
  }))),

  // ===== Skole =====
  make("Skole", "rektor", "Rektor", frame("#d8b98a", "#7a4a22", stripes, person({
    skin: "light", body: suit("#33415c", "#b3263a"), eyes: eyes.open, brows: brows.angry("#8d959c"),
    mouth: stroke("M55 80H65", INK, 2.6) + moustache("#9aa2a9"),
    hair: both(shape("M37 60C30 54 31 42 39 38C42 44 40 52 37 60Z", "#9aa2a9")) + stroke("M48 37Q58 33 68 36", "#fff", 3, 'opacity=".65"'),
    front: glasses("#c8952b"),
  }))),
  make("Skole", "mattelaerer", "Mattelæreren", frame("#3f8f6d", "#164c3a", chalk('<path d="M6 20H26M11 20V36M20 20Q19 36 25 35M92 16l7 20 6-28h11M6 66h14M13 59v14M100 62h14M100 69h14"/>'), person({
    skin: "brown", body: shape(TORSO, "#8d5bd6") + shape("M47 95L52 110L60 102L68 110L73 95Q60 102 47 95Z", "#fff"),
    eyes: eyes.open, brows: brows.raised("#20150f"), mouth: mouth.smile, hair: hair.swept("#2a1b14"), front: glasses(INK),
  }))),
  make("Skole", "kjemilaerer", "Kjemilæreren", frame("#b8f25e", "#3f8d1f", dots, person({
    skin: "light", body: shape(TORSO, "#f7fafc") + shape("M49 96L60 114L71 96Q60 103 49 96Z", "#3aa0d8") + both(shape("M47 95L40 99L46 112L60 124Z", "#e3eaf0")),
    eyes: "", mouth: mouth.grin, hair: hair.wild("#f2f5f7"),
    front: shape("M35 50H85V66Q85 70 80 70H68L60 64L52 70H40Q35 70 35 66Z", "#ff8f1f") +
      both(ring(48.5, 59.5, 8, "#c9f4ff") + dot(49.5, 60, 3, INK) + stroke("M44.5 56.5L47 54.5", "#fff", 2)) +
      at(99, 98, shape("M-5 -20H5V-8L15 12Q16 18 10 18H-10Q-16 18 -15 12L-5 -8Z", "#e9fbff") + flat("M-9 2.5H9L13.5 12Q14.3 16.5 10 16.5H-10Q-14.3 16.5 -13.5 12Z", "#43d94b") + dot(-3, 8, 2.4, "#c9ffc2") + dot(4, 12, 1.8, "#c9ffc2") + stroke("M-7.5 -20H7.5", INK, 4) + ring(3, -29, 3.6, "#43d94b"), 10),
  }))),
  make("Skole", "gymlaerer", "Gymlæreren", frame("#ffb36b", "#c2410c", stripes, person({
    skin: "tan", back: shape("M80 34C98 30 106 44 98 62C94 56 88 52 82 50Z", "#f0b429"),
    body: shape(TORSO, "#0f9d8a") + both(flat("M19 112L34 101L41 98L29 126H18Z", "#fff")) + stroke(TORSO) + shape("M47 95L52 88Q60 96 68 88L73 95L60 106Z", "#0b7a6c") + stroke("M60 106V122", "#fff", 2.4),
    eyes: eyes.fierce, brows: brows.angry("#a8750f"), mouth: mouth.grin,
    hair: shape("M36 52C32 28 46 20 60 20C76 20 88 28 84 52Q60 30 36 52Z", "#f0b429") + headband("#e5343d"),
    front: stroke("M50 95Q50 108 60 110", "#e5343d", 2.6) + whistle(66, 112),
  }))),
  make("Skole", "norsklaerer", "Norsklæreren", frame("#f7b9cf", "#a13b6a", dots, person({
    skin: "light", back: ring(60, 14, 12, "#b5482a"), body: shape(TORSO, "#2f6f73") + shape("M45 96Q60 114 75 96Q60 104 45 96Z", "#f7d774"),
    eyes: eyes.side, brows: brows.raised("#8d3419"), mouth: mouth.smirk, hair: hair.fringe("#b5482a") + stroke("M48 6L73 20", INK, 6) + stroke("M48 6L73 20", "#ffd84d", 3),
    front: glasses("#7b1e4b") + at(27, 103, shape("M-19 -12Q-8 -17 0 -11Q8 -17 19 -12V11Q8 6 0 12Q-8 6 -19 11Z", "#fffaf0") + stroke("M0 -10V11", INK, 2) + stroke("M-14 -6Q-8 -8 -4 -6M-14 0Q-8 -2 -4 0M4 -6Q8 -8 14 -6M4 0Q8 -2 14 0", "#8a6f5d", 1.7), -8),
  }))),
  make("Skole", "skolelys", "Skolelyset", frame("#8ec5ff", "#3b3fb0", rays, person({
    skin: "brown", back: longBack("#2a1b14"), body: shape(TORSO, "#2b2f6b") + both(shape("M47 95L60 122V110L54 97Z", "#ffd84d")),
    eyes: eyes.happy, brows: brows.calm("#2a1b14"), mouth: mouth.grin,
    hair: shape("M36 54C33 40 40 32 46 34Q60 44 74 34C80 32 87 40 84 54Q80 44 72 42H48Q40 44 36 54Z", "#2a1b14"),
    front: shape("M39 26V39Q60 48 81 39V26Z", "#20244f") + shape("M60 9L100 24L60 39L20 24Z", "#2b2f6b") + stroke("M60 24L92 29V46", "#ffd84d", 2.8) + shape("M88 45H96L98 57H86Z", "#ffd84d"),
  }))),
  make("Skole", "vaktmester", "Vaktmesteren", frame("#9fd0e8", "#2d6480", dots, person({
    skin: "light", body: shape(TORSO, "#c9563c") + shape("M36 99L44 97V109H76V97L84 99V126H36Z", "#2f5f9e") + both(ring(40, 109, 3, "#ffd84d")),
    eyes: eyes.open, brows: brows.calm("#4a2c1a"), mouth: stroke("M53 79Q60 83 67 79", INK, 2.8) + moustache("#4a2c1a"),
    hair: both(flat("M38 58V46H43Q41 52 38 58Z", "#4a2c1a")) + shape("M36 46C34 18 86 18 84 46Z", "#2f5f9e") + shape("M32 47Q60 36 88 47Q92 53 84 52Q60 43 36 52Q28 53 32 47Z", "#234a7d") + ring(60, 31, 7, "#ffd84d") + stroke("M57 31L59.5 33.5L64 28.5", INK, 2.2),
    front: at(100, 92, `<circle cy="-11" r="8" fill="none" stroke="${INK}" stroke-width="6"/><circle cy="-11" r="8" fill="none" stroke="#cfd8df" stroke-width="2.4"/>` + at(0, 0, shape("M-3 -4H3V16H9V21H5V24H-3Z", "#f2c230"), 14) + at(0, 0, shape("M-3 -4H3V22H-3V18H-8V13H-3Z", "#cfd8df"), -24)),
  }))),
  make("Skole", "ugla", "Ugla", frame("#a7b4ff", "#322f7d", rays,
    shape("M20 126C14 84 24 34 60 34C96 34 106 84 100 126Z", "#8a5a34") + both(shape("M33 48C28 38 28 30 30 24C38 26 46 30 50 38Z", "#8a5a34")) +
    shape("M38 126C34 100 44 88 60 88C76 88 86 100 82 126Z", "#f1d9b0") + stroke("M50 102Q53 106 56 102M64 102Q67 106 70 102M57 112Q60 116 63 112M45 112Q48 116 51 112M69 112Q72 116 75 112", "#b98a55", 2.4) +
    both(ring(44, 64, 17, "#f1d9b0") + ring(45, 64, 11, "#ffd23f") + dot(47, 64, 6, INK) + dot(49.5, 61.5, 2, "#fff")) +
    shape("M60 68L67 76L60 87L53 76Z", "#ff9d2e") + stroke("M30 49L54 56M90 49L66 56", INK, 4) +
    shape("M42 26V38Q60 45 78 38V26Z", "#1d2230") + shape("M60 8L98 23L60 37L22 23Z", "#2a3145") + stroke("M60 23L30 28V44", "#e5343d", 2.8) + shape("M26 43H34L36 54H24Z", "#e5343d"))),

  // ===== Rivalisering =====
  make("Rivalisering", "konge", "Kongen", frame("#b06ce8", "#4a1680", rays, person({
    skin: "light",
    body: shape(TORSO, "#c2203a") + shape("M30 100Q44 92 49 94Q60 112 71 94Q76 92 90 100L84 112Q60 127 36 112Z", "#fffdf7") + dot(39, 105, 2, INK) + dot(50, 113, 2, INK) + dot(70, 113, 2, INK) + dot(81, 105, 2, INK),
    beard: fullBeard("#8f4a1f"), eyes: eyes.side, brows: brows.raised("#8f4a1f"), mouth: stroke("M52 78Q62 82 69 75", INK, 3),
    hair: both(shape("M37 62C28 56 30 42 38 38L44 42Z", "#8f4a1f")),
    front: shape("M33 42L28 12L44 25L60 6L76 25L92 12L87 42Q60 34 33 42Z", "#ffcb2e") + shape("M33 42Q60 34 87 42V48Q60 40 33 48Z", "#f0a81c") + ring(60, 25, 4.5, "#e5343d") + both(ring(42, 30, 3, "#3aa0ff") + ring(28, 11, 3.2, "#fff")) + ring(60, 6, 3.2, "#fff"),
  }))),
  make("Rivalisering", "bokser", "Bokseren", frame("#ffd15c", "#d4471c", bolts, person({
    skin: "dark", body: shape(TORSO, "#7d4c30") + stroke("M60 106V122M44 112Q52 118 59 112M61 112Q68 118 76 112", "#5f3620", 2.8),
    eyes: eyes.fierce, brows: brows.angry("#1d1513"), mouth: mouth.grin,
    hair: both(shape("M36 54C30 60 34 76 42 78L44 66L40 46Z", "#2451c7")) + shape("M36 54C30 22 90 22 84 54L80 45Q60 36 40 45Z", "#2451c7") + flat("M53 28H67V39Q60 38 53 39Z", "#fff"),
    front: at(22, 94, boxing, -8, 1.15, 1.15) + at(98, 94, boxing, 8, -1.15, 1.15),
  }))),
  make("Rivalisering", "ridder", "Ridderen", frame("#8fd3c8", "#1f5d63", stripes,
    shape("M62 22C66 2 92 0 98 18C92 16 90 22 94 28C84 22 76 30 66 30Z", "#e5343d") + shape(TORSO, "#8c9aa8") + shape("M36 100L60 112L84 100V126H36Z", "#2451c7") + flat("M56 113H64V126H56ZM46 116H74V123H46Z", "#ffd84d") +
    shape("M34 52C32 16 88 16 86 52V74C86 88 74 96 60 98C46 96 34 88 34 74Z", "#c3ced8") + flat("M70 24C84 34 85 46 84.5 74C84 86 74 94 62 96.5C76 78 76 50 70 24Z", "#8c9aa8") +
    shape("M36 52L60 58L84 52V62L60 68L36 62Z", "#141c26") + both(dot(49, 59.5, 3.2, "#ffe066")) + stroke("M60 21V56M60 70V94", INK, 2.6) + both(stroke("M46 75V82M52 78V86", INK, 3) + dot(40, 46, 2, INK)) + stroke("M44 33Q49 26 55 25", "#fff", 3.4, 'opacity=".8"'))),
  make("Rivalisering", "pirat", "Piraten", frame("#63c7e8", "#123f6b", bolts, person({
    skin: "tan", back: longBack("#3a2418"),
    body: shape(TORSO, "#f3efe4") + flat("M40 108H80V114H40ZM44 119H76V124H44Z", "#e5343d") + both(shape("M16 126C16 106 30 99 45 95L52 126Z", "#2b3344")),
    beard: shape("M42 70C42 92 52 100 60 106C68 100 78 92 78 70Q70 76 60 72Q50 76 42 70Z", "#3a2418"),
    eyes: eyes.fierce, brows: brows.angry("#3a2418"), mouth: shape("M52 77Q62 80 69 75Q67 84 60 84Q54 83 52 77Z", "#fff") + flat("M61 79L65.5 77.8L65 82L61 83Z", "#f2c230"),
    front: stroke("M38 44L84 66", INK, 3.4) + shape("M62 52Q70 50 80 54Q80 68 71 68Q62 66 62 52Z", INK) + shape("M22 42C24 22 40 10 60 10C80 10 96 22 98 42C88 34 76 33 60 33C44 33 32 34 22 42Z", "#232b3a") + stroke("M27 36C36 29.5 46 29 60 29C74 29 84 29.5 93 36", "#ffcb2e", 2.4) + dot(60, 18, 5.5, "#fff") + both(dot(57.8, 17.5, 1.5, INK) + stroke("M53 23L60 26", "#fff", 2.6)) + ring(36, 70, 3.5, "#ffcb2e"),
  }))),
  make("Rivalisering", "viking", "Vikingen", frame("#ff9f7a", "#8f2420", rays, person({
    skin: "light", back: both(shape("M42 34C22 42 8 28 12 6C20 20 34 18 46 20Z", "#fff3d6")),
    body: shape(TORSO, "#6b4a2f") + shape("M28 102Q42 90 52 94L60 104L68 94Q78 90 92 102L84 112L74 106L66 116L60 108L54 116L46 106L36 112Z", "#b58a5c"),
    beard: fullBeard("#e8862c") + both(shape("M47 92Q42 102 46 112L52 112Q50 102 55 97Z", "#e8862c") + ring(49, 112, 3, "#ffd84d")),
    eyes: eyes.fierce, brows: brows.angry("#b55f12"), mouth: mouth.grin,
    front: shape("M34 48C32 12 88 12 86 48Z", "#b7c3ce") + shape("M32 49Q60 38 88 49V41Q60 30 32 41Z", "#d69b2d") + shape("M56 15H64V36H66L60 58L54 36H56Z", "#d69b2d") + both(dot(42, 42, 1.8, INK)) + stroke("M42 30Q45 22 51 19", "#fff", 3, 'opacity=".75"'),
  }))),
  make("Rivalisering", "ninja", "Ninjaen", frame("#ff6a6a", "#5a1030", dot(60, 52, 46, "#fff", 'opacity=".2"'),
    stroke("M100 6L72 50", INK, 9) + stroke("M100 6L72 50", "#8b5cf6", 4) + stroke("M91 34L77 26", INK, 8) + stroke("M91 34L77 26", "#ffd84d", 4) + shape("M36 56L12 46L20 60L8 70L36 64Z", "#8b5cf6") + shape(TORSO, "#1f2937") + stroke("M47 98L66 124M73 98L54 124", "#4b5b70", 4) +
    shape("M34 52C32 22 88 22 86 52V64C86 82 72 90 60 90C48 90 34 82 34 64Z", "#273345") + flat("M72 28C84 48 80 74 60 88.5C74 88 84.5 80 84.5 64V52C84.5 42 80 33 72 28Z", "#1a2432") + shape("M39 52Q60 46 81 52L79 66Q60 72 41 66Z", "#f9cfa8") + eyes.fierce + brows.angry(INK) +
    shape("M34 46Q60 36 86 46V38Q60 28 34 38Z", "#8b5cf6") + ring(60, 37, 5.5, "#d5dde5") + stroke("M60 34V40M57 37H63", INK, 1.8))),
  make("Rivalisering", "skurk", "Erkerivalen", frame("#9be15d", "#1f4d3a", bolts, person({
    skin: "light", back: both(shape("M60 100L22 98L18 62L42 78Z", "#a63bd6")), body: suit("#1c222d", "#9be15d", "#e9edf1"),
    eyes: eyes.side, brows: stroke("M42 46L55 52M79 43L65 51", INK, 4.2),
    mouth: shape("M49 75Q62 80 73 71Q71 83 61 84Q52 83 49 75Z", "#fff") + stroke("M55 78V82M61 78.5V83M67 76V81.5", INK, 1.3),
    hair: shape("M36 55C29 28 46 17 60 19C80 17 91 28 84 55C82 44 78 38 73 36L60 49L47 36C42 38 38 44 36 55Z", "#1c222d") + stroke("M47 27Q54 22 62 24", "#8fa3b8", 2.6),
    front: flat("M60 70C55 67 49 68 44 64C46 72 54 74 60 72C66 74 73 72 76 63C70 68 65 67 60 70Z", "#1c222d") + shape("M56 86H64L60 95Z", "#1c222d"),
  }))),
  make("Rivalisering", "superhelt", "Superhelten", frame("#6fd0ff", "#1746b8", rays, person({
    skin: "tan", back: longBack("#f2b632") + shape("M14 126C14 96 30 88 46 90H74C90 88 106 96 106 126Z", "#e5343d"),
    body: shape("M26 126C26 108 34 99 47 95Q60 104 73 95C86 99 94 108 94 126Z", "#1fa36b") + shape("M47 107Q60 103 73 107L70 119L60 127L50 119Z", "#ffd84d") + letter(60, 119, 13, "A"),
    eyes: "", mouth: mouth.smirk, hair: hair.fringe("#f2b632"),
    front: shape("M34 51Q48 47 60 54Q72 47 86 51Q86 66 73 68Q64 68 60 62Q56 68 47 68Q34 66 34 51Z", "#e5343d") + eyes.open,
  }))),

  // ===== Maskoter =====
  make("Maskoter", "love", "Løven", frame("#ffe07a", "#d9641a", rays,
    kit("#2451c7", "#fff", kitStripes("#fff")) + mane("#a64b16") + both(ring(38, 32, 8, "#f5b04a") + dot(38, 32, 3.5, "#a64b16")) +
    shape("M35 50C36 30 84 30 85 50C88 72 76 86 60 87C44 86 32 72 35 50Z", "#f5b04a") + shape("M43 73C43 64 54 64 60 68C66 64 77 64 77 73C77 84 68 87 60 87C52 87 43 84 43 73Z", "#fff1d8") + fangs +
    shape("M53 62H67L60 70Z", "#5b2410") + stroke("M60 70V76M50 77Q55 81 60 76Q65 81 70 77", INK, 2.6) + beastEyes("#fff", -1) + stroke("M41 46L56 51M79 46L64 51", "#7a3410", 4) + both(dot(48, 74, 1.3, INK)))),
  make("Maskoter", "geit", "Geita (GOAT)", frame("#c8a6ff", "#5b21b6", rays,
    kit(INK, "#ffcb2e") +
    both(shape("M50 32C44 8 22 4 14 22C10 34 18 44 24 42C18 34 22 22 30 24C36 26 36 34 40 40Z", "#c9a46a") + stroke("M40 16L37 24M29 12L28 22M18 20L24 25", "#7c5c2c", 2.2) + shape("M40 46C28 42 18 46 14 54C22 60 34 58 41 54Z", "#e9edf1")) +
    shape("M38 44C38 26 82 26 82 44L77 70C76 84 70 92 60 92C50 92 44 84 43 70Z", "#fbfcfd") + flat("M72 32C80 40 76 76 62 90.5C70 90 74.5 83 75.5 70L80.5 44C80 38 77 34 72 32Z", "#d6dee6") +
    shape("M53 90Q52 106 60 114Q68 106 67 90Q60 93 53 90Z", "#e9edf1") + shape("M50 74Q60 69 70 74Q69 81 60 81Q51 81 50 74Z", "#f0a7ad") + both(dot(56, 76, 1.6, INK)) + stroke("M60 81V85M53 86Q60 90 68 84", INK, 2.6) +
    shape("M50 36Q52 24 60 20Q62 26 68 24Q72 30 70 37Q60 42 50 36Z", "#e9edf1") + at(0, -5, shades))),
  make("Maskoter", "ulv", "Ulven", frame("#86a8d8", "#1c2c55", dot(92, 26, 20, "#fff", 'opacity=".35"'),
    kit("#c2203a", "#fff", kitSash("#fff")) + both(shape("M36 50L28 8L56 30Z", "#6b7a8c") + flat("M38 36L34 18L48 30Z", "#f2b8bd")) +
    shape("M60 24C76 24 86 34 88 48L102 64L88 66L92 78L78 76L60 96L42 76L28 78L32 66L18 64L32 48C34 34 44 24 60 24Z", "#8695a7") + shape("M60 48L72 62L84 64L76 74L60 94L44 74L36 64L48 62Z", "#f4f7fa") +
    shape("M52 66H68L60 75Z", INK) + stroke("M60 75V80M49 80Q54 86 60 80Q66 86 71 80", INK, 2.6) + at(0, 4, fangs) + beastEyes("#ffe066", -3) + stroke("M60 26V42M50 28L54 38M70 28L66 38", "#5b6a7c", 3))),
  make("Maskoter", "hai", "Haien", frame("#7de3f4", "#0b5a8a", `<g fill="none" stroke="#fff" stroke-width="3" opacity=".3" stroke-linecap="round"><path d="M-4 24Q8 14 20 24T44 24M76 18Q88 8 100 18T124 18M-6 92Q4 84 14 92M106 86Q116 78 126 86"/></g>`,
    shape("M60 2C70 8 74 20 72 34H48C46 20 50 8 60 2Z", "#5c7f99") + both(shape("M24 92L2 112L26 120Z", "#5c7f99")) + shape("M18 126C18 62 34 22 60 22C86 22 102 62 102 126Z", "#7ea3bd") + shape("M30 126C28 92 36 70 60 70C84 70 92 92 90 126Z", "#f4f9fc") +
    shape("M33 74Q60 58 87 74Q86 102 60 104Q34 102 33 74Z", "#7b1e2b") + flat("M34 74Q60 59 86 74L81 83L76 72.5L70 82L65 69.5L60 80L55 69.5L50 82L44 72.5L39 83Z", "#fff", THIN) + flat("M40 94L45 88L50 99L55 91L60 102L65 91L70 99L75 88L80 94Q73 103 60 103.5Q47 103 40 94Z", "#fff", THIN) + stroke("M33 74Q60 58 87 74Q86 102 60 104Q34 102 33 74Z") +
    both(ring(42, 52, 6.5, "#fff") + dot(44, 53, 3, INK)) + stroke("M33 43L50 48M87 43L70 48", INK, 4.2) + both(stroke("M24 88L28 98M22 98L26 107", "#4c6c84", 2.6) + dot(56, 60, 1.5, INK)))),
  make("Maskoter", "okse", "Oksen", frame("#ff8a75", "#8a1220", bolts,
    kit("#ffd23f", INK, kitStripes(INK)) + both(shape("M40 38C20 42 8 30 12 10C18 22 28 24 46 24Z", "#fff3d6") + shape("M38 44C28 42 20 48 18 56C26 62 36 58 42 52Z", "#6d3b22")) +
    shape("M36 44C36 22 84 22 84 44C84 58 80 66 80 74C80 90 70 95 60 95C50 95 40 90 40 74C40 66 36 58 36 44Z", "#84492b") + shape("M38 76C38 66 48 64 60 64C72 64 82 66 82 76C82 92 72 97 60 97C48 97 38 92 38 76Z", "#e7b493") + both(shape("M46 75Q50 70 55 75Q53 80 49 79Z", "#5b2410")) +
    stroke("M54 79Q52 90 60 90.5Q68 90 66 79", INK, 6.5) + stroke("M54 79Q52 90 60 90.5Q68 90 66 79", "#ffcb2e", 3) + beastEyes("#fff", -2) + stroke("M41 44L56 50M79 44L64 50", INK, 4.2) + shape("M48 30Q50 16 58 18Q62 10 68 18Q74 20 72 31Q66 28 62 38Q58 29 48 30Z", "#4a2415") +
    both(`<g opacity=".8">${dot(27, 82, 5, "#fff")}${dot(19, 79, 6, "#fff")}${dot(11, 84, 4, "#fff")}</g>`))),
  make("Maskoter", "orn", "Ørna", frame("#9ad7ff", "#23549c", rays,
    shape("M10 126C10 98 28 84 60 84C92 84 110 98 110 126Z", "#5a3a22") + both(stroke("M26 104Q30 112 36 106M40 112Q44 120 50 114M22 118Q26 124 32 120", "#8a5f3b", 2.8)) +
    shape("M60 16C82 14 92 34 90 54C90 70 96 80 100 90L86 88L84 98L72 92L64 102L54 93L44 99L42 89L24 92C32 80 32 70 32 54C30 34 40 18 60 16Z", "#fbfcfd") + flat("M74 20C92 30 89 46 88.5 54C88.5 70 93 79 97 88L85 86L83 95L72 90C82 70 82 42 74 20Z", "#d6dee6") + shape("M44 20Q50 4 64 6Q60 10 72 10Q68 14 78 20Q62 14 44 20Z", "#fbfcfd") +
    shape("M40 60C48 50 72 50 80 60C80 72 70 74 66 78C66 86 63 92 60 96C57 90 55 84 54 78C50 74 40 72 40 60Z", "#ffb52e") + stroke("M41 66Q52 70 60 69Q68 70 79 66", "#b8690b", 2.6) + both(dot(54, 61, 1.7, "#8a4a05")) + at(0, -10, beastEyes("#ffe066")) + stroke("M36 37L57 46M84 37L63 46", INK, 5))),
  make("Maskoter", "rev", "Reven", frame("#8fe3a5", "#1d6a4a", dots,
    kit("#fff", "#e8651e", kitStripes("#e8651e")) + both(shape("M34 48L24 8L54 28Z", "#e8651e") + flat("M36 33L31 17L46 28Z", "#3a2418")) +
    shape("M60 24C80 24 88 38 92 52L104 62C92 80 76 84 66 93Q60 98 54 93C44 84 28 80 16 62L28 52C32 38 40 24 60 24Z", "#f2792b") + shape("M60 70C52 62 38 60 18 63C30 80 45 84 54 93Q60 98 66 93C75 84 90 80 102 63C82 60 68 62 60 70Z", "#fffaf2") +
    shape("M53 83Q60 79 67 83Q66 91 60 92Q54 91 53 83Z", INK) + eyes.side + brows.raised("#8a3a0c") + stroke("M42 77Q49 82 54 79", INK, 2.4) + `<circle cx="71" cy="59" r="11" fill="#dff4ff" fill-opacity=".25" stroke="#ffcb2e" stroke-width="3.2"/>` + stroke("M81 64Q92 78 87 104", "#ffcb2e", 2.2))),
  make("Maskoter", "drage", "Dragen", frame("#ffb08a", "#7b1e5a", bolts,
    both(shape("M30 112C10 104 2 84 6 62L18 72L22 60L34 76L40 100Z", "#1f8a5b")) + shape("M28 126C28 106 42 94 60 94C78 94 92 106 92 126Z", "#36b374") + shape("M44 126C44 110 50 102 60 102C70 102 76 110 76 126Z", "#f6e39a") + stroke("M46 114H74M45 121H75", "#c9a93e", 2) +
    both(shape("M44 30C34 24 28 12 32 2C40 10 52 14 56 26Z", "#f6e39a") + shape("M36 50L16 42L24 56L14 64L36 66Z", "#1f8a5b")) +
    shape("M34 48C34 24 86 24 86 48C86 60 84 66 84 76C84 92 72 97 60 97C48 97 36 92 36 76C36 66 34 60 34 48Z", "#36b374") + flat("M74 30C88 44 82 84 62 95.5C74 95 82.5 90 82.5 76C82.5 66 84.5 60 84.5 48C84.5 40 81 34 74 30Z", "#1f8a5b", 'opacity=".75"') +
    both(ring(50, 71, 5, "#36b374") + dot(50, 72, 2.2, INK)) + stroke("M42 83Q60 93 78 83", INK, 2.8) + both(flat("M46 85L48.5 92.5L52 87.5Z", "#fff", THIN)) + beastEyes("#ffe066", -3) + stroke("M40 43L56 49M80 43L64 49", "#115c3a", 4.4) + shape("M54 34L60 18L66 34L60 42Z", "#f6e39a"))),
  make("Maskoter", "troll", "Trollet", frame("#9fb7a0", "#2b4a3c", flat("M-6 84L22 34L44 70L70 22L104 74L126 50V126H-6Z", "#fff", 'opacity=".14"'),
    shape(TORSO, "#7a5230") + shape("M33 95Q60 112 87 95L90 106Q60 123 30 106Z", "#c2203a") + both(flat("M44 102L54 104.5V114L42 111Z", "#fff") + flat("M47 103L51.5 104V113L46 112Z", "#1f3f8f")) +
    both(shape("M38 54C26 40 12 42 8 50C12 64 26 70 38 66Z", SKIN.green[0]) + stroke("M16 51Q24 52 31 60", SKIN.green[1], 2.6)) +
    shape("M34 48C36 24 84 24 86 48C92 60 90 72 86 80C80 94 70 96 60 96C50 96 40 94 34 80C30 72 28 60 34 48Z", SKIN.green[0]) + flat("M76 30C92 56 86 84 62 94.5C72 94.5 79 92 84.5 79.5C88.5 71.5 90 60 84.5 48.5C84 40 81 34 76 30Z", SKIN.green[1], 'opacity=".7"') +
    stroke("M43 81Q60 93 77 81", INK, 3) + both(flat("M49 85L51 77L55.5 87Z", "#fff6df", THIN)) + at(0, -7, eyes.open) + stroke("M40 42Q48 37 55 43M65 43Q72 37 80 42", "#3b2a1d", 5) +
    shape("M60 54C68 54 76 64 74 72C72 80 48 80 46 72C44 64 52 54 60 54Z", "#a3c977") + both(dot(54, 73, 1.8, SKIN.green[1])) + dot(67, 63, 2.4, SKIN.green[1]) +
    shape("M36 46C28 34 36 26 32 14C42 18 44 10 48 4C54 12 60 6 66 2C68 12 76 8 84 10C80 18 92 24 86 32C92 38 86 42 85 47C78 34 70 38 60 33C50 39 42 35 36 46Z", "#3b2a1d"))),
];
