"""Pipeline de dados do dashboard "Fator casa no Brasileirão".

Etapas:
  1. baixar   - baixa o CSV público de partidas (2003 em diante)
  2. tratar   - limpa e enriquece os dados com pandas
  3. carregar - grava a tabela `partidas` em um banco SQLite
  4. analisar - roda as consultas da pasta sql/ e gera docs/dados.json

Uso:  python pipeline.py
"""
import json
import sqlite3
import urllib.request
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).parent
PASTA_DADOS = RAIZ / "dados"
CSV_PARTIDAS = PASTA_DADOS / "campeonato-brasileiro-full.csv"
BANCO = PASTA_DADOS / "brasileirao.db"
PASTA_SQL = RAIZ / "sql"
SAIDA_JSON = RAIZ / "docs" / "dados.json"

URL_PARTIDAS = (
    "https://raw.githubusercontent.com/adaoduque/Brasileirao_Dataset/master/campeonato-brasileiro-full.csv"
)

# Nomes que a Arena da Baixada já teve na base
NOMES_BAIXADA = {"Estádio Joaquim Américo Guimarães", "Arena da Baixada", "Kyocera Arena", "Ligga Arena"}
ANO_GRAMA_SINTETICA = 2016


def baixar() -> None:
    PASTA_DADOS.mkdir(exist_ok=True)
    if CSV_PARTIDAS.exists():
        print(f"[baixar] usando arquivo existente: {CSV_PARTIDAS.name}")
        return
    print("[baixar] baixando partidas...")
    urllib.request.urlretrieve(URL_PARTIDAS, CSV_PARTIDAS)


def temporada_da_data(data: pd.Timestamp) -> int:
    """A temporada 2020 foi adiada pela pandemia e terminou em fevereiro de 2021."""
    if data.year == 2021 and data.month <= 3:
        return 2020
    return data.year


def tratar(df: pd.DataFrame) -> pd.DataFrame:
    df = df.rename(columns={"rodata": "rodada", "mandante_Placar": "gols_mandante",
                            "visitante_Placar": "gols_visitante", "mandante_Estado": "estado_mandante",
                            "visitante_Estado": "estado_visitante"})
    df["data"] = pd.to_datetime(df["data"], format="%d/%m/%Y")
    df["temporada"] = df["data"].apply(temporada_da_data)
    df["arena"] = df["arena"].str.strip()
    df["gols_mandante"] = df["gols_mandante"].astype(int)
    df["gols_visitante"] = df["gols_visitante"].astype(int)

    # Resultado do ponto de vista do mandante: M = vitória do mandante, E = empate, V = vitória do visitante
    df["resultado"] = "E"
    df.loc[df["gols_mandante"] > df["gols_visitante"], "resultado"] = "M"
    df.loc[df["gols_mandante"] < df["gols_visitante"], "resultado"] = "V"
    df["pontos_mandante"] = df["resultado"].map({"M": 3, "E": 1, "V": 0})
    df["pontos_visitante"] = df["resultado"].map({"M": 0, "E": 1, "V": 3})

    # Temporada 2020 foi disputada inteira sem público nos estádios
    df["sem_publico"] = (df["temporada"] == 2020).astype(int)
    df["na_baixada"] = df["arena"].isin(NOMES_BAIXADA).astype(int)

    colunas = ["ID", "temporada", "rodada", "data", "mandante", "visitante", "gols_mandante", "gols_visitante",
               "resultado", "pontos_mandante", "pontos_visitante", "arena", "estado_mandante",
               "estado_visitante", "sem_publico", "na_baixada"]
    return df[colunas].rename(columns={"ID": "id"})


def carregar(df: pd.DataFrame) -> None:
    with sqlite3.connect(BANCO) as con:
        df.to_sql("partidas", con, if_exists="replace", index=False)
        con.execute("CREATE INDEX IF NOT EXISTS ix_temporada ON partidas (temporada)")
    print(f"[carregar] {len(df)} partidas gravadas em {BANCO.name}")


def consultar(con: sqlite3.Connection, arquivo: str, **parametros) -> list[dict]:
    sql = (PASTA_SQL / arquivo).read_text(encoding="utf-8")
    cursor = con.execute(sql, parametros)
    nomes = [c[0] for c in cursor.description]
    return [dict(zip(nomes, linha)) for linha in cursor.fetchall()]


def analisar() -> dict:
    with sqlite3.connect(BANCO) as con:
        dados = {
            "resumo": consultar(con, "resumo.sql")[0],
            "por_temporada": consultar(con, "por_temporada.sql"),
            "por_time": consultar(con, "por_time.sql", min_temporadas=8),
            "athletico_por_temporada": consultar(con, "time_por_temporada.sql", time="Athletico-PR"),
            "athletico_periodos": consultar(con, "athletico_periodos.sql", ano_sintetico=ANO_GRAMA_SINTETICA),
            "liga_periodos": consultar(con, "liga_periodos.sql", ano_sintetico=ANO_GRAMA_SINTETICA),
        }
    dados["ano_grama_sintetica"] = ANO_GRAMA_SINTETICA
    SAIDA_JSON.parent.mkdir(exist_ok=True)
    SAIDA_JSON.write_text(json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"[analisar] resultados salvos em {SAIDA_JSON.relative_to(RAIZ)}")
    return dados


def main() -> None:
    baixar()
    df = tratar(pd.read_csv(CSV_PARTIDAS, dtype=str))
    print(f"[tratar] {len(df)} partidas, temporadas {df['temporada'].min()} a {df['temporada'].max()}")
    carregar(df)
    analisar()


if __name__ == "__main__":
    main()
