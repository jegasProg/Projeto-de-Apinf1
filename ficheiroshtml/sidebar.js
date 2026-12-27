// Menu lateral das páginas interiores (igual ao do home.html)
(function () {
    const menu = `<aside class="sidebar">

            <div class="sidebar-brand">
                <img src="chapeu.svg" alt="" style="width: 46px; height: 38px">
                <span>ClassPlan</span>
            </div>

            <div class="sidebar-section">
                <span class="section-label">MENU PRINCIPAL</span>

                <nav class="navigation">

                    <a href="home.html" class="nav-link">
                        <span class="nav-icon">⌂</span>
                        Início
                    </a>

                    <a href="turmas.html" class="nav-link">
                        <span class="nav-icon">▤</span>
                        Turmas
                    </a>

                    <a href="sugestoes.html" class="nav-link">
                        <span class="nav-icon">✉</span>
                        Sugestões
                        <span class="notification" hidden></span>
                    </a>

                    <a href="historico.html" class="nav-link">
                        <span class="nav-icon">◷</span>
                        Histórico
                    </a>

                </nav>
            </div>

            <div class="sidebar-bottom">

                <span class="section-label">PREFERÊNCIAS</span>

                <a href="definicoes.html" class="nav-link">
                    <span class="nav-icon">⚙</span>
                    Definições
                </a>

                <div class="sidebar-profile">
                    <div class="avatar">PR</div>

                    <div class="profile-info">
                        <strong>Professor</strong>
                        <span>Docente</span>
                    </div>

                </div>

                <button class="logout-button" id="sidebarLogout">
                    <span>↪</span>
                    Terminar sessão
                </button>

            </div>

        </aside>`;

    const conteudo = document.createElement("div");
    conteudo.className = "page-main";
    Array.from(document.body.children).forEach((e) => conteudo.appendChild(e));
    document.body.append(conteudo);
    document.body.insertAdjacentHTML("afterbegin", menu);

    // Marcar a página atual
    const atual = document.body.dataset.menu;
    const links = Array.from(document.querySelectorAll(".sidebar .nav-link"));
    const ativo = links.find((l) => l.textContent.includes(atual));
    if (ativo) ativo.classList.add("active");

    document.getElementById("sidebarLogout")
        .addEventListener("click", () => { location.href = "/logout"; });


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

    fetch("/api/me").then((r) => r.json()).then((u) => {
        if (!u.nome) return;
        document.querySelector(".sidebar .profile-info strong").textContent = u.nome;
        document.querySelector(".sidebar .avatar").textContent = u.nome.split(" ")
            .filter(Boolean).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
    }).catch(() => {});
})();
