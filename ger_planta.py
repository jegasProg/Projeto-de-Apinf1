"""Gerador de plantas de sala.

Pode ser usado de duas formas:
  - importado pelo site (main.py):  from ger_planta import Aluno, gerar_planta
  - na consola:                     python ger_planta.py
"""

MESAS_POR_FILA = 3          # cada mesa tem 2 lugares -> 6 colunas
PORTAS = ("cima a esquerda", "cima a direita", "baixo a esquerda", "baixo a direita")
JANELAS = ("esquerdo", "direito")


class Aluno:
    def __init__(self, nome, media, miopia=False, conversador=False,
                 altura=0, audicao=False, nee=False):
        self.nome = nome
        self.media = media
        self.miopia = miopia
        self.conversador = conversador
        self.altura = altura
        self.audicao = audicao
        self.nee = nee


def tem_nee(grupo):
    return any(aluno.nee for aluno in grupo)


def ordem_da_mesa(grupo):
    """Mesas com valores menores ficam mais à frente."""
    audicao = any(a.audicao for a in grupo)
    miopia = any(a.miopia for a in grupo)
    altura_maxima = max(a.altura for a in grupo)

    # (corrigido: antes o "if nee" era sobreposto pelo if/elif seguinte)
    if tem_nee(grupo):
        prioridade = 0
    elif audicao:
        prioridade = 1
    elif miopia:
        prioridade = 2
    else:
        prioridade = 3

    return (prioridade, altura_maxima)


def perto_distracao(posicao, total_filas, posporta, posjanelas):
    fila = posicao // MESAS_POR_FILA
    mesa = posicao % MESAS_POR_FILA
    ultima_mesa = MESAS_POR_FILA - 1

    if mesa == 0 and posjanelas == "esquerdo":
        return True
    if mesa == ultima_mesa and posjanelas == "direito":
        return True

    fila_porta = 0 if ("cima" in posporta) else total_filas - 1
    mesa_porta = 0 if ("esquerda" in posporta) else ultima_mesa
    return fila == fila_porta and mesa == mesa_porta


def escolher_posicoes(grupos, posporta, posjanelas):
    """Para cada mesa (já ordenada) escolhe a posição na sala.
    Mesas com NEE evitam as zonas da porta e das janelas."""
    total_filas = (len(grupos) + MESAS_POR_FILA - 1) // MESAS_POR_FILA
    livres = list(range(len(grupos)))
    posicoes = []
    for grupo in grupos:
        escolhida = None
        if tem_nee(grupo):
            for posicao in livres:
                if not perto_distracao(posicao, total_filas, posporta, posjanelas):
                    escolhida = posicao
                    break
        if escolhida is None:
            escolhida = livres[0]
        livres.remove(escolhida)
        posicoes.append(escolhida)
    return posicoes


def gerar_planta(alunos, posporta="cima a esquerda", posjanelas="esquerdo"):
    """Devolve uma lista de filas; cada fila tem 6 lugares (Aluno ou None)."""
    if not alunos:
        return []

    posporta = posporta.strip().lower()
    posjanelas = posjanelas.strip().lower()

    ordenados = sorted(alunos, key=lambda a: a.media)
    conversadores = [a for a in ordenados if a.conversador]
    calmos = [a for a in ordenados if not a.conversador]

    grupos = []
    while conversadores and calmos:
        grupos.append([calmos.pop(0), conversadores.pop()])
    while len(calmos) >= 2:
        grupos.append([calmos.pop(0), calmos.pop()])
    for aluno in conversadores + calmos:
        grupos.append([aluno])

    grupos.sort(key=ordem_da_mesa)
    posicoes = escolher_posicoes(grupos, posporta, posjanelas)

    lugares = {}
    for grupo, posicao in zip(grupos, posicoes):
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
    porta = input("Porta (cima a esquerda, cima a direita, baixo a esquerda, baixo a direita): ")
    janelas = input("Janelas (esquerdo/direito): ")
    n = int(_numero("Número de alunos: ", 0, 100))
    alunos = []
    for i in range(1, n + 1):
        nome = input(f"Nome do aluno {i}: ").strip() or f"Aluno {i}"
        media = _numero(f"Média anual de {nome} (0-200): ", 0, 200)
        miopia = _sim_nao(f"{nome} tem miopia?")
        conv = _sim_nao(f"{nome} é conversador?")
        altura = _numero(f"Altura de {nome} (m): ", 0, 2.5)
        audicao = _sim_nao(f"{nome} tem problemas de audição?")
        nee = _sim_nao(f"{nome} tem necessidades educativas especiais?")
        alunos.append(Aluno(nome, media, miopia, conv, altura, audicao, nee))
    mostrar_planta(gerar_planta(alunos, porta, janelas))


if __name__ == "__main__":
    main()
