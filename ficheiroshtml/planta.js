
const params = new URLSearchParams(window.location.search);
const turma = params.get("turma") || "10.º A";

document.getElementById("class-title").textContent =
    `Planta da sala — ${turma}`;

const classroom = document.getElementById("classroom");
const studentsPanel = document.getElementById("available-students");
const setup = document.getElementById("room-setup");
const editor = document.getElementById("room-editor");

const studentsKey = `classplan-alunos-${turma}`;
const layoutKey = `classplan-editor-${turma}`;
const configKey = `classplan-sala-config-${turma}`;

const ROOM = 644;

const dimensoes = {
    desk: { width: 75, height: 55 },
    teacher: { width: 115, height: 65 },
    board: { width: 200, height: 25 },
    door: { width: 75, height: 30 },
    window: { width: 100, height: 20 }
};

const nomes = {
    desk: "Secretária",
    teacher: "Mesa do professor",
    board: "Quadro",
    door: "Porta",
    window: "Janela"
};

const nomesParedes = {
    top: "Frente",
    bottom: "Trás",
    left: "Esquerda",
    right: "Direita"
};

let alunos = [];
let elementos = [];
let elementoSelecionado = null;
let alunoSelecionado = null;
let dragData = null;
let tipoConfiguracao = "board";
let novoElemento = 1;

let configuracao = {
    board: null,
    windows: [],
    door: null
};

// =====================================
// CARREGAR ALUNOS REAIS DA TURMA
// =====================================

try {
    const guardados = JSON.parse(localStorage.getItem(studentsKey));

    if (Array.isArray(guardados)) {
        alunos = guardados;
    }
} catch {
    alunos = [];
}

// Remover os antigos alunos fictícios
alunos = alunos.filter(aluno =>
    !/^Aluno \d+$/i.test(String(aluno.nome || ""))
);

// Atualizar os dados guardados
localStorage.setItem(studentsKey, JSON.stringify(alunos));

// =====================================
// CARREGAR ELEMENTOS GUARDADOS
// =====================================

try {
    const guardados = JSON.parse(localStorage.getItem(layoutKey));

    if (Array.isArray(guardados)) {
        elementos = guardados;
    }
} catch {
    elementos = [];
}

function guardarDisposicao() {
    localStorage.setItem(layoutKey, JSON.stringify(elementos));
}

function guardarConfiguracao() {
    localStorage.setItem(configKey, JSON.stringify(configuracao));
}

// =====================================
// CRIAR SECRETÁRIAS
// =====================================

function criarSecretarias() {
    const resultado = [];
    let numero = 1;

    for (let linha = 0; linha < 5; linha++) {
        for (let coluna = 0; coluna < 5; coluna++) {
            resultado.push({
                id: `secretaria-${numero}`,
                type: "desk",
                x: 50 + coluna * 100,
                y: 175 + linha * 85,
                width: 75,
                height: 55,
                rotation: 0,
                studentNumber: null
            });

            numero++;
        }
    }

    return resultado;
}

// =====================================
// POSICIONAR ELEMENTOS NAS PAREDES
// =====================================

function criarElementoParede(tipo, parede) {
    const centro = ROOM / 2;

    let elemento = {
        id: `${tipo}-${parede}`,
        type: tipo,
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rotation: 0,
        studentNumber: null
    };

    if (tipo === "window") {
        if (parede === "top") {
            elemento.x = 0;
            elemento.y = 0;
            elemento.width = ROOM;
            elemento.height = 20;
        }

        if (parede === "bottom") {
            elemento.x = 0;
            elemento.y = ROOM - 20;
            elemento.width = ROOM;
            elemento.height = 20;
        }

        if (parede === "left") {
            elemento.x = 0;
            elemento.y = 0;
            elemento.width = 20;
            elemento.height = ROOM;
        }

        if (parede === "right") {
            elemento.x = ROOM - 20;
            elemento.y = 0;
            elemento.width = 20;
            elemento.height = ROOM;
        }

        return elemento;
    }

    if (tipo === "board") {
        if (parede === "top") {
            elemento.x = centro - 100;
            elemento.y = 0;
            elemento.width = 200;
            elemento.height = 25;
        }

        if (parede === "bottom") {
            elemento.x = centro - 100;
            elemento.y = ROOM - 25;
            elemento.width = 200;
            elemento.height = 25;
        }

        if (parede === "left") {
            elemento.x = 0;
            elemento.y = centro - 100;
            elemento.width = 25;
            elemento.height = 200;
        }

        if (parede === "right") {
            elemento.x = ROOM - 25;
            elemento.y = centro - 100;
            elemento.width = 25;
            elemento.height = 200;
        }

        return elemento;
    }

    if (tipo === "door") {
        if (parede === "top") {
            elemento.x = centro - 37;
            elemento.y = 0;
            elemento.width = 75;
            elemento.height = 30;
        }

        if (parede === "bottom") {
            elemento.x = centro - 37;
            elemento.y = ROOM - 30;
            elemento.width = 75;
            elemento.height = 30;
        }

        if (parede === "left") {
            elemento.x = 0;
            elemento.y = centro - 37;
            elemento.width = 30;
            elemento.height = 75;
        }

        if (parede === "right") {
            elemento.x = ROOM - 30;
            elemento.y = centro - 37;
            elemento.width = 30;
            elemento.height = 75;
        }

        return elemento;
    }
}

// =====================================
// CONFIGURAÇÃO INICIAL
// =====================================

function atualizarResumo() {
    document.getElementById("summary-board").textContent =
        configuracao.board
            ? nomesParedes[configuracao.board]
            : "Por escolher";

    document.getElementById("summary-windows").textContent =
        configuracao.windows.length
            ? configuracao.windows.map(p => nomesParedes[p]).join(", ")
            : "Nenhuma";

    document.getElementById("summary-door").textContent =
        configuracao.door
            ? nomesParedes[configuracao.door]
            : "Por escolher";
}

function atualizarTipoConfiguracao() {
    document.querySelectorAll(".setup-type").forEach(botao => {
        botao.classList.toggle(
            "active",
            botao.dataset.configType === tipoConfiguracao
        );
    });

    const textos = {
        board: "Escolhe a parede onde está o quadro.",
        windows: "Escolhe uma ou várias paredes para as janelas.",
        door: "Escolhe a parede onde está a porta."
    };

    document.getElementById("setup-current").textContent =
        textos[tipoConfiguracao];

    document.querySelectorAll(".wall").forEach(parede => {
        const nome = parede.dataset.wall;

        let selecionada = false;

        if (tipoConfiguracao === "board") {
            selecionada = configuracao.board === nome;
        } else if (tipoConfiguracao === "door") {
            selecionada = configuracao.door === nome;
        } else {
            selecionada = configuracao.windows.includes(nome);
        }

        parede.classList.toggle("selected", selecionada);
    });

    atualizarResumo();
}

document.querySelectorAll(".setup-type").forEach(botao => {
    botao.addEventListener("click", () => {
        tipoConfiguracao = botao.dataset.configType;
        atualizarTipoConfiguracao();
    });
});

document.querySelectorAll(".wall").forEach(parede => {
    parede.addEventListener("click", () => {
        const nome = parede.dataset.wall;

        if (tipoConfiguracao === "board") {
            configuracao.board = nome;
        }

        if (tipoConfiguracao === "door") {
            configuracao.door = nome;
        }

        if (tipoConfiguracao === "windows") {
            if (configuracao.windows.includes(nome)) {
                configuracao.windows =
                    configuracao.windows.filter(p => p !== nome);
            } else {
                configuracao.windows.push(nome);
            }
        }

        atualizarTipoConfiguracao();
    });
});

// =====================================
// CONSTRUIR SALA
// =====================================

function construirSala() {
    if (!configuracao.board || !configuracao.door) {
        alert("Escolhe primeiro a parede do quadro e da porta.");
        return;
    }

    setup.hidden = true;
    editor.hidden = false;

    const secretarias = elementos.filter(e => e.type === "desk");

    elementos = secretarias.length
        ? secretarias
        : criarSecretarias();

    const posicoesProfessor = {
        top: { x: 265, y: 55 },
        bottom: { x: 265, y: 520 },
        left: { x: 55, y: 265 },
        right: { x: 520, y: 265 }
    };

    elementos.push({
        id: "professor-inicial",
        type: "teacher",
        ...posicoesProfessor[configuracao.board],
        width: 115,
        height: 65,
        rotation: 0,
        studentNumber: null
    });

    elementos.push(
        criarElementoParede("board", configuracao.board)
    );

    elementos.push(
        criarElementoParede("door", configuracao.door)
    );

    configuracao.windows.forEach(parede => {
        elementos.push(
            criarElementoParede("window", parede)
        );
    });

    guardarConfiguracao();
    guardarDisposicao();

    elementoSelecionado = null;
    desenharSala();
    mostrarAlunos();
}

document.getElementById("create-room")
    .addEventListener("click", construirSala);

// =====================================
// ALTERAR CONFIGURAÇÃO
// =====================================

document.getElementById("change-room-setup")
    .addEventListener("click", () => {
        configuracao.board = null;
        configuracao.door = null;
        configuracao.windows = [];

        tipoConfiguracao = "board";

        setup.hidden = false;
        editor.hidden = true;

        atualizarTipoConfiguracao();
    });

// =====================================
// MOSTRAR ALUNOS
// =====================================

function mostrarAlunos() {
    studentsPanel.innerHTML = "";

    // Se a turma não tiver alunos
    if (alunos.length === 0) {
        studentsPanel.textContent =
            "Ainda não existem alunos nesta turma. Adiciona alunos na página da turma.";
        return;
    }

    const ocupados = elementos
        .filter(e => e.type === "desk")
        .map(e => e.studentNumber)
        .filter(numero => numero !== null);

    const disponiveis = alunos.filter(
        aluno => !ocupados.includes(aluno.numero)
    );

    if (disponiveis.length === 0) {
        studentsPanel.textContent = "Todos os alunos estão sentados.";
        return;
    }

    disponiveis.forEach(aluno => {
        const item = document.createElement("div");

        item.className = "student-item";
        item.textContent = `${aluno.numero} — ${aluno.nome}`;
        item.draggable = true;

        item.addEventListener("click", () => {
            alunoSelecionado =
                alunoSelecionado === aluno.numero ? null : aluno.numero;

            mostrarAlunos();
        });

        item.addEventListener("dragstart", event => {
            event.dataTransfer.setData(
                "text/plain",
                String(aluno.numero)
            );
        });

        studentsPanel.appendChild(item);
    });
}

// =====================================
// COLOCAR ALUNO NUMA SECRETÁRIA
// =====================================

function associarAluno(secretaria, numero) {
    const outraSecretaria = elementos.find(
        e => e.type === "desk" && e.studentNumber === numero
    );

    if (outraSecretaria && outraSecretaria.id !== secretaria.id) {
        outraSecretaria.studentNumber = secretaria.studentNumber;
    }

    secretaria.studentNumber = numero;
    alunoSelecionado = null;

    guardarDisposicao();
    desenharSala();
    mostrarAlunos();
}

// =====================================
// LIMITAR POSIÇÃO DOS ELEMENTOS
// =====================================

function limitarPosicao(elemento) {
    elemento.x = Math.max(
        0,
        Math.min(ROOM - elemento.width, elemento.x)
    );

    elemento.y = Math.max(
        0,
        Math.min(ROOM - elemento.height, elemento.y)
    );
}

// =====================================
// DESENHAR SALA
// =====================================

function desenharSala() {
    classroom.innerHTML = "";

    elementos.forEach(elemento => {
        const item = document.createElement("div");

        item.className = `room-element ${elemento.type}`;

        if (elemento.id === elementoSelecionado) {
            item.classList.add("selected");
        }

        limitarPosicao(elemento);

        item.style.left = `${elemento.x}px`;
        item.style.top = `${elemento.y}px`;
        item.style.width = `${elemento.width}px`;
        item.style.height = `${elemento.height}px`;

        if (elemento.type === "desk") {
            const aluno = alunos.find(
                a => a.numero === elemento.studentNumber
            );

            item.textContent = aluno
                ? `Secretária\n${aluno.nome}`
                : "Secretária\nLugar livre";

            item.addEventListener("dragover", event => {
                event.preventDefault();
            });

            item.addEventListener("drop", event => {
                event.preventDefault();

                const numero = Number(
                    event.dataTransfer.getData("text/plain")
                );

                if (numero) associarAluno(elemento, numero);
            });
        } else {
            item.textContent = elemento.type === "window"
                ? "JANELA"
                : nomes[elemento.type];
        }

        item.addEventListener("pointerdown", event => {
            if (event.button !== 0) return;

            event.preventDefault();

            elementoSelecionado = elemento.id;

            dragData = {
                id: elemento.id,
                startX: event.clientX,
                startY: event.clientY,
                originalX: elemento.x,
                originalY: elemento.y,
                moved: false
            };

            classroom.querySelectorAll(".room-element").forEach(el => {
                el.classList.remove("selected");
            });

            item.classList.add("selected");
        });

        classroom.appendChild(item);
    });
}

// =====================================
// ARRASTAR ELEMENTOS
// =====================================

document.addEventListener("pointermove", event => {
    if (!dragData) return;

    const dx = event.clientX - dragData.startX;
    const dy = event.clientY - dragData.startY;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragData.moved = true;
    }

    if (!dragData.moved) return;

    const elemento = elementos.find(e => e.id === dragData.id);
    if (!elemento) return;

    const rect = classroom.getBoundingClientRect();

    const escalaX = classroom.clientWidth / rect.width;
    const escalaY = classroom.clientHeight / rect.height;

    elemento.x = dragData.originalX + dx * escalaX;
    elemento.y = dragData.originalY + dy * escalaY;

    elemento.x = Math.round(elemento.x / 5) * 5;
    elemento.y = Math.round(elemento.y / 5) * 5;

    limitarPosicao(elemento);

    const item = classroom.querySelector(".room-element.selected");

    if (item) {
        item.style.left = `${elemento.x}px`;
        item.style.top = `${elemento.y}px`;
    }
});

document.addEventListener("pointerup", () => {
    if (!dragData) return;

    const elemento = elementos.find(e => e.id === dragData.id);

    if (elemento && dragData.moved) {
        guardarDisposicao();
        desenharSala();
    } else if (
        elemento &&
        elemento.type === "desk" &&
        alunoSelecionado !== null
    ) {
        associarAluno(elemento, alunoSelecionado);
    }

    dragData = null;
});

// =====================================
// ADICIONAR ELEMENTOS
// =====================================

function adicionarElemento(tipo) {
    const tamanho = dimensoes[tipo];

    const novo = {
        id: `${tipo}-${Date.now()}-${novoElemento++}`,
        type: tipo,
        x: 250,
        y: 250,
        width: tamanho.width,
        height: tamanho.height,
        rotation: 0,
        studentNumber: null
    };

    elementos.push(novo);
    elementoSelecionado = novo.id;

    guardarDisposicao();
    desenharSala();
}

document.querySelectorAll("[data-add]").forEach(botao => {
    botao.addEventListener("click", () => {
        adicionarElemento(botao.dataset.add);
    });
});

// =====================================
// ELIMINAR ELEMENTO
// =====================================

document.getElementById("delete-element")
    .addEventListener("click", () => {
        if (!elementoSelecionado) {
            alert("Seleciona primeiro um elemento.");
            return;
        }

        elementos = elementos.filter(
            e => e.id !== elementoSelecionado
        );

        elementoSelecionado = null;

        guardarDisposicao();
        desenharSala();
        mostrarAlunos();
    });

// =====================================
// GUARDAR DISPOSIÇÃO
// =====================================

document.getElementById("save-layout")
    .addEventListener("click", () => {
        guardarDisposicao();
        guardarConfiguracao();
        alert("Disposição guardada com sucesso!");
    });

// =====================================
// INICIALIZAÇÃO
// =====================================

try {
    const guardada = JSON.parse(localStorage.getItem(configKey));

    if (
        guardada &&
        guardada.board &&
        guardada.door &&
        Array.isArray(guardada.windows)
    ) {
        configuracao = guardada;

        elementos = elementos.filter(e =>
            !["board", "door", "window", "teacher"].includes(e.type)
        );

        elementos.push(
            criarElementoParede("board", configuracao.board),
            criarElementoParede("door", configuracao.door)
        );

        configuracao.windows.forEach(parede => {
            elementos.push(
                criarElementoParede("window", parede)
            );
        });

        elementos.push({
            id: "professor-inicial",
            type: "teacher",
            x: 265,
            y: 55,
            width: 115,
            height: 65,
            rotation: 0,
            studentNumber: null
        });

        setup.hidden = true;
        editor.hidden = false;

        guardarDisposicao();
        desenharSala();
        mostrarAlunos();

    } else {
        setup.hidden = false;
        editor.hidden = true;
        atualizarTipoConfiguracao();
    }

} catch {
    setup.hidden = false;
    editor.hidden = true;
    atualizarTipoConfiguracao();
}
