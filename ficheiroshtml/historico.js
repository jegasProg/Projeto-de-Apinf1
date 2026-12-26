const lista = document.getElementById("historico");
const feedback = document.getElementById("feedback");

function criar(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto) e.textContent = texto;
    return e;
}

fetch("/api/plantas")
    .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
    })
    .then((plantas) => {
        if (!plantas.length) feedback.textContent = "Ainda não há plantas guardadas.";

        const turmasVistas = new Set();   // a primeira de cada turma é a atual

        plantas.forEach((p) => {
            const atual = !turmasVistas.has(p.turma);
            turmasVistas.add(p.turma);
            const cartao = criar("details", "card");
            const data = new Date(p.guardada_em.replace(" ", "T") + "Z").toLocaleString("pt-PT");
            const sala = criar("div", "room");

            p.planta.flat().forEach((a) => {
                if (!a) {
                    sala.appendChild(criar("div", "seat empty", "—"));
                    return;
                }
                const lugar = criar("div", "seat");
                const simbolos = (a.miopia ? "👓" : "") + (a.audicao ? "👂" : "") +
                                 (a.conversador ? "💬" : "");
                lugar.append(criar("strong", "", a.nome), criar("span", "", simbolos));
                sala.appendChild(lugar);
            });

            const resumo = criar("summary", "", "");
            resumo.style.cursor = "pointer";
            resumo.append(
                criar("strong", "", "Turma " + p.turma + (atual ? " (atual)" : "")),
                criar("span", "legend", ` · Guardada em ${data}` + (p.guardada_por ? ` por ${p.guardada_por}` : "")));

            const quadro = criar("div", "board", "Quadro");
            quadro.style.marginTop = "20px";

            cartao.append(resumo, quadro, sala);
            lista.appendChild(cartao);
        });
    })
    .catch(() => { feedback.textContent = "Não foi possível carregar o histórico."; });
