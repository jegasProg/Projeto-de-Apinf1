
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


// Número real de sugestões pendentes
fetch("/api/sugestoes").then((r) => r.json()).then((lista) => {
    const n = lista.filter((s) => s.estado === "pendente").length;
    document.querySelectorAll(".sidebar .notification").forEach((e) => {
        e.textContent = n;
        e.hidden = n === 0;
    });
    const cartao = document.querySelector(".stat-icon.orange");
    if (cartao) cartao.closest(".stat-card").querySelector("h2").textContent = n;
}).catch(() => {});

// Alteração mais recente: a última planta guardada
document.getElementById("recente").addEventListener("click", function () {
    window.location.href = "historico.html";
});

fetch("/api/plantas")
    .then(function (r) {
        if (!r.ok) throw new Error();
        return r.json();
    })
    .then(function (plantas) {
        const info = document.getElementById("recenteInfo");
        if (!plantas.length) {
            info.textContent = "Ainda não há plantas guardadas";
            return;
        }
        const p = plantas[0];   // vêm da mais recente para a mais antiga
        const data = new Date(p.guardada_em.replace(" ", "T") + "Z")
            .toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" });
        document.getElementById("recenteTurma").textContent = p.turma;
        info.textContent = "Planta guardada em " + data +
            (p.guardada_por ? " por " + p.guardada_por : "");
    })
    .catch(function () {
        document.getElementById("recenteInfo").textContent = "Não foi possível carregar";
    });
