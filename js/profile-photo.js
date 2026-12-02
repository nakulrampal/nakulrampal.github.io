(function () {
    "use strict";

    const portrait = document.querySelector(".profile-photo-link");
    if (!portrait) return;
    const touchMode = window.matchMedia("(hover: none)");
    const originalLabel = portrait.getAttribute("aria-label");

    function setRevealed(revealed) {
        portrait.classList.toggle("is-photo-revealed", revealed);
        portrait.setAttribute("aria-pressed", String(revealed));
        portrait.setAttribute("aria-label", revealed ? "Show profile portrait" : "Show sunset flying photo");
    }

    function updateMode() {
        if (touchMode.matches) {
            portrait.setAttribute("role", "button");
            setRevealed(false);
        } else {
            portrait.classList.remove("is-photo-revealed");
            portrait.removeAttribute("role");
            portrait.removeAttribute("aria-pressed");
            portrait.setAttribute("aria-label", originalLabel);
        }
    }

    portrait.addEventListener("click", function (event) {
        if (!touchMode.matches) return;
        event.preventDefault();
        setRevealed(!portrait.classList.contains("is-photo-revealed"));
    });
    portrait.addEventListener("keydown", function (event) {
        if (touchMode.matches && event.key === " ") {
            event.preventDefault();
            portrait.click();
        }
    });
    touchMode.addEventListener("change", updateMode);
    updateMode();
}());
