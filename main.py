from flask import Flask, request, jsonify, send_from_directory, session, redirect
import json
import os
import sqlite3
from urllib.parse import urlencode

import msal

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))
except ImportError:
    print("AVISO: falta instalar o python-dotenv (pip3 install python-dotenv). "
          "O ficheiro .env NÃO foi lido.")

from ger_planta import Aluno, gerar_planta

DB = "bancoDADOS.db"

# Os ficheiros do site ficam na pasta "ficheiroshtml" e são servidos na raiz
app = Flask(__name__, static_folder="ficheiroshtml", static_url_path="")
app.secret_key = os.environ.get("SECRET_KEY", "muda-esta-chave-secreta")

# ---- Configuração do login Microsoft (ver instruções do Azure) ----
MS_CLIENT_ID = os.environ.get("MS_CLIENT_ID", "")
MS_CLIENT_SECRET = os.environ.get("MS_CLIENT_SECRET", "")
MS_TENANT = os.environ.get("MS_TENANT", "common")   # ou o ID do tenant da escola
MS_AUTHORITY = f"https://login.microsoftonline.com/{MS_TENANT}"
MS_REDIRECT_URI = "http://localhost:5001/auth/callback"
MS_SCOPES = ["User.Read"]
FLOWS = {}   # logins em curso, guardados no servidor (não dependem do cookie)


print("Login Microsoft configurado:", "SIM" if (MS_CLIENT_ID and MS_CLIENT_SECRET) else "NÃO (faltam MS_CLIENT_ID / MS_CLIENT_SECRET)")
print("Tenant:", MS_TENANT)


def erro_login(detalhe):
    """Mostra o motivo real no terminal e na página de login."""
    detalhe = str(detalhe)
    print("ERRO LOGIN MICROSOFT:", detalhe)
    return redirect("/?" + urlencode({"erro": "login", "detalhe": detalhe[:300]}))


def app_msal():
    return msal.ConfidentialClientApplication(
        MS_CLIENT_ID, authority=MS_AUTHORITY, client_credential=MS_CLIENT_SECRET)


def ligar_bd():
    conexao = sqlite3.connect(DB)
    conexao.row_factory = sqlite3.Row
    return conexao


def criar_tabela():
    conexao = ligar_bd()
    conexao.execute("""CREATE TABLE IF NOT EXISTS alunos (
        numero_interno INTEGER PRIMARY KEY,
        nome TEXT NOT NULL,
        media FLOAT NOT NULL,
        altura FLOAT NOT NULL,
        dificuldades TEXT
    )""")
    # Colunas novas (também atualiza bases de dados antigas)
    existentes = {c["name"] for c in conexao.execute("PRAGMA table_info(alunos)")}
    novas = {
        "turma": "TEXT NOT NULL DEFAULT ''",
        "miopia": "INTEGER NOT NULL DEFAULT 0",
        "conversador": "INTEGER NOT NULL DEFAULT 0",
        "audicao": "INTEGER NOT NULL DEFAULT 0",
    }
    for nome, definicao in novas.items():
        if nome not in existentes:
            conexao.execute(f"ALTER TABLE alunos ADD COLUMN {nome} {definicao}")
    # Todas as plantas guardadas (cada gravação é uma entrada nova)
    ja_existe = conexao.execute(
        "SELECT 1 FROM sqlite_master WHERE name = 'historico_plantas'").fetchone()
    conexao.execute("""CREATE TABLE IF NOT EXISTS historico_plantas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        turma TEXT NOT NULL,
        planta TEXT NOT NULL,
        guardada_em TEXT NOT NULL,
        guardada_por TEXT NOT NULL
    )""")
    # Na primeira vez, traz as plantas que já estavam guardadas
    antiga = conexao.execute("SELECT 1 FROM sqlite_master WHERE name = 'plantas'").fetchone()
    if antiga and not ja_existe:
        conexao.execute("""INSERT INTO historico_plantas (turma, planta, guardada_em, guardada_por)
                           SELECT turma, planta, guardada_em, guardada_por
                           FROM plantas ORDER BY guardada_em""")
    conexao.execute("""CREATE TABLE IF NOT EXISTS sugestoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        turma TEXT NOT NULL,
        planta TEXT NOT NULL,
        comentario TEXT NOT NULL,
        autor TEXT NOT NULL,
        autor_id TEXT NOT NULL,
        criada_em TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'pendente',
        decidida_por TEXT NOT NULL DEFAULT ''
    )""")
    conexao.execute("""CREATE TABLE IF NOT EXISTS direcoes (
        utilizador TEXT NOT NULL,
        turma TEXT NOT NULL,
        PRIMARY KEY (utilizador, turma)
    )""")
    # Cada turma só pode ter um diretor
    if "nome" not in {c["name"] for c in conexao.execute("PRAGMA table_info(direcoes)")}:
        conexao.execute("ALTER TABLE direcoes ADD COLUMN nome TEXT NOT NULL DEFAULT ''")
    conexao.execute("""DELETE FROM direcoes WHERE rowid NOT IN
                       (SELECT MIN(rowid) FROM direcoes GROUP BY turma)""")
    conexao.execute("CREATE UNIQUE INDEX IF NOT EXISTS um_diretor ON direcoes (turma)")
    # Limpa sugestões que já tinham sido retiradas pelo próprio autor
    conexao.execute("""DELETE FROM sugestoes WHERE estado = 'aceite'
                       OR (estado = 'recusada' AND decidida_por = autor)""")
    conexao.commit()
    conexao.close()


criar_tabela()


def linha_para_dict(l):
    return {
        "id": l["numero_interno"], "nome": l["nome"], "media": l["media"],
        "altura": l["altura"], "dificuldades": l["dificuldades"] or "",
        "miopia": bool(l["miopia"]), "conversador": bool(l["conversador"]),
        "audicao": bool(l["audicao"]),
    }


@app.before_request
def proteger():
    """Páginas e API só para quem iniciou sessão (index.html, CSS e JS são públicos)."""
    # 127.0.0.1 e localhost têm cookies diferentes: usar sempre localhost
    if request.host.split(":")[0] == "127.0.0.1":
        destino = request.path
        if request.query_string:
            destino += "?" + request.query_string.decode()
        return redirect("http://localhost:5001" + destino)

    p = request.path
    if p.startswith("/api/") and "user" not in session:
        return jsonify(erro="Sessão não iniciada."), 401
    if p.endswith(".html") and p != "/index.html" and "user" not in session:
        return redirect("/")


@app.route("/login/microsoft")
def login_microsoft():
    if not MS_CLIENT_ID or not MS_CLIENT_SECRET:
        return redirect("/?erro=config")
    flow = app_msal().initiate_auth_code_flow(
        MS_SCOPES, redirect_uri=MS_REDIRECT_URI, prompt="select_account")
    FLOWS[flow["state"]] = flow
    return redirect(flow["auth_uri"])


@app.route("/auth/callback")
def auth_callback():
    if request.args.get("error"):
        return erro_login(request.args.get("error_description") or request.args["error"])
    flow = FLOWS.pop(request.args.get("state", ""), None)
    if not flow:
        return redirect("/?erro=sessao")
    try:
        resultado = app_msal().acquire_token_by_auth_code_flow(flow, request.args)
    except ValueError as e:
        return erro_login(e)
    if "error" in resultado:
        return erro_login(resultado.get("error_description") or resultado["error"])
    dados = resultado.get("id_token_claims", {})
    session["user"] = {"nome": dados.get("name", ""),
                       "email": dados.get("preferred_username", "")}
    return redirect("/home.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect("/")


@app.route("/api/me")
def api_me():
    return jsonify(session.get("user", {}))


@app.route("/")
def inicio():
    return send_from_directory(app.static_folder, "index.html")


@app.route("/api/alunos", methods=["GET"])
def listar_alunos():
    turma = request.args.get("turma", "")
    conexao = ligar_bd()
    linhas = conexao.execute(
        "SELECT * FROM alunos WHERE turma = ? ORDER BY nome", (turma,)).fetchall()
    conexao.close()
    return jsonify([linha_para_dict(l) for l in linhas])


@app.route("/api/alunos", methods=["POST"])
def adicionar_aluno():
    d = request.get_json(silent=True) or {}
    try:
        nome = str(d["nome"]).strip()
        turma = str(d["turma"]).strip()
        media = float(d["media"])
        altura = float(d["altura"])
    except (KeyError, ValueError, TypeError):
        return jsonify(erro="Dados inválidos."), 400
    if not nome or not turma:
        return jsonify(erro="Indique o nome e a turma."), 400
    if not (0 <= media <= 200 and media.is_integer()):
        return jsonify(erro="A média deve ser um número inteiro de 0 a 200 (ex.: 19,5 valores = 195)."), 400
    if not 0 < altura <= 2.5:
        return jsonify(erro="A altura deve estar entre 0 e 2,5 metros."), 400

    conexao = ligar_bd()
    conexao.execute(
        """INSERT INTO alunos
           (nome, media, altura, dificuldades, turma, miopia, conversador, audicao)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (nome, media, altura, str(d.get("dificuldades", "")), turma,
         int(bool(d.get("miopia"))), int(bool(d.get("conversador"))),
         int(bool(d.get("audicao")))))
    conexao.commit()
    conexao.close()
    return jsonify(ok=True), 201


@app.route("/api/alunos/<int:aluno_id>", methods=["DELETE"])
def remover_aluno(aluno_id):
    conexao = ligar_bd()
    conexao.execute("DELETE FROM alunos WHERE numero_interno = ?", (aluno_id,))
    conexao.commit()
    conexao.close()
    return jsonify(ok=True)


@app.route("/api/gerar_planta", methods=["POST"])
def api_gerar_planta():
    d = request.get_json(silent=True) or {}
    turma = str(d.get("turma", "")).strip()

    conexao = ligar_bd()
    linhas = conexao.execute("SELECT * FROM alunos WHERE turma = ?", (turma,)).fetchall()
    conexao.close()
    if not linhas:
        return jsonify(erro="Esta turma ainda não tem alunos."), 400

    alunos = [Aluno(l["nome"], l["media"], bool(l["miopia"]), bool(l["conversador"]),
                    l["altura"], bool(l["audicao"])) for l in linhas]
    planta = gerar_planta(alunos)

    return jsonify(planta=[
        [None if a is None else {
            "nome": a.nome, "miopia": a.miopia, "conversador": a.conversador,
            "audicao": a.audicao}
         for a in fila] for fila in planta])


def planta_valida(planta):
    return bool(isinstance(planta, list) and planta and all(
        isinstance(fila, list) and len(fila) == 6 and all(
            a is None or (isinstance(a, dict) and isinstance(a.get("nome"), str))
            for a in fila) for fila in planta))


def eu():
    u = session["user"]
    return (u.get("email") or u.get("nome", "")).lower()


@app.route("/api/sugestoes", methods=["GET"])
def listar_sugestoes():
    conexao = ligar_bd()
    linhas = conexao.execute(
        "SELECT * FROM sugestoes ORDER BY estado = 'pendente' DESC, id DESC").fetchall()
    diretor_de = {l["turma"] for l in conexao.execute(
        "SELECT turma FROM direcoes WHERE utilizador = ?", (eu(),))}
    conexao.close()
    lista = []
    for l in linhas:
        s = dict(l)
        s["sou_diretor"] = s["turma"] in diretor_de
        s["minha"] = s.pop("autor_id") == eu()
        s["planta"] = json.loads(s["planta"])
        lista.append(s)
    return jsonify(lista)


@app.route("/api/sugestoes", methods=["POST"])
def criar_sugestao():
    d = request.get_json(silent=True) or {}
    turma = str(d.get("turma", "")).strip()
    planta = d.get("planta")
    if not turma or not planta_valida(planta):
        return jsonify(erro="Planta inválida."), 400
    conexao = ligar_bd()
    conexao.execute(
        """INSERT INTO sugestoes (turma, planta, comentario, autor, autor_id, criada_em)
           VALUES (?, ?, ?, ?, ?, datetime('now'))""",
        (turma, json.dumps(planta), str(d.get("comentario", "")).strip()[:300],
         session["user"].get("nome", ""), eu()))
    conexao.commit()
    conexao.close()
    return jsonify(ok=True), 201


@app.route("/api/sugestoes/<int:sugestao_id>/<any(aceitar, recusar):acao>", methods=["POST"])
def decidir_sugestao(sugestao_id, acao):
    conexao = ligar_bd()
    try:
        s = conexao.execute("SELECT * FROM sugestoes WHERE id = ?", (sugestao_id,)).fetchone()
        if not s:
            return jsonify(erro="Sugestão não encontrada."), 404
        # O autor retira a sua sugestão: é apagada
        if acao == "recusar" and s["autor_id"] == eu():
            apagou = conexao.execute(
                "DELETE FROM sugestoes WHERE id = ? AND estado = 'pendente'", (sugestao_id,)).rowcount
            conexao.commit()
            if not apagou:
                return jsonify(erro="Esta sugestão já foi decidida."), 409
            return jsonify(ok=True)
        # O diretor de turma decide todas (incluindo as suas)
        if not sou_diretor(conexao, s["turma"]):
            return jsonify(erro="Só o diretor de turma pode decidir esta sugestão."), 403
        nome = session["user"].get("nome", "")
        mudou = conexao.execute(
            "UPDATE sugestoes SET estado = ?, decidida_por = ? WHERE id = ? AND estado = 'pendente'",
            ("aceite" if acao == "aceitar" else "recusada", nome, sugestao_id)).rowcount
        if not mudou:
            return jsonify(erro="Esta sugestão já foi decidida."), 409
        if acao == "aceitar":   # passa a ser a planta atual da turma
            conexao.execute(
                """INSERT INTO historico_plantas (turma, planta, guardada_em, guardada_por)
                   VALUES (?, ?, datetime('now'), ?)""", (s["turma"], s["planta"], nome))
            # já está no histórico: sai da lista de sugestões
            conexao.execute("DELETE FROM sugestoes WHERE id = ?", (sugestao_id,))
        conexao.commit()
        return jsonify(ok=True)
    finally:
        conexao.close()


def sou_diretor(conexao, turma):
    return conexao.execute("SELECT 1 FROM direcoes WHERE turma = ? AND utilizador = ?",
                           (turma, eu())).fetchone() is not None


@app.route("/api/plantas", methods=["GET"])
def listar_plantas():
    conexao = ligar_bd()
    linhas = conexao.execute("SELECT * FROM historico_plantas ORDER BY id DESC").fetchall()
    conexao.close()
    return jsonify([{**dict(l), "planta": json.loads(l["planta"])} for l in linhas])


@app.route("/api/plantas", methods=["POST"])
def guardar_planta():
    d = request.get_json(silent=True) or {}
    turma = str(d.get("turma", "")).strip()
    planta = d.get("planta")
    valida = planta_valida(planta)
    if not turma or not valida:
        return jsonify(erro="Planta inválida."), 400

    conexao = ligar_bd()
    if not sou_diretor(conexao, turma):
        conexao.close()
        return jsonify(erro="Só o diretor de turma pode guardar. Envie uma sugestão."), 403
    conexao.execute(
        """INSERT INTO historico_plantas (turma, planta, guardada_em, guardada_por)
           VALUES (?, ?, datetime('now'), ?)""",
        (turma, json.dumps(planta), session["user"].get("nome", "")))
    conexao.commit()
    conexao.close()
    return jsonify(ok=True)


@app.route("/api/direcoes", methods=["GET"])
def listar_direcoes():
    conexao = ligar_bd()
    linhas = conexao.execute("SELECT * FROM direcoes").fetchall()
    conexao.close()
    return jsonify(
        minhas=[l["turma"] for l in linhas if l["utilizador"] == eu()],
        ocupadas={l["turma"]: l["nome"] or l["utilizador"]
                  for l in linhas if l["utilizador"] != eu()})


@app.route("/api/direcoes", methods=["POST"])
def guardar_direcoes():
    turmas = (request.get_json(silent=True) or {}).get("turmas")
    if not isinstance(turmas, list) or not all(isinstance(t, str) and 0 < len(t) <= 20 for t in turmas):
        return jsonify(erro="Dados inválidos."), 400
    conexao = ligar_bd()
    try:
        conexao.execute("DELETE FROM direcoes WHERE utilizador = ?", (eu(),))
        conexao.executemany(
            "INSERT INTO direcoes (utilizador, turma, nome) VALUES (?, ?, ?)",
            [(eu(), t, session["user"].get("nome", "")) for t in set(turmas)])
        conexao.commit()
    except sqlite3.IntegrityError:
        return jsonify(erro="Uma dessas turmas já tem diretor. Atualize a página."), 409
    finally:
        conexao.close()
    return jsonify(ok=True)


if __name__ == "__main__":
    app.run(debug=True, port=5001)
