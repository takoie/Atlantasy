<script lang="ts">
  import { AlertCircle, Check, Upload, UserRound } from "lucide-svelte";
  import { useMutation } from "$lib/convex.svelte";
  import { api } from "../../../convex/_generated/api";
  import type { FunctionReturnType } from "convex/server";
  import { formatConvexError } from "$lib/utils/formatError";
  import { untrack } from "svelte";

  type Profile = NonNullable<FunctionReturnType<typeof api.rooms.getTeamProfile>>;
  let { profile, preview }: { profile: Profile; preview: boolean } = $props();

  const updateUserProfileMutation = useMutation(api.auth.updateUserProfile);
  const generateUploadUrlMutation = useMutation(api.auth.generateAvatarUploadUrl);
  const saveUploadedAvatarMutation = useMutation(api.auth.saveUploadedAvatar);
  let editUsername = $state(untrack(() => profile.user?.username || profile.managerName));
  let editAvatar = $state(untrack(() => profile.user?.avatar || ""));
  let isSavingProfile = $state(false);
  let isUploadingImage = $state(false);
  let editErrorMessage = $state("");
  let editSuccessMessage = $state("");
  let fileInputRef = $state<HTMLInputElement>();

  function reset(){
    editUsername = profile.user?.username || profile.managerName;
    editAvatar = profile.user?.avatar || "";
    editErrorMessage = "";
    editSuccessMessage = "";
  }
  // Premier League Logo Presets (2026/2027-sesongens 20 lag)
  const plClubPresets = [
    { name: "Arsenal", url: "https://resources.premierleague.com/premierleague/badges/70/t3.png" },
    { name: "Aston Villa", url: "https://resources.premierleague.com/premierleague/badges/70/t7.png" },
    { name: "Bournemouth", url: "https://resources.premierleague.com/premierleague/badges/70/t91.png" },
    { name: "Brentford", url: "https://resources.premierleague.com/premierleague/badges/70/t94.png" },
    { name: "Brighton & Hove Albion", url: "https://resources.premierleague.com/premierleague/badges/70/t36.png" },
    { name: "Chelsea", url: "https://resources.premierleague.com/premierleague/badges/70/t8.png" },
    { name: "Coventry City", url: "https://resources.premierleague.com/premierleague/badges/70/t9.png" },
    { name: "Crystal Palace", url: "https://resources.premierleague.com/premierleague/badges/70/t31.png" },
    { name: "Everton", url: "https://resources.premierleague.com/premierleague/badges/70/t11.png" },
    { name: "Fulham", url: "https://resources.premierleague.com/premierleague/badges/70/t54.png" },
    { name: "Hull City", url: "https://resources.premierleague.com/premierleague/badges/70/t88.png" },
    { name: "Ipswich Town", url: "https://resources.premierleague.com/premierleague/badges/70/t40.png" },
    { name: "Leeds United", url: "https://resources.premierleague.com/premierleague/badges/70/t2.png" },
    { name: "Liverpool", url: "https://resources.premierleague.com/premierleague/badges/70/t14.png" },
    { name: "Manchester City", url: "https://resources.premierleague.com/premierleague/badges/70/t43.png" },
    { name: "Manchester United", url: "https://resources.premierleague.com/premierleague/badges/70/t1.png" },
    { name: "Newcastle United", url: "https://resources.premierleague.com/premierleague/badges/70/t4.png" },
    { name: "Nottingham Forest", url: "https://resources.premierleague.com/premierleague/badges/70/t17.png" },
    { name: "Sunderland", url: "https://resources.premierleague.com/premierleague/badges/70/t56.png" },
    { name: "Tottenham Hotspur", url: "https://resources.premierleague.com/premierleague/badges/70/t6.png" },
  ];

  // Fotball & Sport Avatar Presets
  const footballIconPresets = [
    { name: "Mester", url: "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Champion" },
    { name: "Captain", url: "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Captain" },
    { name: "Keeper", url: "https://api.dicebear.com/7.x/bottts/svg?seed=Goalkeeper" },
    { name: "Taktiker", url: "https://api.dicebear.com/7.x/bottts/svg?seed=Tactician" },
    { name: "Dommer", url: "https://api.dicebear.com/7.x/fun-emoji/svg?seed=Referee" },
    { name: "Gullsko", url: "https://api.dicebear.com/7.x/identicon/svg?seed=GoldenBoot" },
  ];

  async function handleSaveProfile() {
    if (preview || !profile.user?._id) return;
    if (!editUsername.trim()) {
      editErrorMessage = "Visningsnavn kan ikke være tomt.";
      return;
    }

    isSavingProfile = true;
    editErrorMessage = "";
    editSuccessMessage = "";

    try {
      await updateUserProfileMutation.mutate({
        userId: profile.user._id,
        username: editUsername.trim(),
        avatar: editAvatar || undefined,
      });

      editSuccessMessage = "Profil oppdatert!";

    } catch (err: any) {
      editErrorMessage = formatConvexError(err, "Kunne ikke oppdatere profil.");
    } finally {
      isSavingProfile = false;
    }
  }

  // Last opp egendefinert bilde direkte til Convex Storage
  async function handleImageUpload(e: Event) {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (preview || !file || !profile?.user?._id) return;

    if (file.size > 5 * 1024 * 1024) {
      editErrorMessage = "Bildet er for stort. Maks filstørrelse er 5 MB.";
      return;
    }

    isUploadingImage = true;
    editErrorMessage = "";

    try {
      // 1. Hent sikker upload-URL fra Convex
      const postUrl = await generateUploadUrlMutation.mutate({});

      // 2. Last opp binærfilen til Convex Storage
      const res = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });

      if (!res.ok) throw new Error("Kunne ikke laste opp bildet.");
      const { storageId } = await res.json();

      // 3. Lagre storageId på brukeren
      const avatarUrl = await saveUploadedAvatarMutation.mutate({
        userId: profile.user._id,
        storageId,
      });

      if (avatarUrl) {
        editAvatar = avatarUrl;
        editSuccessMessage = "Avatar oppdatert.";
        setTimeout(() => {
          editSuccessMessage = "";
        }, 3000);
      }
    } catch (err: any) {
      editErrorMessage = formatConvexError(err, "Kunne ikke laste opp bilde.");
    } finally {
      isUploadingImage = false;
    }
  }

</script>

{#if preview}<p class="notice">Forhåndsvisning · Du kan prøve navn og avatar her. Endringer lagres bare i appen.</p>{/if}
<fieldset disabled={isSavingProfile || isUploadingImage}>
  <div class="account-info">
    <div class="portrait">
      {#if editAvatar}<img src={editAvatar} alt="Valgt avatar"/>
      {:else}<UserRound size={36}/>{/if}
    </div>
    <label for="edit-profile-username">Visningsnavn</label>
    <input id="edit-profile-username" type="text" bind:value={editUsername} autocomplete="off"/>
    <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" bind:this={fileInputRef} onchange={handleImageUpload} hidden/>
    <button class="upload" disabled={preview} onclick={()=>fileInputRef?.click()}>
      <Upload size={16}/>{isUploadingImage?"Laster opp …":"Last opp eget bilde"}
    </button>
    <small>Maks 5 MB. Opplastede bilder blir synlige i ligaen med én gang.</small>
  </div>
  <div>
    <h3>Klubbmerker</h3>
    <div class="gallery">
      {#each plClubPresets as item}
        <button aria-pressed={item.url===editAvatar} title={item.name} onclick={()=>editAvatar=item.url}><img src={item.url} alt={item.name}/></button>
      {/each}
    </div>
    <h3>Fotballfigurer</h3>
    <div class="gallery">
      {#each footballIconPresets as item}
        <button aria-pressed={item.url===editAvatar} title={item.name} onclick={()=>editAvatar=item.url}><img src={item.url} alt={item.name}/></button>
      {/each}
    </div>
  </div>
  <footer>
    {#if editErrorMessage}<p role="alert"><AlertCircle size={16}/>{editErrorMessage}</p>
    {:else if editSuccessMessage}<p role="status">{editSuccessMessage}</p>{/if}
    <button onclick={reset}>Tilbakestill</button>
    <button class="save" disabled={preview} onclick={handleSaveProfile}><Check size={16}/>{isSavingProfile?"Lagrer …":"Lagre profil"}</button>
  </footer>
</fieldset>

<style>
  fieldset{min-width:0;display:grid;grid-template-columns:minmax(215px,30%) 1fr;gap:24px 5%;padding:20px 0;font-size:13px}
  h3,label{display:block;margin-bottom:10px;font-weight:700}
  .portrait{display:grid;place-items:center;background:var(--wash);border-radius:24px;width:84px;height:84px;margin-bottom:20px;color:var(--link)}
  .portrait img{width:68px;height:68px;object-fit:contain}
  input[type=text]{width:100%;padding:11px 13px;border-radius:12px;border:1px solid var(--edge);background:var(--inset-bg)}
  button,footer,p{display:flex;align-items:center;gap:8px}
  button{padding:10px 14px;justify-content:center;background:var(--hairline-soft);border-radius:12px;font-weight:650}
  button:hover{background:var(--hairline)}
  .upload{width:100%;margin:16px 0 8px}
  small,.notice{color:var(--muted);font-size:12px}
  .gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(47px,1fr));gap:7px;margin-bottom:16px}
  .gallery button{padding:8px}
  .gallery img{width:29px;height:29px;object-fit:contain}
  .gallery [aria-pressed=true]{background:var(--wash);box-shadow:inset 0 0 0 1px var(--accent)}
  footer{grid-column:1/-1;justify-content:flex-end;flex-wrap:wrap}
  footer p{margin-right:auto;color:var(--link)}
  [role=alert]{color:var(--negative)}
  .save{background:var(--accent);color:#112719}
  .save:hover{background:var(--link)}
  @container(max-width:640px){fieldset{grid-template-columns:1fr}}
</style>
