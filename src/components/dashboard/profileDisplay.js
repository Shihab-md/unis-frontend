import { useSyncExternalStore } from "react";

// Match the existing lg breakpoint. Mount just one profile, including its photo.
const desktop = typeof window === "undefined" ? null : window.matchMedia?.("(min-width: 1024px)");
function subscribe(notify) {
  if (!desktop) return () => {};
  if (desktop.addEventListener) {
    desktop.addEventListener("change", notify);
    return () => desktop.removeEventListener("change", notify);
  }
  desktop.addListener(notify);
  return () => desktop.removeListener(notify);
}
export function useDesktopProfile() {
  return useSyncExternalStore(subscribe, () => !!desktop?.matches, () => false);
}

// These labels aren't in the shared dictionary. Keep them local to profile views.
const additions = {
  en: ["Identification Mark", "Relationship", "Occupation", "Organization"],
  ta: ["அடையாளக் குறி", "உறவு", "தொழில்", "அமைப்பு"],
  ar: ["علامة مميزة", "صلة القرابة", "المهنة", "المؤسسة"],
  ur: ["شناختی نشان", "رشتہ", "پیشہ", "ادارہ"],
  ml: ["തിരിച്ചറിയൽ അടയാളം", "ബന്ധം", "തൊഴിൽ", "സ്ഥാപനം"],
  kn: ["ಗುರುತಿನ ಚಿಹ್ನೆ", "ಸಂಬಂಧ", "ಉದ್ಯೋಗ", "ಸಂಸ್ಥೆ"],
  te: ["గుర్తింపు చిహ్నం", "సంబంధం", "వృత్తి", "సంస్థ"],
};
export function profileLabel(key, language, tr) {
  const index = additions.en.indexOf(key);
  return index < 0 ? tr(key) : (additions[language] || additions.en)[index];
}

export const present = value => value != null && String(value).trim() !== "" && String(value).trim() !== "-";
export const display = value => present(value) ? String(value) : "—";
export const joinParts = (parts, separator = ", ") => parts.filter(present).join(separator);

export function rupees(value) {
  if (!present(value)) return "—";
  const text = String(value).trim();
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(text) || !Number.isFinite(Number(text))) return text;
  return "₹" + Number(text).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}
