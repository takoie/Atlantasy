/**
 * Papirtegningene til romprofilen: merker, våpen, pokaler og selve klubbrommet som SVG-tekst.
 * Alt er faste tegninger herfra; romnavn og motto er det eneste brukerne skriver, og går gjennom `esc`.
 */
import {COLORS, FURNITURE, PETS, type BadgeKey, type RoomDesign} from "../../../convex/roomDesign"

export const INK="#101827"
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`)
const seq=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join("")
const tone=(hex:string,f:number)=>"#"+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f)).toString(16).padStart(2,"0")).join("")

/* ---------- Merker ---------- */
type Badge={name:string;how:string;color:string;glyph:string;round?:boolean;shame?:boolean}
export const BADGES:Record<BadgeKey,Badge>={
  aug:{name:'August',how:'Vinn august.',color:'#e8962e',round:true,glyph:'<circle cx="50" cy="46" r="11"/><path d="M50 24v6M50 62v6M28 46h6M66 46h6M34 30l5 5M61 57l5 5M66 30l-5 5M39 57l-5 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'},
  sep:{name:'September',how:'Vinn september.',color:'#c4572f',round:true,glyph:'<path d="M50 24C68 34 68 54 50 64 32 54 32 34 50 24Z"/><path d="M50 34V72" stroke="#7d2f14" stroke-width="3"/>'},
  okt:{name:'Oktober',how:'Vinn oktober.',color:'#8a4fc4',round:true,glyph:'<path d="M60 26A22 22 0 1 0 70 56 18 18 0 0 1 60 26Z"/>'},
  nov:{name:'November',how:'Vinn november.',color:'#4d7596',round:true,glyph:'<path d="M34 52a9 9 0 0 1 2-18 15 15 0 0 1 28 2 8 8 0 0 1 2 16Z"/><path d="M38 59l-3 8M50 59l-3 8M62 59l-3 8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'},
  des:{name:'Desember',how:'Vinn desember.',color:'#b82f45',round:true,glyph:'<path d="M50 22l7 16 17 1-13 11 4 17-15-9-15 9 4-17-13-11 17-1Z"/>'},
  jan:{name:'Januar',how:'Vinn januar.',color:'#2a78c9',round:true,glyph:'<path d="M50 23v46M30 34.5l40 23M70 34.5l-40 23M44 27l6 6 6-6M44 65l6-6 6 6" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>'},
  feb:{name:'Februar',how:'Vinn februar.',color:'#d14f86',round:true,glyph:'<path d="M50 67C22 50 30 27 43 30q5 1 7 6 2-5 7-6c13-3 21 20-7 37Z"/>'},
  mar:{name:'Mars',how:'Vinn mars.',color:'#2f9a72',round:true,glyph:'<path d="M50 46C32 44 32 26 36 24q8 2 14 9 6-7 14-9c4 2 4 20-14 22Z"/><path d="M50 44v25M50 64q-12 0-15-9M50 64q12 0 15-9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'},
  apr:{name:'April',how:'Vinn april.',color:'#1f9aa6',round:true,glyph:'<path d="M50 24C62 24 69 44 67 53 65 73 35 73 33 53 31 44 38 24 50 24Z"/><path d="M34 47l8 6 8-6 8 6 8-6" stroke="#1f9aa6" stroke-width="4" fill="none"/>'},
  mai:{name:'Mai',how:'Vinn mai.',color:'#26407e',round:true,glyph:'<path d="M26 30h48v34H26Z" fill="#d8283a"/><path d="M41 30v34M26 47h48" stroke="#fff" stroke-width="10"/><path d="M41 30v34M26 47h48" stroke="#26407e" stroke-width="5"/>'},
  cup:{name:'Cupmester',how:'Rommet vant cupen.',color:'#c08a1c',glyph:'<path d="M37 26h26c0 20-4 29-11 31v7h9v5H39v-5h9v-7c-7-2-11-11-11-31Z"/><path d="M37 31c-11-2-9 14 3 15M63 31c11-2 9 14-3 15" fill="none" stroke="#fff" stroke-width="4"/>'},
  rad:{name:'Hat trick',how:'Best av alle rom tre runder på rad.',color:'#c9452f',glyph:'<circle cx="36" cy="54" r="9"/><circle cx="64" cy="54" r="9"/><circle cx="50" cy="34" r="9"/>'},
  null:{name:'Iskalde',how:'En hel måned uten at noen tok minuspoeng for bytter.',color:'#3889b8',glyph:'<path d="M50 23l19 12v22L50 69 31 57V35Z"/><path d="M50 23v46M31 35l38 22M69 35L31 57" stroke="#3889b8" stroke-width="2.5"/>'},
  kap:{name:'Kapteinsklubben',how:'Alle kapteinene i rommet fikk minst ti poeng i samme runde.',color:'#7a58c9',glyph:'<path d="M31 32h38v30H31Z"/><text x="50" y="56" text-anchor="middle" font-size="24" font-weight="800" fill="#7a58c9">C</text>'},
  come:{name:'Opp fra kjelleren',how:'Nederste halvdel én måned, på pallen den neste.',color:'#2f9a72',glyph:'<path d="M30 64V54h12V44h12V34h14" fill="none" stroke="#fff" stroke-width="7"/><path d="M62 24l14 10-14 10Z"/>'},
  foto:{name:'Målfoto',how:'Vant en cupkamp med under ett poeng.',color:'#37506b',glyph:'<path d="M28 35h11l4-7h14l4 7h11v29H28Z"/><circle cx="50" cy="49" r="9" fill="#37506b"/>'},
  fin:{name:'Ligaens fineste',how:'Flest stemmer på månedens fineste rom.',color:'#c65b93',glyph:'<path d="M50 23L76 45H69V67H31V45H24Z"/><path d="M50 62C35 53 39 41 45 42q4 0 5 4 1-4 5-4c6-1 10 11-5 20Z" fill="#c65b93"/>'},
  oppdrag:{name:'På oppdrag',how:'Klarte månedens oppdrag.',color:'#3a7f5c',glyph:'<path d="M33 29h34v40H33Z"/><path d="M42 24h16v10H42Z" stroke="#3a7f5c" stroke-width="3"/><path d="M41 51l7 8 12-15" fill="none" stroke="#3a7f5c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'},
  benk:{name:'Benkesliterne',how:'Over 40 poeng lå igjen på benken til sammen i én runde.',color:'#80643f',shame:true,glyph:'<path d="M27 38h46v7H27ZM27 50h46v7H27ZM33 57h6v11h-6ZM61 57h6v11h-6Z"/>'},
  lykt:{name:'Rød lykt',how:'Sist av alle rom i en måned.',color:'#982c3c',shame:true,glyph:'<path d="M41 31h18l4 30H37Z"/><path d="M43 31c0-12 14-12 14 0M36 65h28" fill="none" stroke="#fff" stroke-width="4"/><path d="M50 39c8 9 5 16 0 16s-8-7 0-16Z" fill="#982c3c"/>'},
}

const HEX='M50 4L90 26V70L50 94 10 70V26Z'
const back=(b:Badge,f:string,t='')=>b.round?`<circle cx="50" cy="48" r="52" fill="${f}" ${t}/>`:`<path d="${HEX}" fill="${f}" stroke="${f}" stroke-width="11" stroke-linejoin="round" ${t}/>`
/** Merket som klistremerke, 100 × 100 (uten egen svg-ramme). */
const sticker=(b:Badge)=>`${back(b,'#2a2440','opacity=".26" transform="translate(5 7)"')}${back(b,'#dccfb6','transform="translate(1.5 2.5)"')}${back(b,'#fffdf6')}${b.round?`<circle cx="50" cy="48" r="46" fill="#ffc93c"/><circle cx="50" cy="48" r="38" fill="${b.color}"/><path d="M50 10A38 38 0 0 1 50 86Z" opacity=".13"/>`
:`<path d="${HEX}" fill="#2a2440"/><path d="M50 10L85 29V67L50 87 15 67V29Z" fill="${b.color}"/><path d="M50 10L85 29V67L50 87Z" opacity=".15"/>`}<g fill="#fff">${b.glyph}</g>`
export const badgeArt=(key:BadgeKey)=>sticker(BADGES[key])

/* ---------- Våpen ---------- */
const symbols:Record<RoomDesign["symbol"],string>={
ball:`<circle r="27" fill="#fff"/><path d="M0-10L10-3 6 8H-6L-10-3ZM0-27L8-19 0-13-8-19ZM26-7L25 6 16 2 16-6ZM-26-7L-25 6-16 2-16-6ZM14 22L6 26 6 16 12 12ZM-14 22L-6 26-6 16-12 12Z" fill="${INK}"/>`,
lyn:'<path d="M8-32L-19 5H-2L-9 32 20-7H3Z" fill="#ffd45e"/>',
rev:`<path d="M-27-27L-9-17H9L27-27 24 5 0 27-24 5Z" fill="#ef8340"/><path d="M-24 5L-8 2 0 27 8 2 24 5 0 27Z" fill="#fff"/><circle cx="-10" cy="-4" r="3" fill="${INK}"/><circle cx="10" cy="-4" r="3" fill="${INK}"/><path d="M-4 20H4L0 27Z" fill="${INK}"/>`,
krone:'<path d="M-27 18L-30-14-14 0 0-24 14 0 30-14 27 18Z" fill="#ffd45e"/><path d="M-26 22H26V28H-26Z" fill="#ffd45e"/>',
anker:'<g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"><circle cy="-21" r="6"/><path d="M0-14V25M-11-6H11M-25 6Q-22 25 0 26 22 25 25 6"/></g>'}
/** `id` må være unik i svg-en, for våpenet klippes til formen. */
const crest=(shape:RoomDesign["shape"],mark:RoomDesign["symbol"],c:string,id:string)=>{
 const p={skjold:'M-52-58H52V8C52 40 24 58 0 70-24 58-52 40-52 8Z',rund:'M0-62A62 62 0 1 1-.1-62Z',vimpel:'M-56-58H56L0 76Z'}[shape],v=shape==='vimpel'
 return `<path d="${p}" transform="translate(4 6)" opacity=".35"/><path d="${p}" fill="#f2dfa8"/><clipPath id="${id}"><path d="${p}" transform="scale(.9)"/></clipPath><g clip-path="url(#${id})"><path d="M-90-90H90V90H-90Z" fill="${tone(c,1.22)}"/><path d="M0-90H90V90H0Z" opacity=".2"/></g><g transform="translate(0 ${v?-22:-2}) scale(${v?.85:1.1})">${symbols[mark]}</g>`}
/* ---------- Pokaler ---------- */
export type TrophyShape="cup"|"manager"|"room"
// Hver pokal består av bolle, hanker og gravyr. Stett og sokkel er felles.
const cups:Record<TrophyShape,{bowl:string;handles:string;mark:string;extra?:(fill:string)=>string}>={
  cup:{bowl:"M28 16C29 52 38 74 56 81H64C82 74 91 52 92 16Z",handles:"M31 23C8 15 6 52 39 61M89 23C112 15 114 52 81 61",
    mark:'<circle cx="60" cy="41" r="13"/><path d="M60 34L66.5 38.7 64 46.400H56L53.5 38.700ZM60 34V28M66.5 38.700L72 37M64 46.400L67.5 51.500M56 46.400L52.5 51.500M53.5 38.700L48 37"/>'},
  manager:{bowl:"M39 42C39 66 47 80 56 85H64C73 80 81 66 81 42Z",handles:"M41 49C22 44 25 71 47 72M79 49C98 44 95 71 73 72",
    mark:'<path d="M51 68L49 55 55.5 61 60 52 64.5 61 71 55 69 68Z"/>',
    extra:fill=>`<path d="M41 41C43 27 77 27 79 41Z" fill="url(#${fill})"/><path d="M60 2L64 10.5 73 11.5 66.5 17.5 68.5 26.5 60 22 51.5 26.5 53.5 17.5 47 11.5 56 10.500Z" fill="#fff3c4" stroke="#2a2440" stroke-width="2" stroke-linejoin="round"/>`},
  room:{bowl:"M21 31C23 62 40 79 56 84H64C80 79 97 62 99 31Z",handles:"M24 41C7 36 8 59 32 60M96 41C113 36 112 59 88 60",
    mark:'<path d="M45 54L60 41 75 54M49.5 51V67H70.500V51M56.5 67V58H63.500V67"/>'},
}
const METALS=[["#ffd95e","#e9a823"],["#eef3f7","#aebccb"],["#e8a877","#b8703f"]]
/** Papirmetall: to flate toner med skarp skille midt på. */
export const metal=(id:string,place:number)=>`<linearGradient id="${id}"><stop offset=".5" stop-color="${METALS[place-1][0]}"/><stop offset=".5" stop-color="${METALS[place-1][1]}"/></linearGradient>`
/** En pokal på 120 × 140. `fill` er id-en til et `metal`. */
export const trophyArt=(shape:TrophyShape,place:number,fill:string)=>{
  const t=cups[shape]
  return `<path d="${t.handles}" fill="none" stroke="#2a2440" stroke-width="11" stroke-linecap="round"/><path d="${t.handles}" fill="none" stroke="${METALS[place-1][1]}" stroke-width="6" stroke-linecap="round"/>${t.extra?.(fill)??""}<path d="${t.bowl}M56 78H64L76 103 80 111H40L44 103Z" fill="url(#${fill})"/><g fill="none" stroke="#2a2440" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" opacity=".8">${t.mark}</g><path d="M38 111H82V117H87V139H33V117H38Z" fill="#3b3262"/><path d="M47 120H73V135H47Z" fill="#fffdf6"/><text x="60" y="132.5" text-anchor="middle" font-size="14" font-weight="800" fill="#2a2440">${place}</text>`
}

/**
 * Papirkanten: blekkstrek, hvit klippekant, tykkelsen på kartongen og en hard skygge.
 * `ink` og `edge` er bredden på strek og kant; resten er forskyvningen av kartong og skygge.
 */
export const paper=(id:string,ink:number,edge:number,tx:number,ty:number,sx:number,sy:number)=>
  `<filter id="${id}" x="-20%" y="-20%" width="145%" height="145%" color-interpolation-filters="sRGB"><feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="linear" slope="4" intercept="-2"/></feComponentTransfer><feGaussianBlur in="a" stdDeviation="${ink}"/><feComponentTransfer result="i"><feFuncA type="linear" slope="14" intercept="-.7"/></feComponentTransfer><feGaussianBlur in="a" stdDeviation="${edge}"/><feComponentTransfer result="w"><feFuncA type="linear" slope="18" intercept="-.8"/></feComponentTransfer><feOffset in="w" dx="${tx}" dy="${ty}" result="t"/><feOffset in="w" dx="${sx}" dy="${sy}" result="s"/>${[["s","#1d1733",.34],["t","#d6c8ac",1],["w","#fffdf6",1],["i","#2a2440",1]].map(([k,f,o])=>`<feFlood flood-color="${f}" flood-opacity="${o}"/><feComposite in2="${k}" operator="in" result="${k}c"/>`).join("")}<feMerge><feMergeNode in="sc"/><feMergeNode in="tc"/><feMergeNode in="wc"/><feMergeNode in="ic"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`

/* ---------- Rommets deler ---------- */
const views:Record<RoomDesign["view"],string>={
stadion:`<rect width="230" height="160" fill="url(#rp-sky)"/><path d="M0 92Q115 62 230 92V128H0Z" fill="#2c4058"/><path d="M0 104Q115 78 230 104" stroke="#8fb2d4" stroke-width="3" stroke-dasharray="3 4" fill="none"/><path d="M0 122H230V160H0Z" fill="#2f8a4c"/><path d="M40 122H80L66 160H6ZM120 122H160L178 160H118Z" fill="#37995a"/><path d="M32 100V30M198 100V30" stroke="#8798a8" stroke-width="4"/><g fill="#fffbe0"><path d="M16 18H48V34H16ZM182 18H214V34H182Z"/><path d="M16 34H48L110 122H40Z" opacity=".13"/><path d="M182 34H214L190 122H120Z" opacity=".13"/></g>`,
fjord:`<rect width="230" height="160" fill="#f3b184"/><circle cx="150" cy="66" r="17" fill="#fff0c4"/><path d="M0 100L52 34 92 84 128 52 178 92 230 44V160H0Z" fill="#7f7aa3"/><path d="M0 112L36 70 80 112ZM150 112L206 66 230 88V112Z" fill="#4d5a80"/><path d="M0 110H230V160H0Z" fill="#3d7191"/><path d="M122 118H178M130 128H170M138 139H162" stroke="#ffe2b8" stroke-width="3" stroke-linecap="round"/><path d="M60 130H100L93 139H67Z" fill="#8c3040"/><path d="M80 130V102L98 127Z" fill="#fff"/>`,
nordlys:`<rect width="230" height="160" fill="#0c1b3a"/><g><path d="M0 70Q50 10 105 50T230 24V66Q165 96 112 84T0 112Z" fill="#4ee6a4" opacity=".6"/><path d="M0 48Q70 0 125 34T230 6V28Q150 64 100 56T0 76Z" fill="#8d79f0" opacity=".55"/></g><path d="M0 124L46 84 88 122 140 78 196 124 230 100V160H0Z" fill="#1c2f50"/><path d="M46 84L60 97 46 101 34 95ZM140 78L158 93 140 97 126 90Z" fill="#dcebfa"/><path d="M0 134H230V160H0Z" fill="#dcebfa"/>`}
const furniture:Record<RoomDesign["furniture"],(c:string)=>string>={
sofa:c=>`<path d="M28 18Q28 0 48 0H272Q292 0 292 18V110H28Z" fill="${tone(c,1.12)}"/><path d="M160 6V70" stroke="${tone(c,.7)}" stroke-width="3"/><path d="M34 66H158V108H34ZM162 66H286V108H162Z" fill="${tone(c,1.35)}"/><path d="M0 60Q0 42 20 42T44 60V128H0ZM276 60Q276 42 298 42T320 60V128H276Z" fill="${tone(c,1.24)}"/><path d="M40 106H280V132H40Z" fill="${tone(c,.86)}"/><path d="M18 128H34V148H22ZM286 128H302L298 148H286Z" fill="#8d6238"/><path d="M60 30L106 24 111 70 65 75Z" fill="#f4f0e2"/><path d="M74 28L84 27 89 73 79 74Z" fill="#d8465a"/>`,
fotballspill:()=>`<ellipse cx="160" cy="150" rx="150" ry="13" opacity=".35"/><path d="M46 88L34 150H50L66 92ZM274 88L286 150H270L254 92Z" fill="#54331d"/><path d="M30 36H290L304 94H16Z" fill="#8d5a30"/><path d="M50 44H270L280 80H40Z" fill="#2b7c44"/><path d="M160 44V80M50 44H270L280 80H40Z" fill="none" stroke="#fff" opacity=".6" stroke-width="2"/><ellipse cx="160" cy="62" rx="20" ry="9" fill="none" stroke="#fff" opacity=".6" stroke-width="2"/><path d="M16 94H304V106H16Z" fill="#643d20"/>${[70,120,200,250].map((x,i)=>`<path d="M${x} 24V100" stroke="#d7e0e8" stroke-width="4"/><circle cx="${x}" cy="103" r="7" fill="#16202b"/>${[46,68].map(y=>`<path d="M${x-6} ${y-8}H${x+6}V${y+9}H${x-6}Z" fill="${i%2?'#e84a5f':'#4f9cf0'}"/><circle cx="${x}" cy="${y-11}" r="5" fill="#f5cfa5"/>`).join('')}`).join('')}`,
tavle:()=>`<ellipse cx="150" cy="150" rx="120" ry="11" opacity=".35"/><path d="M78 60L52 150M222 60L248 150" stroke="#8d6238" stroke-width="9"/><path d="M30 0H270V124H30Z" fill="#8d6238"/><path d="M39 9H261V115H39Z" fill="#21483c"/><g fill="none" stroke="#e9f3ec" stroke-width="3" stroke-linecap="round"><path d="M150 12V112" opacity=".45"/><circle cx="150" cy="62" r="20" opacity=".45"/><path d="M62 24l12 12M74 24L62 36M66 84l12 12M78 84L66 96M112 54l12 12M124 54l-12 12"/><circle cx="196" cy="32" r="7"/><circle cx="222" cy="66" r="7"/><circle cx="186" cy="96" r="7"/><path d="M82 28Q124 10 176 46M170 36l7 11-13 0" stroke="#ffd45e"/></g>`,
arkade:()=>`<ellipse cx="160" cy="151" rx="90" ry="11" opacity=".4"/><path d="M96-66H224L232-30 218 24 238 62V150H84V62L104 24 90-30Z" fill="#c2364f"/><path d="M100-60H220L224-34H96Z" fill="#ffd45e"/><text x="160" y="-40" text-anchor="middle" font-size="20" font-weight="800" fill="#6b1526">STRAFFE</text><path d="M104-26H216L206 24H114Z" fill="#0c2233"/><path d="M110 4H210L206 24H114Z" fill="#3a9c58"/><path d="M134 4V-18H186V4" fill="none" stroke="#fff" stroke-width="3"/><circle cx="160" cy="13" r="5" fill="#fff"/><path d="M104 28H216L234 60H86Z" fill="#7c1f33"/><path d="M122 50V36" stroke="#dfe7ee" stroke-width="5"/><circle cx="122" cy="33" r="7" fill="#ffd45e"/><circle cx="170" cy="44" r="6" fill="#58c7f5"/><circle cx="192" cy="46" r="6" fill="#7fe39a"/><path d="M134 88H186V126H134Z" fill="#7c1f33"/>`}
const pets:Record<RoomDesign["pet"],string>={ingen:'',
katt:`<ellipse cx="48" cy="112" rx="46" ry="8" opacity=".35"/><path d="M74 100Q108 96 98 62" fill="none" stroke="#3b4350" stroke-width="10" stroke-linecap="round"/><path d="M20 110Q14 52 46 48 80 52 76 110Z" fill="#59657a"/><path d="M36 110Q34 74 46 70 60 74 58 110Z" fill="#eef2f6"/><path d="M18 8L34 18H58L74 8 76 40Q74 62 46 62 18 62 16 40Z" fill="#59657a"/><circle cx="34" cy="36" r="5" fill="#ffe071"/><circle cx="58" cy="36" r="5" fill="#ffe071"/><path d="M34 32v8M58 32v8" stroke="${INK}" stroke-width="3"/><path d="M42 46H50L46 51Z" fill="#f3a0a8"/>`,
hund:`<ellipse cx="50" cy="112" rx="48" ry="8" opacity=".35"/><path d="M76 92Q104 84 98 62" fill="none" stroke="#b97a43" stroke-width="10" stroke-linecap="round"/><path d="M20 110Q14 56 48 52 84 56 80 110Z" fill="#cf8e52"/><path d="M36 110Q36 76 48 74 62 76 60 110Z" fill="#fff3e0"/><path d="M20 14H76V42Q72 64 48 64T20 42Z" fill="#cf8e52"/><path d="M20 12Q2 14 6 48 18 50 24 30ZM76 12Q94 14 90 48 78 50 72 30Z" fill="#8a552c"/><ellipse cx="48" cy="48" rx="16" ry="13" fill="#fff3e0"/><circle cx="36" cy="30" r="4" fill="${INK}"/><circle cx="60" cy="30" r="4" fill="${INK}"/><ellipse cx="48" cy="42" rx="6" ry="4" fill="${INK}"/><path d="M44 54h8v9q-4 5-8 0Z" fill="#f07c88"/>`,
papegoye:`<ellipse cx="48" cy="112" rx="32" ry="7" opacity=".35"/><path d="M48 108V74M24 76H74M30 110H66" stroke="#8d6238" stroke-width="7" stroke-linecap="round"/><path d="M44 62L36 106 52 98 56 64Z" fill="#2a78c9"/><path d="M28 34Q26 2 50 2T72 34Q72 74 48 76 28 74 28 34Z" fill="#e23f4f"/><path d="M28 36Q18 60 38 74 48 60 42 38Z" fill="#ffcf4a"/><path d="M28 46Q20 62 38 74 44 66 42 54Z" fill="#2a78c9"/><circle cx="56" cy="20" r="8" fill="#fff"/><circle cx="58" cy="20" r="4" fill="${INK}"/><path d="M66 18Q86 20 76 38 72 30 64 32Z" fill="#2c3440"/>`}
/** Møbler og dyr får skyggen fra papirkanten, så den tegnede bakkeskyggen tas bort. */
const flat=(s:string)=>s.replace(/<ellipse[^>]*opacity="\.(35|4)"\/>/g,"")

export type SceneRoom={
  name:string
  trophies:{shape:TrophyShape;place:number}[]
  /** Vimpelen fra rommet som tapte siste duell. */
  pennant?:{name:string;color:RoomDesign["color"];symbol:RoomDesign["symbol"]}|null
}
export const SCENE={width:1000,height:560}
export const SHELF_ROOM=9

/** Klubbrommet. `changed` er feltene som nettopp ble byttet; de vendes som et papirark. */
export function scene(room:SceneRoom,d:RoomDesign,changed:readonly (keyof RoomDesign)[]=[]){
  const c=COLORS[d.color][1]
  const flip=(...k:(keyof RoomDesign)[])=>k.some(x=>changed.includes(x))?"flip":""
  const wall={
    malt:()=>"",
    stripe:()=>seq(13,i=>`<path d="M${i*80} 0h40v400h-40Z" fill="#fff" opacity=".06"/>`),
    mur:()=>`<path d="${seq(14,y=>`M0 ${y*29}H1000${seq(14,x=>`M${x*76+(y%2)*38} ${y*29}v29`)}`)}" stroke="#000" opacity=".22" stroke-width="3"/>`,
    panel:()=>`<path d="M0 250H1000V400H0Z" fill="#7a4f2c"/><path d="M0 246H1000V258H0Z" fill="#a5733f"/>${seq(17,i=>`<path d="M${i*62} 258V400" stroke="#553418" stroke-width="3"/>`)}`,
  }[d.wall]()
  const rx=(i:number,y:number)=>500+(i-10)*(70+(y-400)*.45)
  const floor={
    parkett:()=>`<path d="M0 400H1000V560H0Z" fill="#9b6a3e"/>${seq(21,i=>`<path d="M${i*50} 400L${(i-10)*86+500} 560" stroke="#6f4726" stroke-width="3"/>`)}<path d="M0 440H1000M0 494H1000" stroke="#6f4726" stroke-width="2" opacity=".6"/>`,
    gress:()=>`<path d="M0 400H1000V560H0Z" fill="#2f8a4c"/>${seq(10,i=>`<path d="M${rx(i*2,400)} 400H${rx(i*2+1,400)}L${rx(i*2+1,560)} 560H${rx(i*2,560)}Z" fill="#3a9c5a"/>`)}<path d="M500 400V560" stroke="#fff" stroke-width="5" opacity=".6"/><ellipse cx="500" cy="480" rx="170" ry="40" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>`,
    rute:()=>`<path d="M0 400H1000V560H0Z" fill="#c9d2da"/>${[[400,436,0],[436,486,1],[486,560,0]].map(([a,b,o])=>seq(20,i=>i%2===o?"":`<path d="M${rx(i,a)} ${a}H${rx(i+1,a)}L${rx(i+1,b)} ${b}H${rx(i,b)}Z" fill="#29333f"/>`)).join("")}`,
  }[d.floor]()
  const extra={
    ingen:()=>"",
    vimpler:()=>`<path d="M0 18Q250 74 500 22Q750 74 1000 18" fill="none" stroke="#e8edf2" stroke-width="3"/>${seq(20,i=>{
      const u=((i+.5)/10)%1,a=i<10?18:22,b=i<10?22:18,y=(1-u)*(1-u)*a+2*u*(1-u)*74+u*u*b,x=i*50+25
      return `<path d="M${x-15} ${y}H${x+15}L${x} ${y+30}Z" fill="${[tone(c,1.3),"#f4f0e2","#f3c04a"][i%3]}"/>`})}`,
    neon:()=>'<g fill="none" stroke="#ff79c6" stroke-width="5" stroke-linecap="round"><path d="M420 70q-22 48 0 96M580 70q22 48 0 96"/><path d="M398 60q-30 58 0 116M602 60q30 58 0 116" stroke="#6fe3ff"/></g>',
    konfetti:()=>seq(46,i=>`<path transform="translate(${(i*137)%1000} ${(i*83)%380}) rotate(${i*47})" d="M0 0h11v6H0Z" fill="${["#f3c04a","#fff0b5","#d8932c"][i%3]}"/>`),
  }[d.extra]()
  const shown=d.badges, cabinet=room.trophies.slice(0,SHELF_ROOM), motto=d.motto.trim()
  const nameSize=Math.min(27,Math.round(560/Math.max(1,room.name.length)))
  const pennant=room.pennant
  const label=[`Klubbrommet til ${room.name}`,`${shown.length} merker på veggen`,`${room.trophies.length} pokaler`,
    FURNITURE[d.furniture].toLowerCase(),d.pet==="ingen"?"":PETS[d.pet].toLowerCase(),pennant?`vimpelen til ${pennant.name}`:""].filter(Boolean).join(", ")
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 560" role="img" aria-label="${esc(label)}" font-family="'Public Sans',sans-serif"><defs>
<linearGradient id="rp-sky" x2="0" y2="1"><stop stop-color="#15294a"/><stop offset="1" stop-color="#5b6fa5"/></linearGradient>
<radialGradient id="rp-lamp" cx=".5" cy="0" r=".9"><stop stop-color="#ffe9b8" stop-opacity=".28"/><stop offset="1" stop-color="#ffe9b8" stop-opacity="0"/></radialGradient>
${paper("rp-cut",1.5,4,3,4,9,11)}${paper("rp-cut2",.9,1.9,1.5,2,4,5)}
<filter id="rp-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .5" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .16 0 0 0 0 .13 0 0 0 0 .25 0 0 0 1.3 -.55"/></filter>
${[1,2,3].map(p=>metal("rp-m"+p,p)).join("")}</defs>
<path d="M0 0H1000V400H0Z" fill="${c}"/>${wall}<path d="M0 0H1000V400H0Z" fill="url(#rp-lamp)"/><path d="M0 0H1000V400H0Z" filter="url(#rp-grain)" opacity=".3"/>
<path d="M0 380H1000V400H0Z" fill="#2a2440" opacity=".25"/><path d="M0 392L70 389 160 393 270 388 390 392 520 389 640 393 760 388 880 392 1000 389V404H0Z" fill="#fffdf6"/>${floor}<path d="M0 540H1000V560H0Z" fill="#c99a62"/><path d="M0 540H1000" stroke="#fffdf6" stroke-width="5"/><path d="${seq(50,i=>`M${i*20} 558L${i*20+10} 545 ${i*20+20} 558`)}" fill="none" stroke="#8f6534" stroke-width="3"/>
<g transform="translate(52 88) rotate(-1.5 115 80)"><path filter="url(#rp-cut)" d="M-10-10H240V170H-10Z" fill="#f2c879"/><g class="${flip("view")}"><svg width="230" height="160" viewBox="0 0 230 160">${views[d.view]}</svg></g><path d="M0 0H230V160H0Z" fill="none" stroke="#2a2440" stroke-width="3"/><path d="M115 0V160M0 80H230" stroke="#2a2440" stroke-width="11"/><path d="M115 0V160M0 80H230" stroke="#f2c879" stroke-width="6"/></g>
<g ${d.extra==="konfetti"?"":'filter="url(#rp-cut2)"'}><g class="${flip("extra")}">${extra}</g></g>
<path d="M462 78L500 24 538 78" fill="none" stroke="#2a2440" stroke-width="3"/><circle cx="500" cy="24" r="6" fill="#e94b4b" stroke="#2a2440" stroke-width="2"/><g transform="translate(500 128) rotate(2)"><g class="${flip("shape","symbol")}"><g filter="url(#rp-cut)">${crest(d.shape,d.symbol,c,"rp-crest")}</g></g></g>
${pennant?`<g transform="translate(364 118) rotate(-5)"><path d="M-30-50H30" stroke="#2a2440" stroke-width="3"/><circle cx="0" cy="-54" r="5" fill="#e94b4b" stroke="#2a2440" stroke-width="2"/><g transform="scale(.56)" filter="url(#rp-cut)">${crest("vimpel",pennant.symbol,COLORS[pennant.color][1],"rp-pennant")}</g></g>`:""}
<g transform="translate(500 238) rotate(-1.2)" filter="url(#rp-cut)"><path d="M-178-24H178V36H-178Z" fill="#f4efe1"/><text text-anchor="middle" y="${motto?4:15}" font-size="${nameSize}" font-weight="800" fill="${INK}">${esc(room.name)}</text>${motto?`<text text-anchor="middle" y="26" font-size="15" font-weight="600" fill="#4b5563">${esc(motto)}</text>`:""}</g>
<g transform="translate(342 296) rotate(.8)"><g filter="url(#rp-cut)"><path d="M0 0H316V88H0Z" fill="#5c3a20"/><path d="M8 8H308V80H8Z" fill="#e0b57c"/></g>${shown.map((k,i)=>`<g transform="translate(${161-shown.length*37+i*74} 12) scale(.64) rotate(${i%2?4:-4} 50 48)"><g class="${flip("badges")}">${badgeArt(k)}</g></g>`).join("")}${shown.length?"":'<text x="158" y="50" text-anchor="middle" font-size="16" font-weight="600" fill="#4a2f16">Plass til fire merker</text>'}</g>
<g transform="translate(722 64)"><path filter="url(#rp-cut)" d="M-8 0L10-16H226L244 0V10H236V374H0V10H-8Z" fill="#b5713b"/><path d="M12 14H224V350H12Z" fill="#3b3262" stroke="#2a2440" stroke-width="3"/><path d="M12 12H224V350H12Z" fill="url(#rp-lamp)"/>${[0,1,2].map(i=>`<path d="M12 ${116+i*113}H224V${124+i*113}H12Z" fill="#e0a566" stroke="#2a2440" stroke-width="2"/>`).join("")}${cabinet.length?`<g filter="url(#rp-cut2)">${cabinet.map((t,i)=>{
    const row=Math.floor(i/3),n=Math.min(3,cabinet.length-row*3)
    return `<g transform="translate(${118-n*34+(i%3)*68} ${38+row*113}) scale(.56)">${trophyArt(t.shape,t.place,"rp-m"+t.place)}</g>`}).join("")}</g>`:""}<path d="M30 14H84L44 350H12V200Z" fill="#fff" opacity=".07"/></g>
<g transform="translate(${d.furniture==="arkade"?10:34} 372)"><g class="${flip("furniture")}"><g filter="url(#rp-cut)">${flat(furniture[d.furniture](c))}</g></g></g>
${d.pet==="ingen"?"":`<g transform="translate(540 412) scale(1.08)"><g class="${flip("pet")}"><g filter="url(#rp-cut)">${flat(pets[d.pet])}</g></g></g>`}</svg>`
}
