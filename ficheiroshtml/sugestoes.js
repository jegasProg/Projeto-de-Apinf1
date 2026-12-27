const lista = document.getElementById("sugestoes");
const feedback = document.getElementById("feedback");

function criar(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto;
    return e;
}

async function api(url, opcoes) {
    const r = await fetch(url, opcoes);
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(dados.erro || "Ocorreu um erro.");
    return dados;
}

function botao(texto, classe, id, acao) {
    const b = criar("button", classe, texto);
    b.addEventListener("click", async () => {
        try {
            await api(`/api/sugestoes/${id}/${acao}`, { method: "POST" });
            location.reload();
        } catch (erro) {
            feedback.textContent = erro.message;
        }
    });
    return b;
}

// "Aceitar" só avança depois de confirmar
function botaoAceitar(id) {
    const caixa = criar("div");
    const aceitar = criar("button", "action-button", "Aceitar");
    const pergunta = criar("div");
    pergunta.hidden = true;

    const cancelar = criar("button", "secondary-button", "Cancelar");
    cancelar.addEventListener("click", () => {
        pergunta.hidden = true;
        aceitar.hidden = false;
    });
    pergunta.append(
        criar("p", "legend", "Tens a certeza? Esta passa a ser a planta atual da turma."),
        botao("Confirmar", "action-button", id, "aceitar"),
        cancelar);

    aceitar.addEventListener("click", () => {
        aceitar.hidden = true;
        pergunta.hidden = false;
    });
    caixa.append(aceitar, pergunta);
    return caixa;
}

api("/api/sugestoes").then((sugestoes) => {
    if (!sugestoes.length) feedback.textContent = "Ainda não há sugestões.";

    sugestoes.forEach((s) => {
        const cartao = criar("details", "card");
        const data = new Date(s.criada_em.replace(" ", "T") + "Z").toLocaleString("pt-PT");
        const estado = s.estado === "pendente" ? "Pendente" : `${s.estado} por ${s.decidida_por}`;

        const resumo = criar("summary");
        resumo.style.cursor = "pointer";
        resumo.append(
            criar("strong", "", "Turma " + s.turma),
            criar("span", "legend", ` · ${s.autor} · ${data} · ${estado}`));

        const quadro = criar("div", "board", "Quadro");
        quadro.style.marginTop = "20px";
        const sala = criar("div", "room");
        s.planta.flat().forEach((a) => {
            if (!a) return sala.appendChild(criar("div", "seat empty", "—"));
            const lugar = criar("div", "seat");
            lugar.append(criar("strong", "", a.nome), criar("span", "",
                (a.miopia ? "👓" : "") + (a.audicao ? "👂" : "") + (a.conversador ? "💬" : "")));
            sala.appendChild(lugar);
        });

        cartao.append(resumo);
        if (s.comentario) cartao.append(criar("p", "legend", "Motivo: " + s.comentario));
        cartao.append(quadro, sala);

        if (s.estado === "pendente") {
            if (s.sou_diretor) {
                cartao.append(botaoAceitar(s.id));
            } else {
                cartao.append(criar("p", "legend", "À espera do diretor de turma."));
            }
            if (s.minha) {
                cartao.append(botao("Retirar sugestão", "secondary-button", s.id, "recusar"));
            } else if (s.sou_diretor) {
                cartao.append(botao("Recusar", "secondary-button", s.id, "recusar"));
            }
        }
        lista.appendChild(cartao);
    });
}).catch((erro) => { feedback.textContent = erro.message; });
