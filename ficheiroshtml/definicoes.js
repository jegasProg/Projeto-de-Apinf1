const $ = (id) => document.getElementById(id);
const anos = [];
for (let ano = 1; ano <= 12; ano++) {
    anos.push([ano, ano <= 4 ? "ABC" : ano <= 9 ? "ABCDE" : "ABCDEFGH"]);
}

anos.forEach(([ano, letras]) => {
    const linha = document.createElement("div");
    linha.style.cssText = "display:flex; flex-wrap:wrap; gap:14px; margin-bottom:10px; font-size:14px";
    [...letras].forEach((letra) => {
        const turma = `${ano}.º ${letra}`;
        const rotulo = document.createElement("label");
        rotulo.style.minWidth = "70px";
        const caixa = document.createElement("input");
        caixa.type = "checkbox";
        caixa.value = turma;
        rotulo.append(caixa, " " + turma);
        linha.appendChild(rotulo);
    });
    $("turmas").appendChild(linha);
});

function mostrarMinhas(turmas) {
    const p = $("minhas");
    p.textContent = turmas.length ? "As tuas direções: " : "Ainda não escolheste nenhuma turma.";
    turmas.forEach((t) => {
        const link = document.createElement("a");
        link.href = "planta.html?turma=" + encodeURIComponent(t);
        link.textContent = t;
        link.style.marginRight = "12px";
        p.appendChild(link);
    });
}

const marcadas = () => Array.from(document.querySelectorAll("#turmas input:checked"), (c) => c.value);

fetch("/api/me").then((r) => r.json()).then((u) => {
    $("nome").textContent = u.nome || "Utilizador";
    $("email").textContent = u.email || "";
});

// Só deixa guardar depois de carregar, para não apagar o que já existe
$("guardar").disabled = true;
fetch("/api/direcoes")
    .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
    .then(({ minhas, ocupadas }) => {
        document.querySelectorAll("#turmas input").forEach((c) => {
            c.checked = minhas.includes(c.value);
            if (ocupadas[c.value]) {
                c.disabled = true;
                c.parentElement.title = "Diretor(a): " + ocupadas[c.value];
                c.parentElement.style.opacity = 0.4;
            }
        });
        mostrarMinhas(marcadas());
        $("guardar").disabled = false;
    })
    .catch(() => { $("feedback").textContent = "Não foi possível carregar as direções de turma."; });

$("guardar").addEventListener("click", async () => {
    const turmas = marcadas();
    try {
        const r = await fetch("/api/direcoes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ turmas })
        });
        if (!r.ok) throw new Error();
        mostrarMinhas(turmas);
        $("feedback").textContent = "Guardado.";
    } catch (e) {
        $("feedback").textContent = "Não foi possível guardar.";
    }
});
