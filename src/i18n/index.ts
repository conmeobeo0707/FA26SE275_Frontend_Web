import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import enCommon from "./locales/en/common.json";
import enAuth from "./locales/en/auth.json";
import enOnboarding from "./locales/en/onboarding.json";
import viCommon from "./locales/vi/common.json";
import viAuth from "./locales/vi/auth.json";
import viOnboarding from "./locales/vi/onboarding.json";

export const SUPPORTED_LANGUAGES = ["en", "vi"] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const resources = {
  en: { common: enCommon, auth: enAuth, onboarding: enOnboarding },
  vi: { common: viCommon, auth: viAuth, onboarding: viOnboarding },
} as const;

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "vi",
    supportedLngs: SUPPORTED_LANGUAGES,
    nonExplicitSupportedLngs: true,
    defaultNS: "common",
    ns: ["common", "auth", "onboarding"],
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "app_language",
      caches: ["localStorage"],
    },
  });

// Keep <html lang> in sync for accessibility and browser translation hints.
const syncHtmlLang = (lng: string) => {
  document.documentElement.lang = lng.split("-")[0];
};
syncHtmlLang(i18n.language);
i18n.on("languageChanged", syncHtmlLang);

export default i18n;
