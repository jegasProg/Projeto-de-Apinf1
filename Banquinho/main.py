from flask import Flask, render_template, request, redirect
import sqlite3

conexao = sqlite3.connect("bancoDADOS.db")
cursor = conexao.cursor()
cursor.execute("""CREATE TABLE IF NOT EXISTS alunos (
    numero_interno INTEGER PRIMARY KEY,
    nome TEXT NOT NULL,
    media FLOAT NOT NULL,
    altura FLOAT NOT NULL,
    dificuldades TEXT
    )""")

conexao.commit()
conexao.close()


app = Flask(__name__, static_folder='ficheiroshtml', static_url_path='/static')

def ligar_bd():
    return sqlite3.connect("bancoDADOS.db")

@app.route('/')

def inicio():
    return render_template('home.html')


@app.route('/adicionar_aluno', methods=['POST'])

def adicionar_aluno():
    numerointerno = request.form['numero_interno']
    nome = request.form['nome']
    media = float(request.form['media'])
    altura = float(request.form['altura'])
    dificuldades = request.form['dificuldades']

    conexao = ligar_bd()
    cursor = conexao.cursor()

    cursor.execute("""
        INSERT INTO alunos
        (nome, media, altura, dificuldades)
        VALUES (?,?, ?, ?, ?)
    """, (numerointerno,nome, media, altura, dificuldades))

    conexao.commit()
    conexao.close()

    return redirect('/')


if __name__ == "__main__":
    app.run(debug=True)

    


