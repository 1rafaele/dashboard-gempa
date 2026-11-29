const IMAGES = [
    "img/rinjani.jpg",
    "img/gunungsalju.jpg",
    "img/fuji.jpg",
];
const INTERVAL_MS = 2000; // ganti foto tiap 2 detik
export function startBackground() {
    const layers = document.querySelectorAll("#bg .bg-layer");
    if (layers.length < 2 || IMAGES.length < 2)
        return;
    // muat semua foto di awal supaya tidak berkedip
    IMAGES.forEach((src) => {
        const img = new Image();
        img.src = src;
    });
    let index = 0;
    let front = 0;
    layers[0].style.backgroundImage = `url("${IMAGES[0]}")`;
    layers[0].classList.add("show");
    setInterval(() => {
        index = (index + 1) % IMAGES.length;
        const back = 1 - front;
        layers[back].style.backgroundImage = `url("${IMAGES[index]}")`;
        layers[back].classList.add("show");
        layers[front].classList.remove("show");
        front = back;
    }, INTERVAL_MS);
}
