const supportedLocales = ["uk", "en", "ru", "zh-Hant"];
export function initialLocale() {
    let saved = null;
    try {
        saved = localStorage.getItem("iron-locale");
    }
    catch {
        // The current page still works when the browser disallows storage.
    }
    const preferred = supportedLocales.find((locale) => locale === saved);
    if (preferred)
        return preferred;
    if (/^#account-(?:verify|reset)=[a-f0-9]{64}$/.test(location.hash)) {
        const fromEmail = new URLSearchParams(location.search).get("lang");
        return supportedLocales.find((locale) => locale === fromEmail) ?? "uk";
    }
    return "uk";
}
export function applyLocale(locale) {
    document.documentElement.lang = locale;
    try {
        localStorage.setItem("iron-locale", locale);
    }
    catch {
        // The React state remains authoritative until navigation.
    }
}
