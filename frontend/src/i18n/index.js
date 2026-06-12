import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import es from "./es.json";
import en from "./en.json";

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { translation: es },
      en: { translation: en },
    },
    fallbackLng: "es",
    supportedLngs: ["es", "en"],
    detection: {
      // primero la elección guardada del usuario; si no hay, el idioma del navegador
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "vectorroute.lang",
    },
    interpolation: { escapeValue: false }, // React ya escapa
  });

export default i18n;
