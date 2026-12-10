// Identificar a turma
const params = new URLSearchParams(window.location.search);
const turma = params.get("turma") || "10.º A";

const storageKey = `classplan-alunos-${turma}`;

// Carregar alunos guardados
let alunos = [];

try {
    const guardados = localStorage.getItem(storageKey);
    alunos = guardados ? JSON.parse(guardados) : [];

    if (!Array.isArray(alunos)) {
        alunos = [];
    }
} catch (erro) {
    alunos = [];
}

// Remover antigos alunos fictícios
alunos = alunos.filter(aluno =>
    !/^Aluno \d+$/i.test(aluno.nome || "")
);

// Garantir compatibilidade com dados anteriores
alunos = alunos.map(aluno => ({
    ...aluno,
    dificuldades: Array.isArray(aluno.dificuldades)
        ? aluno.dificuldades
        : [],
    observacoes: aluno.observacoes || ""
}));

// Guardar alunos
function guardarDados() {
    localStorage.setItem(storageKey, JSON.stringify(alunos));
}

guardarDados();

// Mostrar nome da turma
document.getElementById("class-title").textContent = turma;

// Mostrar lista de alunos
function mostrarAlunos() {
    const lista = document.getElementById("students-list");
    const contador = document.getElementById("student-count");

    lista.innerHTML = "";
    contador.textContent = alunos.length;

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
        extra.textContent =
            `Média: ${aluno.media} | Altura: ${aluno.altura} cm`;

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

// Elementos do formulário
const modal = document.getElementById("student-modal");
const abrirFormulario = document.getElementById("open-student-form");
const fecharFormulario = document.getElementById("close-student-form");
const formulario = document.getElementById("student-form");

// Abrir formulário
abrirFormulario.addEventListener("click", () => {
    modal.classList.add("active");
});

// Fechar formulário
fecharFormulario.addEventListener("click", () => {
    modal.classList.remove("active");
});

// Fechar ao clicar fora da janela
modal.addEventListener("click", event => {
    if (event.target === modal) {
        modal.classList.remove("active");
    }
});

// Adicionar aluno
formulario.addEventListener("submit", event => {
    event.preventDefault();

    const numero = Number(
        document.getElementById("internal-number").value
    );

    const nome = document
        .getElementById("student-name")
        .value.trim();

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

    // Verificar número repetido
    if (alunos.some(aluno => Number(aluno.numero) === numero)) {
        alert("Já existe um aluno com esse número interno.");
        return;
    }

    // Criar aluno
    const novoAluno = {
        numero,
        nome,
        media,
        altura,
        dificuldades,
        observacoes
    };

    alunos.push(novoAluno);

    // Guardar e atualizar
    guardarDados();
    mostrarAlunos();

    // Limpar formulário e fechar
    formulario.reset();
    modal.classList.remove("active");

    alert("Aluno adicionado com sucesso!");
});

// Abrir planta da sala
function openPlan() {
    window.location.href =
        `planta.html?turma=${encodeURIComponent(turma)}`;
}

// Sugestões
function showSuggestions() {
    alert(`As sugestões da turma ${turma} serão apresentadas aqui.`);
}

// Histórico
function showHistory() {
    alert(`O histórico da turma ${turma} será apresentado aqui.`);
}

// Mostrar alunos ao abrir a página
mostrarAlunos();