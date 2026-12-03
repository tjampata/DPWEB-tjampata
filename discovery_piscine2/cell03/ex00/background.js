const button = document.getElementById("change-bg-btn");

function getRandomHexColor() {
    const hexChars = "0123456789ABCDEF";
    let color = "#";
    for (let i = 0; i < 6; i++) {
        const randomIndex = Math.floor(Math.random() * hexChars.length);
        color += hexChars[randomIndex];
    }
    return color;
}

button.addEventListener("click", function () {
    document.body.style.backgroundColor = getRandomHexColor();
});
