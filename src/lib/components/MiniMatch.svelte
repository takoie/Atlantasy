<script lang="ts">
  import { onMount } from "svelte";

  // Anchors in pitch coordinates, mirrored for the second 4-3-3.
  const shape = [[21,61],[50,21],[46,48],[46,74],[50,101],[79,33],[87,61],[79,89],[119,20],[128,61],[119,102]];
  const players = [1,-1].flatMap(side=>shape.map(([x,y],i)=>({
    x:side===1?x:200-x, y, side, keeper:i===0, phase:Math.random()*Math.PI*2
  })));
  let svg: SVGSVGElement;
  let dots=$state.raw(players.map(({x,y})=>({x,y})));
  let ball=$state.raw({x:92,y:61});
  let owner=6, target=6, start=0, duration=1.4;

  function play(t:number){
    if(t-start>=duration){
      owner=target;
      const from=players[owner];
      const intercept=Math.random()<.24;
      const choices=players.map((p,id)=>{
        const distance=Math.hypot(p.x-from.x,p.y-from.y);
        const forward=(p.x-from.x)*from.side;
        const allowed=id!==owner && (p.side!==from.side)===intercept && distance<95;
        const weight=allowed ? (forward>0?1.6:1)*(p.keeper ? .18 : 1)/(18+distance) : 0;
        return {id,score:Math.random()*weight};
      });
      target=choices.reduce((a,b)=>a.score>b.score?a:b).id;
      start=t;
      duration=1.7+Math.random()*1.8;
    }
    const progress=Math.min(1,(t-start)/duration);
    const pass=Math.min(1,Math.max(0,(progress-.38)/.62));
    const mix=(a:number,b:number)=>a+(b-a)*pass;
    const next=players.map((p,i)=>{
      const follow=p.keeper ? .06 : .16;
      const drift=p.keeper?1.4:6;
      const phase=p.phase+t*(.49+i*.013);
      return {
        x:p.x+(ball.x-p.x)*follow+drift*Math.sin(phase),
        y:p.y+(ball.y-p.y)*follow+6*Math.cos(phase*1.27)
      };
    });
    // Lead the receiver by a few units so the ball remains visible at their feet.
    ball={x:mix(next[owner].x+players[owner].side*4,next[target].x+players[target].side*4),
          y:mix(next[owner].y,next[target].y)-3*Math.sin(pass*Math.PI)};
    dots=next;
  }

  onMount(()=>{
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0, last=0, time=0, visible=false;
    function update(now:number){
      if(now-last>=50){
        time+=Math.min(100,now-last)/1000;
        play(time);
        last=now;
      }
      frame=requestAnimationFrame(update);
    }
    function resume(){
      cancelAnimationFrame(frame);
      if(visible && !motion.matches)frame=requestAnimationFrame(update);
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()});
    observer.observe(svg);
    motion.addEventListener("change",resume);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();motion.removeEventListener("change",resume)};
  });
</script>

<svg bind:this={svg} class="pitch" viewBox="-9 -34 218 190" aria-hidden="true" fill="none">
  <g transform="rotate(-28 100 61)">
    <g stroke="currentColor" stroke-width="1.2" opacity=".29">
      <rect x="13" y="6" width="174" height="110" rx="2"/>
      <path d="M100 6v110M13 27h29v68H13m174 0h-29V27h29M13 45h11v32H13m174 0h-11V45h11M42 49q12 12 0 24M158 49q-12 12 0 24"/>
      <circle cx="100" cy="61" r="18"/>
    </g>
    {#each dots as p,i}
      <circle cx={p.x} cy={p.y} r="2.65" opacity=".69" fill={players[i].side===1?'#acf390':'#8ec4fb'}/>
    {/each}
    <circle cx={ball.x} cy={ball.y} r="2.45" fill="#fff" stroke="#102a29" stroke-width=".8"/>
  </g>
</svg>
