const params = new URLSearchParams(window.location.search);
const turma = params.get("turma") || "10.º A";

const storageKey = `classplan-alunos-${turma}`;

// Começar todas as turmas sem alunos
let alunos = [];

localStorage.removeItem(storageKey);

function guardarDados() {
    localStorage.setItem(storageKey, JSON.stringify(alunos));
}

function guardarDados() {
    localStorage.setItem(storageKey, JSON.stringify(alunos));
}

document.getElementById("class-title").textContent = turma;

function mostrarAlunos() {
    const lista = document.getElementById("students-list");
    lista.innerHTML = "";

    document.getElementById("student-count").textContent = alunos.length;

    if (alunos.length === 0) {
        const mensagem = document.createElement("p");
        mensagem.textContent = "Ainda não existem alunos nesta turma.";
        mensagem.className = "student-extra";
        lista.appendChild(mensagem);
        return;
    }

    alunos.forEach(aluno => {
        const student = document.createElement("div");
        student.className = "student";

        const details = document.createElement("div");
        details.className = "student-details";

        const name = document.createElement("span");
        name.className = "student-name";
        name.textContent = aluno.nome;

        const extra = document.createElement("span");
        extra.className = "student-extra";
        extra.textContent = `Média: ${aluno.media} | Altura: ${aluno.altura} cm`;

        const number = document.createElement("span");
        number.className = "student-number";
        number.textContent = `N.º ${aluno.numero}`;

        details.appendChild(name);
        details.appendChild(extra);

        if (aluno.dificuldades.length > 0) {
            const difficulties = document.createElement("span");
            difficulties.className = "student-extra";
            difficulties.textContent =
                `Características: ${aluno.dificuldades.join(", ")}`;
            details.appendChild(difficulties);
        }

        if (aluno.observacoes) {
            const observations = document.createElement("span");
            observations.className = "student-extra";
            observations.textContent =
                `Observações: ${aluno.observacoes}`;
            details.appendChild(observations);
        }

        student.appendChild(details);
        student.appendChild(number);
        lista.appendChild(student);
    });
}

mostrarAlunos();

// Abrir formulário
const modal = document.getElementById("student-modal");

document.getElementById("open-student-form")
    .addEventListener("click", () => {
        modal.classList.add("active");
    });

// Fechar formulário
document.getElementById("close-student-form")
    .addEventListener("click", () => {
        modal.classList.remove("active");
    });

modal.addEventListener("click", event => {
    if (event.target === modal) {
        modal.classList.remove("active");
    }
});

// Adicionar aluno
document.getElementById("student-form")
    .addEventListener("submit", event => {
        event.preventDefault();

        const numero = Number(
            document.getElementById("internal-number").value
        );

        const nome = document.getElementById("student-name").value.trim();

        const media = Number(
            document.getElementById("student-average").value
        );

        const altura = Number(
            document.getElementById("student-height").value
        );

        const dificuldades = Array.from(
            document.querySelectorAll(
                'input[name="difficulties"]:checked'
            )
        ).map(input => input.value);

        const observacoes = document
            .getElementById("student-difficulties")
            .value.trim();

        if (alunos.some(aluno => aluno.numero === numero)) {
            alert("Já existe um aluno com esse número interno.");
            return;
        }

        alunos.push({
            numero,
            nome,
            media,
            altura,
            dificuldades,
            observacoes
        });

        guardarDados();
        mostrarAlunos();

        event.target.reset();
        modal.classList.remove("active");

        alert("Aluno adicionado com sucesso!");
    });

// Navegação
function openPlan() {
    window.location.href =
        `planta.html?turma=${encodeURIComponent(turma)}`;
}

function showSuggestions() {
    alert(`As sugestões da turma ${turma} serão apresentadas aqui.`);
}

function showHistory() {
    alert(`O histórico da turma ${turma} será apresentado aqui.`);
}
