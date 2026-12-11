
// DATA ATUAL

const dateElement = document.getElementById("currentDate");

const today = new Date();

const formattedDate = today.toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
});

dateElement.textContent =
    formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);


// TERMINAR SESSÃO

const logoutButton = document.getElementById("logoutButton");

logoutButton.addEventListener("click", function () {

    window.location.href = "/logout";

});


// ABRIR UMA TURMA (clicar na linha ou na seta)

document.querySelectorAll(".class-item").forEach(function (item) {

    item.style.cursor = "pointer";

    item.addEventListener("click", function () {
        window.location.href =
            "planta.html?turma=" + encodeURIComponent(item.dataset.turma);
    });

});


// NOME DO UTILIZADOR (conta Microsoft)

fetch("/api/me")
    .then(function (r) { return r.json(); })
    .then(function (u) {
        if (!u.nome) return;

        const iniciais = u.nome.split(" ").filter(Boolean)
            .map(function (p) { return p[0]; })
            .slice(0, 2).join("").toUpperCase();

        document.querySelector(".welcome-section h1").textContent =
            "Bom dia, " + u.nome.split(" ")[0] + "!";
        document.querySelectorAll(".user-text strong, .profile-info strong")
            .forEach(function (e) { e.textContent = u.nome; });
        document.querySelectorAll(".avatar")
            .forEach(function (e) { e.textContent = iniciais; });
    })
    .catch(function () {});
