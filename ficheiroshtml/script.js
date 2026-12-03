
// ELEMENTOS DO HTML

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const message = document.getElementById("message");


// MOSTRAR / OCULTAR PALAVRA-PASSE

togglePassword.addEventListener("click", function () {

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        togglePassword.textContent = "Ocultar";
    } else {
        passwordInput.type = "password";
        togglePassword.textContent = "Mostrar";
    }

});


// VALIDAÇÃO DO LOGIN


loginForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (
        email === "professor@classplan.pt" &&
        password === "ClassPlan2026"
    ) {
        window.location.href = "home.html";
    } else {
        message.textContent = "E-mail ou palavra-passe incorretos.";
    }

});
