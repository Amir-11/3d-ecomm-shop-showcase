import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { translate, type Language } from "@/lib/aero-language";

const LanguageContext = createContext({
  language: "en" as Language,
  toggleLanguage: () => {},
  t: (text: string) => text,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");
  useEffect(() => {
    try {
      if (localStorage.getItem("aero-language") === "fr") setLanguage("fr");
    } catch { /* Storage can be unavailable in private browsing. */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const toggleLanguage = () => {
    const next = language === "en" ? "fr" : "en";
    setLanguage(next);
    try { localStorage.setItem("aero-language", next); } catch { /* Keep the switch usable. */ }
  };
  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t: (text) => translate(text, language) }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}