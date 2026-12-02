const bsodImages = [
    "images/bsod.png",
    "images/frank.png"
];

const idleTime = 4 * 60 * 1000;

let idleTimer = null;
let currentImage = -1;

const bsod = document.getElementById("fake-bsod");
const bsodImage = document.getElementById("bsod-Image");

function showBSOD() {
    if (!bsod || !bsodImage) return;

    clearTimeout(idleTimer);

    let randomIndex;
    do {
        randomIndex = Math.floor(Math.random() * bsodImages.length);
    } while (randomIndex === currentImage && bsodImages.length > 1);

    currentImage = randomIndex;
    bsodImage.src = bsodImages[randomIndex];
    bsod.classList.add("active");
}

function hideBSOD() {
    if (!bsod) return;

    bsod.classList.remove("active");
    resetIdleTimer();
}

function resetIdleTimer() {
    clearTimeout(idleTimer);

    if (bsod && !bsod.classList.contains("active")) {
        idleTimer = setTimeout(showBSOD, idleTime);
    }
}

const activityEvents = [
    "mousemove",
    "mousedown",
    "keydown",
    "scroll",
    "touchstart"
];

activityEvents.forEach((event) => {
    document.addEventListener(event, resetIdleTimer);
});

if (bsod) {
    bsod.addEventListener("click", hideBSOD);
}

document.addEventListener("keydown", () => {
    if (bsod && bsod.classList.contains("active")) {
        hideBSOD();
    }
});

resetIdleTimer();