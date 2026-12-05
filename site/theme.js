// Day / night switch. Day is the default sheet; the choice is remembered on this device.
// The night relief is only downloaded the first time the night sheet is shown.
(() => {
  const root = document.documentElement;
  const button = document.querySelector(".theme-toggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const COLORS = { day: "#f8f8f4", night: "#12152b" };

  function loadNightRelief() {
    for (const image of document.querySelectorAll(".terrain .night image[data-href]")) {
      image.setAttribute("href", image.dataset.href);
      image.removeAttribute("data-href");
    }
  }

  function apply(theme) {
    const night = theme === "night";
    if (night) {
      root.dataset.theme = "night";
      loadNightRelief();
    } else {
      delete root.dataset.theme;
    }
    button.setAttribute("aria-pressed", String(night));
    themeColor.setAttribute("content", COLORS[theme]);
  }

  apply(root.dataset.theme === "night" ? "night" : "day");

  button.addEventListener("click", () => {
    const next = root.dataset.theme === "night" ? "day" : "night";
    apply(next);
    try {
      localStorage.setItem("bt-theme", next);
    } catch {
      // Private mode: the switch still works for this visit.
    }
  });
})();
