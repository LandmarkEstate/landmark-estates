(() => {
  "use strict";
  document.querySelectorAll("#properties .green-valley-image-panel").forEach((panel) => {
    const images = [...panel.querySelectorAll(".green-valley-photo")];
    if (!images.length) {
      panel.classList.add("image-unavailable");
      return;
    }
    images.forEach((image) => {
      let retried = false;
      image.addEventListener("error", () => {
        if (!retried) {
          retried = true;
          const retryUrl = new URL(image.currentSrc || image.src, window.location.href);
          retryUrl.searchParams.set("le-image-retry", "1");
          image.src = retryUrl.href;
          return;
        }
        image.closest("figure")?.classList.add("image-unavailable");
        if (images.every((item) => item.closest("figure")?.classList.contains("image-unavailable"))) {
          panel.classList.add("image-unavailable");
        }
      });
      if (image.complete && image.naturalWidth === 0) image.dispatchEvent(new Event("error"));
    });
  });
})();
