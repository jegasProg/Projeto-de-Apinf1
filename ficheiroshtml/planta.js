const turma = new URLSearchParams(location.search).get("turma") || "";
const $ = (id) => document.getElementById(id);

$("turma").textContent = turma || "Turma não indicada";

async function api(url, opcoes) {
    let resposta;
    try {
        resposta = await fetch(url, opcoes);
    } catch (e) {
        throw new Error("Não foi possível contactar o servidor. Corre o main.py e abre http://localhost:5001 no browser.");
    }
    const dados = await resposta.json().catch(() => null);
    if (dados === null) {
        throw new Error("O servidor não respondeu como esperado. Atualiza o main.py e reinicia o servidor.");
    }
    if (!resposta.ok) throw new Error(dados.erro || "Ocorreu um erro.");
    return dados;
}

function erroForm(texto) {
    $("form-feedback").textContent = texto || "";
}

if (location.protocol === "file:") {
    erroForm("Esta página foi aberta como ficheiro. Corre o main.py e abre http://localhost:5001 no browser.");
}

function enviar(metodo, url, corpo) {
    return api(url, {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo)
    });
}

function simbolos(a) {
    return (a.miopia ? "👓" : "") + (a.audicao ? "👂" : "") +
           (a.conversador ? "💬" : "");
}

// ---------------------------------------------------------- lista de alunos
async function carregarAlunos() {
    const alunos = await api(`/api/alunos?turma=${encodeURIComponent(turma)}`);
    $("count").textContent = alunos.length;
    const lista = $("lista");
    lista.innerHTML = "";

    alunos.forEach((a) => {
        const li = document.createElement("li");
        const info = document.createElement("span");
        info.textContent = `${a.nome} `;
        const detalhe = document.createElement("small");
        detalhe.textContent = `média ${a.media} · ${a.altura} m ${simbolos(a)}`;
        info.appendChild(detalhe);

        const apagar = document.createElement("button");
        apagar.textContent = "Remover";
        apagar.addEventListener("click", async () => {
            await api(`/api/alunos/${a.id}`, { method: "DELETE" });
            carregarAlunos();
        });

        li.append(info, apagar);
        lista.appendChild(li);
    });
}

$("aluno-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        await enviar("POST", "/api/alunos", {
            turma,
            nome: $("nome").value,
            media: $("media").value,
            altura: $("altura").value,
            miopia: $("miopia").checked,
            audicao: $("audicao").checked,
            conversador: $("conversador").checked
        });
        e.target.reset();
        erroForm("");
        await carregarAlunos();
    } catch (erro) {
        erroForm(erro.message);
    }
});

$("exemplo").addEventListener("click", async () => {
  try {
    const nomes = ["Ana", "Bruno", "Carla", "Diogo", "Eva", "Filipe", "Gui", "Inês"];
    for (let i = 0; i < nomes.length; i++) {
        await enviar("POST", "/api/alunos", {
            turma, nome: nomes[i],
            media: 100 + i * 12,
            altura: 1.5 + (i % 4) * 0.08,
            miopia: i === 2, audicao: i === 5,
            conversador: i % 3 === 0
        });
    }
    erroForm("");
    await carregarAlunos();
  } catch (erro) {
    erroForm(erro.message);
  }
});

// ------------------------------------------------------------ gerar planta
let plantaAnterior = "";

$("gerar").addEventListener("click", async () => {
    $("feedback").textContent = "";
    try {
        const pedido = { turma };
        // Pede outra vez se sair uma planta igual à anterior
        let dados, atual;
        for (let tentativa = 0; tentativa < 10; tentativa++) {
            dados = await enviar("POST", "/api/gerar_planta", pedido);
            atual = JSON.stringify(dados.planta);
            if (atual !== plantaAnterior) break;
        }
        const repetida = atual === plantaAnterior;
        plantaAnterior = atual;
        desenharPlanta(dados.planta);
        if (repetida) {
            $("feedback").textContent = "O servidor devolveu a mesma planta. Substitui o ger_planta.py e reinicia o main.py.";
        }
        $("gerar").textContent = "Gerar outra opção";
    } catch (erro) {
        $("planta-area").hidden = true;
        $("feedback").textContent = erro.message;
    }
});

let plantaNoEcra = null;

function marcarGuardada(guardada) {
    $("guardar").disabled = guardada;
    $("guardar").textContent = guardada ? "Planta guardada ✓" : "Guardar planta";
}

$("guardar").addEventListener("click", async () => {
    try {
        await enviar("POST", "/api/plantas", { turma, planta: plantaNoEcra });
        marcarGuardada(true);
        $("feedback").textContent = "";
    } catch (erro) {
        $("feedback").textContent = erro.message;
    }
});

$("sugerir").addEventListener("click", async () => {
    try {
        await enviar("POST", "/api/sugestoes",
            { turma, planta: plantaNoEcra, comentario: $("comentario").value });
        $("comentario").value = "";
        $("feedback").textContent = "Sugestão enviada. Fica à espera que o diretor de turma a aceite.";
    } catch (erro) {
        $("feedback").textContent = erro.message;
    }
});

// Só o diretor de turma vê o botão "Guardar planta"
$("guardar").hidden = true;
api("/api/direcoes").then((d) => {
    $("guardar").hidden = !d.minhas.includes(turma);
}).catch((e) => erroForm(e.message));

// Ao abrir a turma, mostra a última planta guardada
api("/api/plantas").then((plantas) => {
    const guardada = plantas.find((p) => p.turma === turma);
    if (guardada && !plantaNoEcra) {
        desenharPlanta(guardada.planta);
        plantaAnterior = JSON.stringify(guardada.planta);
        marcarGuardada(true);
    }
}).catch((e) => erroForm(e.message));

// ------------------------------------------------- trocar alunos de lugar
let origem = null;   // lugar que está a ser movido: [fila, coluna]

function trocar(de, para) {
    origem = null;
    const [f1, c1] = de, [f2, c2] = para;
    if (f1 === f2 && c1 === c2) return desenharSemAlterar();
    const planta = plantaNoEcra.map((fila) => fila.slice());
    [planta[f1][c1], planta[f2][c2]] = [planta[f2][c2], planta[f1][c1]];
    desenharPlanta(planta);   // volta a ativar o botão "Guardar planta"
}

function desenharSemAlterar() {
    document.querySelectorAll("#room .selected").forEach((e) => e.classList.remove("selected"));
}

function ligarLugar(lugar, posicao, ocupado) {
    lugar.draggable = ocupado;
    lugar.addEventListener("dragstart", (e) => {
        desenharSemAlterar();
        origem = posicao;
        e.dataTransfer.setData("text/plain", "lugar");   // necessário no Firefox
    });
    lugar.addEventListener("dragend", () => { origem = null; });
    lugar.addEventListener("dragover", (e) => { if (origem) e.preventDefault(); });
    lugar.addEventListener("drop", (e) => {
        e.preventDefault();
        if (origem) trocar(origem, posicao);
    });

    // Alternativa sem arrastar (telemóvel/tablet): tocar num aluno e depois no destino
    lugar.addEventListener("click", () => {
        if (origem) return trocar(origem, posicao);
        if (ocupado) {
            origem = posicao;
            lugar.classList.add("selected");
        }
    });
}

function desenharPlanta(planta) {
    origem = null;
    plantaNoEcra = planta;
    marcarGuardada(false);
    const sala = $("room");
    sala.innerHTML = "";

    planta.forEach((fila, f) => {
        fila.forEach((aluno, c) => {
            const lugar = document.createElement("div");
            lugar.className = "seat";

            if (!aluno) {
                lugar.classList.add("empty");
                lugar.textContent = "—";
            } else {
                const nome = document.createElement("strong");
                nome.textContent = aluno.nome;
                const extra = document.createElement("span");
                extra.textContent = simbolos(aluno);
                lugar.append(nome, extra);
            }
            ligarLugar(lugar, [f, c], Boolean(aluno));
            sala.appendChild(lugar);
        });
    });

    $("planta-area").hidden = false;
}

carregarAlunos().catch((e) => erroForm(e.message));
