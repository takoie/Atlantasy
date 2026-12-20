<script>
  import {onMount} from 'svelte'
  import {Download, X, Palette, ArrowRight} from 'lucide-svelte'

  const files = import.meta.glob('./logos/*.svg',{eager:true, query:'?raw', import:'default'})
  const options = [
    ['Opprykk','En A med fart fremover. De tre feltene spiller på pallen.','#abf578'],
    ['Akademiet','Fotballen over en åpen bok, samlet i et klubbskjold.','#79bbff'],
    ['Langskudd','En ball i fart med gule fartsstriper.','#ffb536'],
    ['Midtsirkelen','En fotballbane sett ovenfra, tegnet med få linjer.','#5fe7dd'],
    ['Ugla','En våken skolemaskot med blikk for neste trekk.','#bba0ff'],
    ['Pokalen','En A i vinnerpokalen for kampen mellom rommene.','#ff7869']
  ].map(([name,text,color],i)=>{
    const number='0'+(i+1)
    const svg=files['./logos/'+number+'.svg']
    const tile=svg.replace(/<svg[^>]+>/, start=>start+
      '<rect width="96" height="96" rx="21" fill="#101827"/><g transform="translate(7.2 7.2) scale(.85)">'
    ).replace('</svg>','</g></svg>')
    const url=data=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data)
    return {name,text,color,number,mark:url(svg),icon:url(tile)}
  })

  let chosen=$state(0)
  let logo=$derived(options[chosen])
  let picker
  let error=$state('')
  onMount(()=>{
    try {
      const index=Number(localStorage.getItem('atlantasy-logo-preview')??-1)
      if(options[index])chosen=index
    }catch{}
    picker.showModal()
  })
  function select(i){
    chosen=i
    try{ localStorage.setItem('atlantasy-logo-preview',String(i)) }catch{}
    picker.close()
  }

  // One PNG per Windows display size, packed into a multi-resolution ICO.
  async function downloadIcon(item){
    error=''
    try {
      const source=new Image()
      source.src=item.icon
      await source.decode()
      const sizes=[16,20,24,32,40,48,64,128,256]
      const header=new DataView(new ArrayBuffer(6+16*sizes.length))
      header.setUint16(2,1,true)
      header.setUint16(4,sizes.length,true)
      const parts=[header]
      let offset=header.byteLength
      for(const [i,size] of sizes.entries()){
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=size
        canvas.getContext('2d').drawImage(source,0,0,size,size)
        const encoded=canvas.toDataURL('image/png').split(',')[1]
        const png=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
        const pos=6+16*i
        header.setUint8(pos,size%256)
        header.setUint8(pos+1,size%256)
        header.setUint16(pos+4,1,true)
        header.setUint16(pos+6,32,true)
        header.setUint32(pos+8,png.byteLength,true)
        header.setUint32(pos+12,offset,true)
        offset+=png.byteLength
        parts.push(png)
      }
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob(parts,{type:'image/x-icon'}))
      link.download='Atlantasy-'+item.number+'.ico'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),10000)
    }catch{error='Ikonet kunne ikke lagres. Prøv å laste ned SVG-filen.'}
  }
</script>

<svelte:head><link rel="icon" href={logo.icon}/></svelte:head>
<button class="wordmark" title="Bytt logo" onclick={()=>picker.showModal()}>
  <img src={logo.mark} alt="" width="38" height="38"/>Atlantasy
  <span style:color={logo.color}>FPL</span>
</button>
<button class="choose" onclick={()=>picker.showModal()}><Palette size={15}/>Bytt logo · {logo.number}</button>

<dialog bind:this={picker} aria-labelledby="logo-title">
  <div class="intro">
    <div>
      <h2 id="logo-title">Velg logo for Atlantasy</h2>
      <p>Prøv en logo i toppfeltet. De små ikonene viser 32 og 16 piksler.</p>
    </div>
    <button aria-label="Lukk logovelger" onclick={()=>picker.close()}><X size={20}/></button>
  </div>
  <div class="gallery">
    {#each options as item,i}
      <article style:--tone={item.color} class:current={i===chosen}>
        <button class="idea" aria-label={'Prøv '+item.name} onclick={()=>select(i)}>
          <div class="art">
            <span>{item.number}</span>
            <img class="symbol" src={item.mark} alt="" width="100" height="100"/>
            <div class="sizes">
              <img src={item.icon} alt="" width="32" height="32"/>
              <img src={item.icon} alt="" width="16" height="16"/>
            </div>
          </div>
          <div class="copy">
            <h3>{item.name}<ArrowRight size={18}/></h3>
            <p>{item.text}</p>
          </div>
        </button>
        <div class="downloads">
          <a href={item.mark} download={'Atlantasy-'+item.number+'.svg'}><Download size={13}/>SVG</a>
          <button onclick={()=>downloadIcon(item)}><Download size={13}/>Windows-ikon</button>
        </div>
      </article>
    {/each}
  </div>
  {#if error}<p role="alert">{error}</p>{/if}
</dialog>

<style>
  .wordmark,.choose,.sizes,.intro,h3,.downloads,.downloads a,.downloads button{display:flex;align-items:center}
  .wordmark{font-size:22px;font-weight:800;letter-spacing:-1px;gap:9px}
  .wordmark span{font-size:11px;letter-spacing:.8px}
  .choose{color:#d2dfef;font-size:12px;gap:7px;border-radius:8px;padding:7px 11px;background:#253344;font-weight:600}
  .choose:hover,.intro button:hover{background:#35475d}
  dialog{margin:auto;width:min(1060px,97vw);max-height:96dvh;background:#101720;color:#f6f9ff;border-radius:20px;border:1px solid #324050;box-shadow:0 24px 90px #0008;padding:clamp(15px,2vw,28px);overflow:auto}
  dialog::backdrop{background:#050912cf;backdrop-filter:blur(9px)}
  .intro,h3{justify-content:space-between}
  .intro{gap:12px;margin-bottom:18px}
  .intro button{padding:9px;border-radius:9px;background:#202b39}
  h2{font-size:25px;letter-spacing:-.85px;font-weight:800}
  p{font-size:13px;color:#adbed1;margin-top:4px;line-height:1.5}
  .gallery{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  article{border:1px solid #2d3c4f;background:#192330;border-radius:14px;overflow:hidden}
  article.current{border-color:var(--tone)}
  article:hover{border-color:var(--tone)}
  .idea{width:100%;text-align:left}
  .art{position:relative;display:grid;place-items:center;height:clamp(96px,17vh,175px);background:radial-gradient(ellipse at 50% 100%,color-mix(in srgb,var(--tone) 10%,#111924),#101720)}
  .art span{position:absolute;left:15px;top:13px;font-size:12px;font-weight:700;color:var(--tone)}
  .symbol{width:clamp(78px,13vh,135px);transition:transform .2s}
  .idea:hover .symbol{transform:scale(1.06)}
  .sizes{position:absolute;bottom:11px;right:12px;gap:7px;align-items:end}
  .copy{padding:13px 16px 10px}
  h3{font-size:17px;font-weight:700;letter-spacing:-.4px;color:var(--tone)}
  .copy p{min-height:3em}
  .downloads{gap:19px;margin:0 16px;padding:11px 0;border-top:1px solid #304053}
  .downloads a,.downloads button{gap:6px;font-size:12px;color:#b7c8dc}
  .downloads a:hover,.downloads button:hover{color:var(--tone)}
  @media(max-width:850px){.gallery{grid-template-columns:repeat(2,1fr)}}
  @media(max-width:570px){.gallery{grid-template-columns:1fr}.wordmark{font-size:17px}.wordmark span{display:none}.choose{margin-left:auto}.intro{align-items:start}}
</style>
