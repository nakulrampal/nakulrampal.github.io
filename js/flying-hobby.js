(function () {
    "use strict";

    const trigger = document.getElementById("flying-trigger");
    const overlay = document.getElementById("hobby-flight");
    if (!trigger || !overlay) return;

    const rig = overlay.querySelector(".flight-rig");
    const banner = overlay.querySelector(".flight-banner");
    const fabric = overlay.querySelector(".flight-banner-fabric");
    const canvas = overlay.querySelector(".flight-banner-ripple");
    const context = canvas && canvas.getContext("2d");
    const clouds = overlay.querySelector(".flight-clouds");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let flight;
    let timer;
    let rippleFrame;
    let cloudAnimations = [];

    function startClouds(duration) {
        if (!clouds) return;
        const mobile = window.innerWidth < 700;
        const sky = document.createElement("img");
        sky.className = "flight-sky";
        sky.src = "images/flight-sky.webp";
        sky.alt = "";
        sky.width = 1672;
        sky.height = 941;
        clouds.appendChild(sky);
        clouds.hidden = false;
        cloudAnimations.push(clouds.animate([
            { opacity: 0, offset: 0 },
            { opacity: 1, offset: 0.09 },
            { opacity: 1, offset: 0.86 },
            { opacity: 0, offset: 1 }
        ], { duration: duration, fill: "both" }));
        cloudAnimations.push(sky.animate([
            { transform: "translate3d(0, 0, 0)" },
            { transform: "translate3d(-1.5%, -0.5%, 0)" }
        ], { duration: duration, easing: "linear", fill: "both" }));

        const types = {
            cirrus: { src: "images/flight-cirrus.webp", width: 1000, height: 302, minimum: 290 },
            bank: { src: "images/flight-stratocumulus.webp", width: 1000, height: 200, minimum: 440 },
            cumulus: { src: "images/flight-cloud.webp", width: 800, height: 298, minimum: 150 }
        };
        // Irregular positions and depth-dependent drift avoid a tiled cloud pattern.
        const formations = [
            { type: "cirrus", x: -12, y: 2, size: 0.64, opacity: 0.28, drift: 22 },
            { type: "cirrus", x: 52, y: 17, size: 0.5, opacity: 0.2, drift: 30 },
            { type: "bank", x: -18, y: 72, size: 0.9, opacity: 0.38, drift: 44 },
            { type: "bank", x: 62, y: 83, size: 0.58, opacity: 0.3, drift: 35 },
            { type: "cumulus", x: 7, y: 40, size: 0.22, opacity: 0.64, drift: 76 },
            { type: "cumulus", x: 78, y: 30, size: 0.27, opacity: 0.72, drift: 98 },
            { type: "cumulus", x: -11, y: 87, size: 0.4, opacity: 0.82, drift: 148 },
            { type: "cumulus", x: 53, y: 91, size: 0.36, opacity: 0.74, drift: 128 }
        ];
        formations.forEach(function (formation, index) {
            const type = types[formation.type];
            const cloud = document.createElement("img");
            const drift = formation.drift * (mobile ? 0.65 : 1);
            cloud.className = "flight-cloud flight-cloud-" + formation.type;
            cloud.src = type.src;
            cloud.alt = "";
            cloud.width = type.width;
            cloud.height = type.height;
            cloud.style.width = Math.max(type.minimum, window.innerWidth * formation.size) + "px";
            cloud.style.left = formation.x + "%";
            cloud.style.top = formation.y + "%";
            cloud.style.opacity = formation.opacity;
            clouds.appendChild(cloud);
            cloudAnimations.push(cloud.animate([
                { transform: "translate3d(20px, 0, 0)" },
                { transform: "translate3d(" + (-drift) + "px, " + (index % 2 ? -5 : 6) + "px, 0)" }
            ], { duration: duration, easing: "linear", fill: "both" }));
        });
    }

    function startRipple(duration, smooth) {
        if (!context || !fabric || !banner) return;
        const width = banner.getBoundingClientRect().width;
        const height = fabric.getBoundingClientRect().height;
        const ratio = Math.min(window.devicePixelRatio || 1, smooth ? 1.5 : 2);
        const started = performance.now();
        let lastPaint = -Infinity;
        canvas.width = Math.ceil(width * ratio);
        canvas.height = Math.ceil((height + 20) * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);

        function draw(now) {
            if (overlay.hidden || reducedMotion.matches) return;
            if (smooth && now - lastPaint < 1000 / 30) {
                rippleFrame = window.requestAnimationFrame(draw);
                return;
            }
            lastPaint = now;
            if (fabric.complete && fabric.naturalWidth) {
                context.clearRect(0, 0, width, height + 20);
                const phase = (now - started) / 1000 * Math.PI * 3.6;
                const gust = smooth ? 0.7 : 1 + 0.65 * Math.pow(Math.sin((now - started) / duration * Math.PI * 4), 8);
                // Waves travel toward the free edge; the tow-side spar stays fixed.
                for (let x = 0; x < width; x += 2) {
                    const stripWidth = Math.min(2, width - x);
                    const free = 1 - (x + stripWidth) / width;
                    const strength = Math.pow(free, 1.2);
                    const wave = Math.sin(free * Math.PI * 3.4 - phase);
                    const flutter = Math.sin(free * 7 - phase * 1.6);
                    const offset = (wave * 4.5 + flutter * 1.1) * strength * gust;
                    const stretch = wave * strength * 0.025;
                    context.drawImage(fabric,
                        x / width * fabric.naturalWidth, 0,
                        stripWidth / width * fabric.naturalWidth, fabric.naturalHeight,
                        x, 10 + offset - height * stretch / 2,
                        stripWidth + 0.35, height * (1 + stretch));
                }
                canvas.hidden = false;
                banner.classList.add("is-rippling");
            }
            rippleFrame = window.requestAnimationFrame(draw);
        }

        rippleFrame = window.requestAnimationFrame(draw);
    }

    function stopFlight() {
        if (flight) {
            flight.onfinish = null;
            flight.cancel();
            flight = null;
        }
        window.clearTimeout(timer);
        window.cancelAnimationFrame(rippleFrame);
        cloudAnimations.forEach(function (animation) { animation.cancel(); });
        cloudAnimations = [];
        if (clouds) {
            clouds.hidden = true;
            clouds.replaceChildren();
        }
        if (banner) banner.classList.remove("is-rippling");
        if (canvas) canvas.hidden = true;
        overlay.hidden = true;
    }

    function startFlight() {
        if (!overlay.hidden || document.hidden || document.querySelector("dialog[open]")) return;
        overlay.hidden = false;
        const bounds = trigger.getBoundingClientRect();
        const width = rig.getBoundingClientRect().width;
        rig.style.top = Math.max(24, Math.min(window.innerHeight - 88, bounds.top - 100)) + "px";

        if (reducedMotion.matches) {
            rig.style.transform = "translate3d(" + Math.max(12, (window.innerWidth - width) / 2) + "px, 0, 0)";
            timer = window.setTimeout(stopFlight, 3500);
            return;
        }

        const duration = Math.max(5500, Math.min(9000, (window.innerWidth + width) * 6));
        const smooth = window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
        const frames = [];
        const steps = smooth ? 1 : 64;
        for (let step = 0; step <= steps; step++) {
            const progress = step / steps;
            const gust = Math.pow(Math.sin(progress * Math.PI * 4), 8);
            const x = -width - 16 + progress * (window.innerWidth + width + 32);
            const y = smooth ? 0 : Math.sin(progress * Math.PI * 14) * 4 + Math.sin(progress * Math.PI * 34) * 2 + gust * Math.sin(progress * Math.PI * 54) * 7;
            const bank = smooth ? 0 : Math.sin(progress * Math.PI * 16) * 1.2 + gust * Math.sin(progress * Math.PI * 42) * 0.9;
            frames.push({ transform: "translate3d(" + x + "px, " + y + "px, 0) rotate(" + bank + "deg)", offset: progress });
        }
        startClouds(duration);
        startRipple(duration, smooth);
        flight = rig.animate(frames, {
            duration: duration,
            easing: "linear",
            fill: "both"
        });
        flight.onfinish = stopFlight;
    }

    trigger.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "touch") startFlight();
    });
    trigger.addEventListener("focus", startFlight);
    trigger.addEventListener("click", startFlight);
    reducedMotion.addEventListener("change", stopFlight);
    window.addEventListener("resize", stopFlight);
    window.addEventListener("pagehide", stopFlight);
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !overlay.hidden) stopFlight();
    });
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) stopFlight();
    });
    trigger.hidden = false;
}());
