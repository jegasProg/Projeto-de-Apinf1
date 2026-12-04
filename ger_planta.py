mesaporfila = 3
posporta = input("a porta da sala está aonde: cima a esquerda, cima a direita, baixo a esquerda ou baixo a direita? ").strip().lower()
posjanelas = input("As janelas estão do lado direito, esquerdo").strip().lower()

class Aluno:
	def __init__(self, nome, media, miopia=False, conversador=False, altura=0, audição=False, nee=False):
		self.nome = nome
		self.media = media
		self.miopia = miopia
		self.conversador = conversador
		self.altura = altura
		self.audição = audição
		self.nee = nee
def tem_nee(grupo):
	for aluno in grupo:
		if aluno.nee:
			return True
	return False
def ordem_da_mesa(grupo):
	"""Devolve a 'posição' da mesa: as mesas com valores menores ficam à frente."""
	nee = tem_nee(grupo)
	
	audição = False
	for aluno in grupo:
		if aluno.audição:
			audição = True
			
	tem_miopia = False
	for aluno in grupo:
		if aluno.miopia:
			tem_miopia = True

	# Altura do aluno mais alto da mesa.
	altura_maxima = 0
	for aluno in grupo:
		if aluno.altura > altura_maxima:
			altura_maxima = aluno.altura
	if nee:
		prioridade = 0

	if audição:
		prioridade = 1

	elif tem_miopia:
		prioridade = 2 
	
	else:
		prioridade = 3 

	# O Python compara primeiro a prioridade; se for igual, compara a altura.
	return (prioridade, altura_maxima)

def perto_distração(posicao,total_filas, posporta, posjanelas):
	fila = posicao // mesaporfila
	mesa = posicao % mesaporfila
	ultima_mesa = mesaporfila - 1

	if mesa == 0 and (posjanelas == "esquerdo"):
		return True
	if mesa == ultima_mesa and (posjanelas == "direito"):
		return True

	if "cima" in posporta and fila == 0:
		fila_porta = 0
	else:
		fila_porta = total_filas - 1
	if "esquerda" in posporta:
		mesa_porta = 0
	else:
		mesa_porta = ultima_mesa
	if fila == fila_porta and mesa == mesa_porta:
		return True
	
	return False

def escolher_posicoes(grupos, posporta, posjanelas):
	"""Para cada mesa (já ordenada), escolhe a posição (0, 1, 2, ...) na sala.
	Posição 0 = fila 1, mesa 0; posição 1 = fila 1, mesa 1; etc."""
	total_filas = (len(grupos) + mesaporfila - 1) // mesaporfila
	posicoes_livres = list(range(len(grupos)))
	posicoes = []
	for grupo in grupos:
		escolhida = None
		if tem_nee(grupo):
			# Procura a primeira posição livre longe de portas e janelas.
			for posicao in posicoes_livres:
				if not perto_distração(posicao, total_filas, posporta, posjanelas):
					escolhida = posicao
					break
		if escolhida is None:
			escolhida = posicoes_livres[0]  # a primeira livre
		posicoes_livres.remove(escolhida)
		posicoes.append(escolhida)
	return posicoes

def gerar_planta(alunos):
	if not alunos:
		return []

	ordenados = sorted(alunos, key=lambda aluno: aluno.media)
	conversadores = []
	nao_conversadores = []
	for aluno in ordenados:
		if aluno.conversador:
			conversadores.append(aluno)
		else:
			nao_conversadores.append(aluno)
	grupos = []
	while conversadores and nao_conversadores:
		grupos.append([nao_conversadores.pop(0), conversadores.pop()])
	while len(nao_conversadores) >= 2:
		grupos.append([nao_conversadores.pop(0), nao_conversadores.pop()])
	for aluno in conversadores + nao_conversadores:
		grupos.append([aluno])

	grupos.sort(key=ordem_da_mesa)
	# Cada lugar é identificado por uma coordenada (fila, coluna), começando em 1.
	lugares = {}
	for indice_grupo, grupo in enumerate(grupos):
		fila = indice_grupo // 3 + 1
		primeira_coluna = (indice_grupo % 3) * 2 + 1
		for deslocamento, aluno in enumerate(grupo):
			lugares[(fila, primeira_coluna + deslocamento)] = aluno

	planta = []
	for numero_fila in range(1, (len(grupos) + 2) // 3 + 1):
		fila = []
		for coluna in range(1, 7):
			fila.append(lugares.get((numero_fila, coluna)))
		planta.append(fila)
	return planta


def mostrar_planta(planta):
	if not planta:
		print("Não há alunos para apresentar.")
		return

	print("\nPlanta da sala (frente da sala na Fila 1):")
	print("       " + " | ".join(f"Col. {n}" for n in range(1, 7)))
	print("       " + " | ".join("------" for _ in range(6)))
	for numero, fila in enumerate(planta, start=1):
		lugares = [aluno.nome if aluno else "—" for aluno in fila]
		print(f"Fila {numero}: " + " | ".join(f"{nome:<6}" for nome in lugares))


def main():
	while True:
		try:
			quantidade = int(input("Número de alunos: "))
			if quantidade < 0:
				raise ValueError
			break
		except ValueError:
			print("Introduza um número inteiro não negativo.")

	alunos = []
	for numero in range(1, quantidade + 1):
		nome = input(f"Nome do aluno {numero}: ").strip() or f"Aluno {numero}"
		while True:
			try:
				media = float(input(f"Média anual de {nome}: ").replace(",", "."))
				if 0 <= media <= 200:
					break
				print("Média inválida. Introduza um valor entre 0 e 200.")
			except ValueError:
				print("Média inválida. Introduza um valor entre 0 e 200.")
		while True:
			resposta = input(f"{nome} tem miopia? (s/n): ").strip().lower()
			if resposta in {"s", "sim", "n", "não", "nao"}:
				break
			print("Resposta inválida. Introduza s ou n.")
		while True:
			conversador = input(f"{nome} é conversador? (s/n): ").strip().lower()
			if conversador in {"s", "sim", "n", "não", "nao"}:
				break
			print("Resposta inválida. Introduza s ou n.")
		while True:
			try:
				altura = float(input(f"Altura de {nome} (em metros): ").replace(",", "."))
				if 0 <= altura <= 2.5:  # Assuming a reasonable maximum height
					break
				else:
					print("Altura inválida. Introduza um valor entre 0 e 2.5.")
			except ValueError:
				print("Altura inválida. Introduza um valor entre 0 e 2.5.")
		while True:
			audição = input(f"{nome} tem problemas de audição? (s/n): ").strip().lower()
			if audição in {"s", "sim", "n", "não", "nao"}:
				break
			print("Resposta inválida. Introduza s ou n.")
		while True:
			nee = input(f"{nome} tem necessidades educativas especiais? (s/n): ").strip().lower()
			if nee in {"s", "sim", "n", "não", "nao"}:
				break
			print("Resposta inválida. Introduza s ou n.")
		alunos.append(Aluno(nome, media, resposta in {"s", "sim"}, conversador in {"s", "sim"}, altura, audição in {"s", "sim"}, nee in {"s", "sim"}))

	mostrar_planta(gerar_planta(alunos))


if __name__ == "__main__":
	main()
