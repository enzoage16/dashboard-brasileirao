-- Números gerais de todas as temporadas
SELECT
    COUNT(*)                                                      AS jogos,
    MIN(temporada)                                                AS primeira_temporada,
    MAX(temporada)                                                AS ultima_temporada,
    ROUND(100.0 * SUM(resultado = 'M') / COUNT(*), 1)             AS pct_vitoria_mandante,
    ROUND(100.0 * SUM(resultado = 'E') / COUNT(*), 1)             AS pct_empate,
    ROUND(100.0 * SUM(resultado = 'V') / COUNT(*), 1)             AS pct_vitoria_visitante,
    ROUND(AVG(gols_mandante), 2)                                  AS gols_mandante_por_jogo,
    ROUND(AVG(gols_visitante), 2)                                 AS gols_visitante_por_jogo,
    ROUND(AVG(pontos_mandante), 2)                                AS pontos_mandante_por_jogo,
    ROUND(AVG(pontos_visitante), 2)                               AS pontos_visitante_por_jogo
FROM partidas;
