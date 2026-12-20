<script lang="ts">
  import {metal,paper,trophyArt,type TrophyShape} from "$lib/room/art"
  let {shape,place}:{shape:TrophyShape;place:1|2|3}=$props()
  const id=$props.id()
  let art=$derived(`<defs>${metal(id+"m",place)}${paper(id+"p",.9,2.1,1.5,2,4,5)}</defs><g filter="url(#${id}p)">${trophyArt(shape,place,id+"m")}</g>`)
</script>

<svg viewBox="-4 -4 132 152" aria-hidden="true">{@html art}</svg>

<style>svg{display:block;width:100%;height:100%;overflow:visible}</style>
