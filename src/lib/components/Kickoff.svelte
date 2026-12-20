<script lang="ts">
  import {onMount} from 'svelte'
  import {readTheme} from '$lib/palette'
  let {variant=1, done=()=>{}, demo=false}: {variant?:number; done?:()=>void; demo?:boolean}=$props()
  let t=$state(0)
  let still=$state(false)
  const clamp=(x:number)=>Math.min(1,Math.max(0,x))
  const ramp=(a:number,b:number)=>clamp((t-a)/(b-a))
  const ease=(v:number)=>v*v*(3-2*v)
  const out=(v:number)=>1-(1-v)**3
  // Oppstarten kjører før temaene er lastet, så den setter fargene selv (samme som --logo i themes.css).
  const blue=readTheme()==="blue"
  const brand=blue?"#7dbdff":"#abf578"
  const white="#edfff0"
  const ink="#101827"
  // The sole meets the ball at 660 ms. The shin then settles on the A's left diagonal.
  let swing=$derived(16+32*ease(ramp(70,420))-48*ramp(420,660)**2-32*out(ramp(660,890))+60.4*ease(ramp(890,1350)))
  let flight=$derived(ramp(660,1430))
  let settle=$derived(ease(ramp(940,1360)))
  let reveal=$derived(ease(ramp(variant===2?1290:1120,1580)))
  let impact=$derived(ramp(660,960))
  let title=$derived(out(ramp(1460,1890)))
  function path(u:number){
    if(variant===2) return [43*(1-u),16-44*u]
    if(variant===3) return [43+135*Math.sin(u*Math.PI*2)*(1-u*.55)-44*u,16-114*Math.sin(u*Math.PI)-15*u]
    return [43+240*u-270*u*u,16-265*u+199*u*u]
  }
  let ball=$derived(path(flight))
  let scale=$derived(variant===2 ? 1+18*flight**4 : 1-ease(ramp(1130,1430)))
  onMount(()=>{
    still=!demo && matchMedia('(prefers-reduced-motion: reduce)').matches
    let start=performance.now()
    let frame=0
    function step(now:number){
      t=still?2000:now-start
      if(now-start<(still?650:2320))frame=requestAnimationFrame(step)
      else done()
    }
    frame=requestAnimationFrame(step)
    return ()=>cancelAnimationFrame(frame)
  })
</script>

<div class="kickoff" class:blue class:night={variant===3}>
  <svg viewBox="-240 -146 480 292" role="img" aria-label="Atlantasy">
    {#if variant===3}
      <g stroke={brand} opacity={.15*(1-reveal)} fill="none" stroke-width=".8">
        <ellipse cx="0" cy="36" rx="155" ry="38"/><path d="M0 -8v92M-222 36h444"/>
      </g>
    {/if}
    <ellipse cx="20" cy="37" rx="112" ry="3" fill="#000" opacity={.28*(1-reveal)}/>
    {#if !still && t<1480}
      <g opacity={out(ramp(0,200))*(1-ease(ramp(1250,1360)))}>
        <g transform={'translate('+(-13+17.5*settle)+' '+(-68+2*settle)+') rotate('+swing+')'}>
          <path fill={brand} d="M-12 0H12L9 40L8 81H-8L-11 46Z"/>
          <g opacity={1-settle}>
            <path stroke={ink} stroke-width="3" d="M-12 6H12M-12 12H12"/>
            <path fill={blue?"#3d6796":"#497e4c"} d="M-10 30L-2 70L-8 79Z"/>
            <g transform={'translate(0 79) rotate('+(-8+18*ramp(510,780))+')'}>
              <path d="M-10 -5Q-2 0 8 -5L21 1L34 2Q41 3 40 11Q27 16 9 11L-11 12Q-14 3 -10 -5" fill={white}/>
              <path d="M-11 10H9Q25 14 40 8V13L35 14L34 18H30L29 15L22 15L21 18H17L16 14L1 13V17H-4L-5 13H-11Z" fill={brand}/>
              <path d="M8 1L12 -4M13 3L17 -2M18 4L22 0M-7 4L4 6" stroke={ink} stroke-width="2"/>
            </g>
          </g>
        </g>
      </g>
      {#if flight>0 && variant!==2}
        <polyline points={Array.from({length:40},(_,i)=>path(flight*i/39).join(',')).join(' ')}
          fill="none" stroke={brand} stroke-width={variant===3?2:4} stroke-linecap="round"
          stroke-dasharray={variant===3?'1 8':undefined} opacity={.54*(1-reveal)}/>
      {/if}
      <g transform="translate(30 14)" opacity={(1-impact)*Number(impact>0)}>
        {#each [-118,-91,-60,-31,27,58] as angle}
          <path transform={'rotate('+angle+')'} d={'M'+(6+impact*31)+' 0h'+(13-impact*9)} stroke={brand} stroke-width="2.6" stroke-linecap="round"/>
        {/each}
      </g>
      <g transform={'translate('+ball.join(' ')+') scale('+scale+') rotate('+(flight*(variant===2?216:455))+')'} opacity={out(ramp(0,160))*(1-ease(ramp(1270,1450)))}>
        <circle r="18" fill={white}/>
        <path fill={ink} d="M0-7L7-2L4 6H-4L-7-2Z"/>
        {#each [0,72,144,216,288] as angle}
          <path transform={'rotate('+angle+')'} d="M0-6V-13L-5-17Q0-18 5-17L0-13M-5-17L-14-8" fill={ink} stroke={ink} stroke-width="1"/>
        {/each}
      </g>
    {/if}
    <g transform={'translate(0 -28) scale('+(variant===2?1+.65*(1-reveal):1)+') translate(-48 -48)'}>
      <path opacity={variant===2?reveal:ease(ramp(1250,1360))} fill={brand} d="M3 84 43 10H62L22 84Z"/>
      <path opacity={reveal} transform={'translate('+(1-reveal)*30+' '+(-20*(1-reveal))+')'} fill={white} d="M49 48 61 26 91 84H70L61 65H40Z"/>
      <path opacity={reveal} transform={'translate(0 '+(1-reveal)*22+')'} fill={brand} d="m31 84 7-13h19l6 13Z"/>
    </g>
    <text x="0" y={56+title*-12} opacity={title} fill={white} text-anchor="middle" font-size="28" font-weight="800" letter-spacing="-1.1">Atlantasy</text>
  </svg>
</div>

<style>
  .kickoff{width:100%;height:100%;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at center,#172d31,#0c141e 68%)}
  .blue{background:radial-gradient(ellipse at center,#182c42,#0c141e 68%)}
  .night{background:radial-gradient(ellipse at center,#163b33,#081819 70%)}
  svg{width:min(100%,650px);max-height:100%;font-family:'Public Sans',sans-serif}
</style>
