(() => {
  "use strict";
  const panels = document.querySelectorAll("#properties .green-valley-image-panel");
  panels.forEach((panel) => {
    const image = panel.querySelector(".green-valley-photo");
    if (!image) {
      panel.classList.add("image-unavailable");
      return;
    }
    const markUnavailable = () => panel.classList.add("image-unavailable");
    image.addEventListener("error", markUnavailable, { once: true });
    if (image.complete && image.naturalWidth === 0) markUnavailable();
  });
})();
