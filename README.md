# Fator casa no Brasileirão (2003–2024)

Análise de dados de **8.785 partidas** da Série A do Brasileirão para responder: **quanto vale jogar em casa?** E, em destaque: **a grama sintética da Arena da Baixada aumentou a vantagem do Athletico-PR?**

**[Ver o dashboard online](https://enzoage16.github.io/dashboard-brasileirao/)**

![Dashboard](docs/dashboard.png)

## Principais descobertas

1. **Jogar em casa vale quase o dobro dos pontos.** O mandante faz em média 1,75 ponto por jogo, contra 0,98 do visitante, e vence 49,6% das partidas (o visitante, 24,0%).
2. **O fator casa está diminuindo.** De 2003 a 2019 o mandante vencia 50,5% dos jogos. Em 2020, com estádios vazios, foram 45,0%, e a vantagem não voltou com o público: a média de 2020 a 2024 é 45,8%.
3. **O Athletico-PR é o clube que mais depende do mando** entre os 23 com 8+ temporadas na Série A: 64,4% de aproveitamento em casa contra 30,0% fora.
4. **A hipótese da grama sintética não se confirmou.** Depois de 2016, o aproveitamento na Baixada caiu (65,5% → 62,7%). A diferença entre casa e fora diminuiu, mas na mesma proporção que a liga inteira: a vantagem extra do Athletico em relação à média ficou em +8,8 p.p. antes e +8,6 p.p. depois.

> O ponto 4 mostra por que é importante ter um **grupo de comparação**. Olhando só a temporada de 2016 (84,2% em casa), a conclusão seria o oposto.

## Como funciona

```
CSV público ──► pandas (tratamento) ──► SQLite ──► consultas SQL ──► dados.json ──► dashboard (Chart.js)
```

| Etapa | Arquivo | O que faz |
|---|---|---|
| Tratamento | `pipeline.py` | Converte datas, corrige a temporada 2020 (que terminou em fev/2021), calcula resultado e pontos, padroniza os 4 nomes da Arena da Baixada |
| Banco | `dados/brasileirao.db` | Tabela `partidas` no SQLite |
| Análises | `sql/*.sql` | CTEs, `UNION ALL` (cada jogo vira uma linha por clube), agregações condicionais e `RANK()` |
| Visualização | `docs/` (servida pelo GitHub Pages) | HTML, CSS e JavaScript puro, com Chart.js e tabelas acessíveis para cada gráfico |

## Como rodar

```bash
python -m venv .venv
.venv\Scripts\activate           # Windows  (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt

python pipeline.py               # baixa os dados, monta o banco e gera docs/dados.json
python -m http.server -d docs    # abre em http://localhost:8000
```

Testes do tratamento e das consultas SQL:

```bash
pytest
```

## Fonte dos dados

[Brasileirao_Dataset](https://github.com/adaoduque/Brasileirao_Dataset), uma base pública com todas as partidas da Série A desde 2003.

## O que aprendi

- Montar um pipeline de dados completo, do dado bruto ao gráfico
- Escrever SQL analítico: transformar uma tabela de jogos em uma visão por clube com `UNION ALL` e calcular rankings com funções de janela
- Cuidar de detalhes que mudam o resultado: a temporada que atravessou o ano, um estádio com 4 nomes, o ano em que o clube estava na Série B
- Testar uma hipótese com grupo de comparação e aceitar quando os dados dizem "não"
