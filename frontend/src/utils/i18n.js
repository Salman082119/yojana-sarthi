export const LANG_OPTIONS = [
  { value: "both", label: "Both" },
  { value: "hi", label: "हिन्दी" },
  { value: "en", label: "EN" },
];

export function t(lang, hi, en) {
  if (lang === "hi") return hi;
  if (lang === "en") return en;
  return `${hi} / ${en}`;
}

export function splitLabel(lang, bilingual) {
  if (!bilingual || !bilingual.includes(" / ")) return bilingual;
  const [hi, en] = bilingual.split(" / ");
  if (lang === "hi") return hi;
  if (lang === "en") return en;
  return bilingual;
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
