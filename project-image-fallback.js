(() => {
  "use strict";

  const panels = document.querySelectorAll("#properties .green-valley-image-panel");
  panels.forEach((panel) => {
    const image = panel.querySelector(".green-valley-photo");
    if (!image) {
      panel.classList.add("image-unavailable");
      return;
    }

    let retries = 0;
    image.addEventListener("error", () => {
      if (retries < 1) {
        retries += 1;
        const retryUrl = new URL(image.currentSrc || image.src, window.location.href);
        retryUrl.searchParams.set("le-image-retry", "1");
        image.src = retryUrl.href;
        return;
      }
      panel.classList.add("image-unavailable");
    });

    if (image.complete && image.naturalWidth === 0) {
      image.dispatchEvent(new Event("error"));
    }
  });
})();
