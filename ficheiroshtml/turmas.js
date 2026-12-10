const yearsContainer = document.getElementById("years-container");

const modal = document.getElementById("class-modal");
const selectedClass = document.getElementById("selected-class");

let currentClass = "";

// Criar as turmas de cada ano
let totalClasses = 0;

for (let year = 1; year <= 12; year++) {

    let letters;

    if (year <= 4) {
        letters = ["A", "B", "C"];
    }
    else if (year <= 9) {
        letters = ["A", "B", "C", "D", "E"];
    }
    else {
        letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
    }

    const section = document.createElement("section");
    section.className = "year-section";

    const title = document.createElement("h2");
    title.className = "year-title";
    title.textContent = `${year}.º Ano`;

    const grid = document.createElement("div");
    grid.className = "classes-grid";

    letters.forEach(letter => {

        const className = `${year}.º ${letter}`;

        const card = document.createElement("button");
        card.className = "class-card";

        card.innerHTML = `
            <h3>${className}</h3>
            <p>Consultar turma →</p>
        `;

        card.addEventListener("click", () => {
            currentClass = className;
            selectedClass.textContent = className;
            modal.classList.add("active");
        });

        grid.appendChild(card);
        totalClasses++;
    });

    section.appendChild(title);
    section.appendChild(grid);

    yearsContainer.appendChild(section);
}

// Mostrar o total de turmas
document.getElementById("total-classes").textContent =
    `${totalClasses} turmas disponíveis`;

// Fechar a janela
document.getElementById("close-modal").addEventListener("click", () => {
    modal.classList.remove("active");
});

// Fechar ao clicar fora da janela
modal.addEventListener("click", event => {
    if (event.target === modal) {
        modal.classList.remove("active");
    }
});

// Gerir turma e alunos
document.getElementById("manage-class").addEventListener("click", () => {
    window.location.href =
        `turma.html?turma=${encodeURIComponent(currentClass)}`;
});

// Consultar planta da sala
document.getElementById("view-plan").addEventListener("click", () => {
    window.location.href =
        `planta.html?turma=${encodeURIComponent(currentClass)}`;
});

// Sugerir alteração
document.getElementById("suggest").addEventListener("click", () => {
    alert(
        `A funcionalidade de sugestões para a turma ${currentClass} será desenvolvida a seguir.`
    );
});