import sqlite3

import pandas as pd
import pytest

import pipeline


def partidas_exemplo():
    return pd.DataFrame({
        "ID": ["1", "2", "3", "4"],
        "rodata": ["1", "1", "2", "2"],
        "data": ["10/08/2020", "20/02/2021", "30/05/2021", "05/06/2021"],
        "hora": ["16:00"] * 4,
        "mandante": ["Athletico-PR", "Gremio", "Athletico-PR", "Gremio"],
        "visitante": ["Gremio", "Athletico-PR", "Gremio", "Athletico-PR"],
        "arena": [" Arena da Baixada", "Arena do Grêmio", "Vila Capanema", "Arena do Grêmio"],
        "mandante_Placar": ["2", "1", "0", "0"],
        "visitante_Placar": ["0", "1", "1", "2"],
        "mandante_Estado": ["PR", "RS", "PR", "RS"],
        "visitante_Estado": ["RS", "PR", "RS", "PR"],
    })


def test_temporada_2020_termina_em_2021():
    assert pipeline.temporada_da_data(pd.Timestamp("2021-02-25")) == 2020
    assert pipeline.temporada_da_data(pd.Timestamp("2021-05-30")) == 2021
    assert pipeline.temporada_da_data(pd.Timestamp("2019-12-08")) == 2019


def test_tratar_calcula_resultado_e_pontos():
    df = pipeline.tratar(partidas_exemplo())
    assert list(df["resultado"]) == ["M", "E", "V", "V"]
    assert list(df["pontos_mandante"]) == [3, 1, 0, 0]
    assert list(df["pontos_visitante"]) == [0, 1, 3, 3]
    assert list(df["temporada"]) == [2020, 2020, 2021, 2021]
    assert list(df["sem_publico"]) == [1, 1, 0, 0]


def test_tratar_identifica_baixada_e_limpa_espacos():
    df = pipeline.tratar(partidas_exemplo())
    assert df.loc[0, "arena"] == "Arena da Baixada"
    assert list(df["na_baixada"]) == [1, 0, 0, 0]  # Vila Capanema não conta


@pytest.fixture
def banco(tmp_path, monkeypatch):
    monkeypatch.setattr(pipeline, "BANCO", tmp_path / "teste.db")
    pipeline.carregar(pipeline.tratar(partidas_exemplo()))
    with sqlite3.connect(pipeline.BANCO) as con:
        yield con


def test_sql_aproveitamento_por_temporada(banco):
    linhas = pipeline.consultar(banco, "time_por_temporada.sql", time="Athletico-PR")
    t2020 = next(l for l in linhas if l["temporada"] == 2020)
    # 2020: venceu em casa (3 de 3) e empatou fora (1 de 3)
    assert t2020["aprov_casa"] == 100.0
    assert t2020["aprov_fora"] == pytest.approx(33.3)


def test_sql_ranking_por_time(banco):
    linhas = pipeline.consultar(banco, "por_time.sql", min_temporadas=1)
    cap = next(l for l in linhas if l["time"] == "Athletico-PR")
    # Casa: 3 + 0 pontos em 2 jogos = 50%; fora: 1 + 3 em 2 jogos = 66,7%
    assert cap["aprov_casa"] == 50.0
    assert cap["aprov_fora"] == pytest.approx(66.7)
