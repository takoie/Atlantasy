export type Theme = "green" | "blue" | "light";

const key = "atlantasy.palette";
const defaultTheme: Theme = "blue";

/** Lokal kopi av valget, så riktig tema vises før profilen er hentet. Valget på brukeren gjelder. */
export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "green" || saved === "blue" || saved === "light") return saved;
  } catch { /* Uten lagring brukes standardtemaet. */ }
  return defaultTheme;
}

export function saveTheme(theme: Theme) {
  try { localStorage.setItem(key, theme); } catch { /* Tilgjengelig i denne økten. */ }
}
