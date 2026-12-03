(() => {
  const preferenceKey = "lunch-training-theme";
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;

  function setPreference(value) {
    if (value === "light" || value === "dark") root.dataset.theme = value;
    else delete root.dataset.theme;
  }

  try {
    setPreference(localStorage.getItem(preferenceKey));
  } catch {
    // Follow the system when storage is unavailable.
  }

  document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.querySelector("#theme-toggle");
    const addressBarColor = document.querySelector('meta[name="theme-color"]');

    function isDark() {
      return root.dataset.theme ? root.dataset.theme === "dark" : systemTheme.matches;
    }

    function updateToggle() {
      const dark = isDark();
      toggle.setAttribute("aria-checked", String(dark));
      addressBarColor.content = dark ? "#171d19" : "#173b31";
    }

    toggle.addEventListener("click", () => {
      const choice = isDark() ? "light" : "dark";
      setPreference(choice);
      try {
        localStorage.setItem(preferenceKey, choice);
      } catch {
        // Keep the selected theme for this page.
      }
      updateToggle();
    });

    systemTheme.addEventListener("change", updateToggle);
    window.addEventListener("storage", (event) => {
      if (event.key !== preferenceKey && event.key !== null) return;
      setPreference(event.newValue);
      updateToggle();
    });
    updateToggle();
    toggle.hidden = false;
  });
})();
