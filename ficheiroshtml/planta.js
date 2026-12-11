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
           (a.nee ? "⭐" : "") + (a.conversador ? "💬" : "");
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
            nee: $("nee").checked,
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
            miopia: i === 2, audicao: i === 5, nee: i === 3,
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
$("gerar").addEventListener("click", async () => {
    $("feedback").textContent = "";
    try {
        const dados = await enviar("POST", "/api/gerar_planta", {
            turma,
            porta: $("porta").value,
            janelas: $("janelas").value
        });
        desenharPlanta(dados.planta);
    } catch (erro) {
        $("planta-area").hidden = true;
        $("feedback").textContent = erro.message;
    }
});

function desenharPlanta(planta) {
    const sala = $("room");
    sala.innerHTML = "";

    planta.forEach((fila) => {
        fila.forEach((aluno) => {
            const lugar = document.createElement("div");
            lugar.className = "seat";

            if (!aluno) {
                lugar.classList.add("empty");
                lugar.textContent = "—";
            } else {
                if (aluno.nee) lugar.classList.add("nee");
                const nome = document.createElement("strong");
                nome.textContent = aluno.nome;
                const extra = document.createElement("span");
                extra.textContent = simbolos(aluno);
                lugar.append(nome, extra);
            }
            sala.appendChild(lugar);
        });
    });

    $("planta-area").hidden = false;
}

carregarAlunos().catch((e) => erroForm(e.message));
