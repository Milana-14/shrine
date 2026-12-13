const scene = document.querySelector(".scene");
const bgImage = document.getElementById("bg-image");
const tooltip = document.getElementById("tooltip");

// Подгоняем размер сцены под пропорции картинки (аналог background-size: cover)
function resizeScene() {
    if (!bgImage || !bgImage.naturalWidth) return;

    const imgRatio = bgImage.naturalWidth / bgImage.naturalHeight;
    const winRatio = window.innerWidth / window.innerHeight;

    if (winRatio > imgRatio) {
        scene.style.width = window.innerWidth + "px";
        scene.style.height = (window.innerWidth / imgRatio) + "px";
    } else {
        scene.style.height = window.innerHeight + "px";
        scene.style.width = (window.innerHeight * imgRatio) + "px";
    }
}

if (bgImage) {
    bgImage.addEventListener("load", resizeScene);
    window.addEventListener("resize", resizeScene);
    if (bgImage.complete) resizeScene();
}

// Универсальные подсказки для всех ссылок с атрибутом data-tooltip
document.querySelectorAll("[data-tooltip]").forEach(zone => {
    zone.addEventListener("mouseenter", () => {
        tooltip.textContent = zone.getAttribute("data-tooltip");
        tooltip.style.opacity = "1";
    });

    zone.addEventListener("mouseleave", () => {
        tooltip.style.opacity = "0";
    });

    zone.addEventListener("mousemove", (e) => {
        tooltip.style.left = (e.clientX + 15) + "px";
        tooltip.style.top = (e.clientY + 15) + "px";
    });
});