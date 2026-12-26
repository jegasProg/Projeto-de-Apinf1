import random

MESAS_POR_FILA = 3          # cada mesa tem 2 lugares -> 6 colunas


class Aluno:
    def __init__(self, nome, media, miopia=False, conversador=False,
                 altura=0, audicao=False):
        self.nome = nome
        self.media = media
        self.miopia = miopia
        self.conversador = conversador
        self.altura = altura
        self.audicao = audicao


def tem_necessidade(aluno):
    return aluno.audicao or aluno.miopia


def ordem_da_mesa(grupo):
    """Mesas com valores menores ficam mais à frente.
    Miopia e audição contam sempre mais do que a altura."""
    com = [a for a in grupo if tem_necessidade(a)]
    prioridade = 0 if com else 1
    altura_maxima = max(a.altura for a in (com or grupo))
    return (prioridade, altura_maxima)


def escolher_posicoes(grupos):
    """Para cada mesa (já ordenada) sorteia um lugar na fila mais à frente."""
    livres = list(range(len(grupos)))
    posicoes = []
    for _ in grupos:
        fila = livres[0] // MESAS_POR_FILA
        escolhida = random.choice([p for p in livres if p // MESAS_POR_FILA == fila])
        livres.remove(escolhida)
        posicoes.append(escolhida)
    return posicoes


def emparelhar(alunos, juntar_conversadores=False):
    """Forma mesas a partir de uma lista já ordenada por média."""
    conversadores = [a for a in alunos if a.conversador]
    calmos = [a for a in alunos if not a.conversador]
    grupos = []
    while conversadores and calmos:
        grupos.append([calmos.pop(0), conversadores.pop()])
    if juntar_conversadores:
        calmos += conversadores
        conversadores = []
    while len(calmos) >= 2:
        grupos.append([calmos.pop(0), calmos.pop()])
    return grupos + [[a] for a in conversadores + calmos]


def gerar_planta(alunos):
    """Devolve uma lista de filas; cada fila tem 6 lugares (Aluno ou None)."""
    if not alunos:
        return []

    ordenados = sorted(alunos, key=lambda a: a.media + random.uniform(-25, 25))
    # Quem tem necessidades partilha mesa entre si, para caber mais à frente
    com = [a for a in ordenados if tem_necessidade(a)]
    sem = [a for a in ordenados if not tem_necessidade(a)]
    grupos = emparelhar(com, juntar_conversadores=True)

    # Se sobrar um, junta-se um colega calmo (o mais baixo possível)
    for grupo in grupos:
        if len(grupo) == 1:
            candidatos = [a for a in sem if not a.conversador]
            if not grupo[0].conversador:
                candidatos = candidatos or sem
            if candidatos:
                colega = min(candidatos, key=lambda a: a.altura)
                sem.remove(colega)
                grupo.append(colega)

    grupos += emparelhar(sem)

    grupos.sort(key=ordem_da_mesa)
    posicoes = escolher_posicoes(grupos)

    lugares = {}
    for grupo, posicao in zip(grupos, posicoes):
        random.shuffle(grupo)   # quem fica à esquerda ou à direita
        fila = posicao // MESAS_POR_FILA + 1
        primeira_coluna = (posicao % MESAS_POR_FILA) * 2 + 1
        for desloc, aluno in enumerate(grupo):
            lugares[(fila, primeira_coluna + desloc)] = aluno

    total_filas = (len(grupos) + MESAS_POR_FILA - 1) // MESAS_POR_FILA
    return [[lugares.get((f, c)) for c in range(1, 7)]
            for f in range(1, total_filas + 1)]


# ---------------------------------------------------------------- consola
def _sim_nao(pergunta):
    while True:
        r = input(pergunta + " (s/n): ").strip().lower()
        if r in {"s", "sim", "n", "não", "nao"}:
            return r in {"s", "sim"}
        print("Resposta inválida. Introduza s ou n.")


def _numero(pergunta, minimo, maximo):
    while True:
        try:
            v = float(input(pergunta).replace(",", "."))
            if minimo <= v <= maximo:
                return v
        except ValueError:
            pass
        print(f"Valor inválido. Introduza um valor entre {minimo} e {maximo}.")


def mostrar_planta(planta):
    if not planta:
        print("Não há alunos para apresentar.")
        return
    print("\nPlanta da sala (frente da sala na Fila 1):")
    print("       " + " | ".join(f"Col. {n}" for n in range(1, 7)))
    for numero, fila in enumerate(planta, start=1):
        nomes = [a.nome if a else "—" for a in fila]
        print(f"Fila {numero}: " + " | ".join(f"{n:<6}" for n in nomes))


def main():
    n = int(_numero("Número de alunos: ", 0, 100))
    alunos = []
    for i in range(1, n + 1):
        nome = input(f"Nome do aluno {i}: ").strip() or f"Aluno {i}"
        media = _numero(f"Média anual de {nome} (0-200): ", 0, 200)
        while not media.is_integer():
            media = _numero("Use um número inteiro (19,5 valores = 195): ", 0, 200)
        miopia = _sim_nao(f"{nome} tem miopia?")
        conv = _sim_nao(f"{nome} é conversador?")
        altura = _numero(f"Altura de {nome} (m): ", 0, 2.5)
        audicao = _sim_nao(f"{nome} tem problemas de audição?")
        alunos.append(Aluno(nome, media, miopia, conv, altura, audicao))
    mostrar_planta(gerar_planta(alunos))


if __name__ == "__main__":
    main()
