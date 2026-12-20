<script lang="ts">
  import type {BadgeKey} from "../../../../convex/roomDesign"
  import {badgeArt} from "$lib/room/art"
  let {badge}:{badge:BadgeKey}=$props()
</script>

<svg viewBox="-8 -10 120 120" aria-hidden="true">{@html badgeArt(badge)}</svg>

<style>svg{display:block;width:100%;height:auto;overflow:visible}</style>
