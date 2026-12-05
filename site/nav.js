// The sheet index on phones: one button opens the list of sections under the head. A link, Escape
// or a tap outside closes it again.
(() => {
  const head = document.querySelector(".sheet-head");
  const button = head?.querySelector(".index-toggle");
  if (!button) return;

  function setOpen(open) {
    head.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", String(open));
  }

  button.addEventListener("click", () => setOpen(!head.classList.contains("is-open")));
  head.querySelector("nav").addEventListener("click", (event) => event.target.closest("a") && setOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !head.classList.contains("is-open")) return;
    setOpen(false);
    button.focus();
  });
  document.addEventListener("click", (event) => !head.contains(event.target) && setOpen(false));
})();
