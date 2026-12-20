/// <reference types="vite/client" />
import font from "@fontsource/public-sans/files/public-sans-latin-800-normal.woff2?inline"
import {SCENE} from "./art"

/** Tegner klubbrommet som et PNG-bilde. Skriften legges ved, for svg-bilder ser ikke appens fonter. */
export async function scenePng(svg:string):Promise<Blob>{
  const width=SCENE.width*2,height=SCENE.height*2
  const face=`<style>@font-face{font-family:'Public Sans';src:url(${font}) format('woff2');font-weight:100 900}</style>`
  const source=svg.replace("<svg ",`<svg width="${width}" height="${height}" `).replace("<defs>","<defs>"+face)
  const url=URL.createObjectURL(new Blob([source],{type:"image/svg+xml"}))
  try{
    const image=new Image(width,height)
    image.src=url
    await image.decode()
    const canvas=document.createElement("canvas")
    canvas.width=width
    canvas.height=height
    canvas.getContext("2d")!.drawImage(image,0,0,width,height)
    return await new Promise((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error("Bildet ble tomt.")),"image/png"))
  }finally{URL.revokeObjectURL(url)}
}

export function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob)
  const link=document.createElement("a")
  link.href=url
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),10_000)
}
