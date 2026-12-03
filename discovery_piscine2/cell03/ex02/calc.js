const form = document.getElementById("calc-form");
const leftInput = document.getElementById("left-num");
const operatorSelect = document.getElementById("operator");
const rightInput = document.getElementById("right-num");

function isNonNegativeInteger(value) {
    return /^(0|[1-9]\d*)$/.test(value.trim());
}

form.addEventListener("submit", function (event) {
    event.preventDefault();

    const leftStr = leftInput.value.trim();
    const rightStr = rightInput.value.trim();
    const op = operatorSelect.value;

    if (!isNonNegativeInteger(leftStr) || !isNonNegativeInteger(rightStr)) {
        console.log("Error :(");
        alert("Error :(");
        return;
    }

    const left = Number(leftStr);
    const right = Number(rightStr);

    if ((op === "/" || op === "%") && right === 0) {
        console.log("It's over 9000!");
        alert("It's over 9000!");
        return;
    }

    let result;
    switch (op) {
        case "+":
            result = left + right;
            break;
        case "-":
            result = left - right;
            break;
        case "*":
            result = left * right;
            break;
        case "/":
            result = left / right;
            break;
        case "%":
            result = left % right;
            break;
        default:
            console.log("Error :(");
            alert("Error :(");
            return;
    }

    console.log(result);
    alert(result);
});

setInterval(function () {
    alert("Please, use me...");
}, 30000);
