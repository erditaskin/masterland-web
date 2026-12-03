(() => {
  const preferenceKey = "masterland-language";

  function preferredLanguage() {
    try {
      const language = localStorage.getItem(preferenceKey);
      if (language === "tr" || language === "en") return language;
    } catch {
      // Private browsing or storage policies can limit access.
    }
    return null;
  }

  let choseLanguage = false;
  for (const link of document.querySelectorAll(":is(.site-languages, .atlas-language) a[hreflang]")) {
    link.addEventListener("click", () => {
      choseLanguage = true;
      try {
        localStorage.setItem(preferenceKey, link.hreflang);
      } catch {
        // The link still navigates to the selected language.
      }
    });
  }

  if (location.pathname !== "/") return;

  async function visitorLanguage() {
    try {
      const response = await fetch("/cdn-cgi/trace", {
        credentials: "omit",
        signal: AbortSignal.timeout(1000),
      });
      if (response.ok) {
        const country = /^loc=([A-Z]{2})\s*$/m.exec(await response.text())?.[1];
        if (country && country !== "XX") return country === "TR" ? "tr" : "en";
      }
    } catch {
      // Use the browser language when location is unavailable.
    }
    return /^tr(?:-|$)/i.test(navigator.language) ? "tr" : "en";
  }

  async function selectDefault() {
    const language = preferredLanguage() ?? await visitorLanguage();
    if (choseLanguage || (preferredLanguage() ?? language) !== "tr") return;
    const target = new URL(location.href);
    target.pathname = "/tr/";
    location.replace(target);
  }

  selectDefault();
})();
