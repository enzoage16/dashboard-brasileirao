-- Athletico-PR: antes x depois da grama sintética na Arena da Baixada.
-- "casa_baixada" considera só jogos de mando na Baixada (exclui Vila Capanema etc.).
-- Os jogos fora de casa servem de comparação: mostram se o time como um todo melhorou.
WITH jogos AS (
    SELECT temporada,
           CASE WHEN na_baixada = 1 THEN 'casa_baixada' ELSE 'casa_outro_estadio' END AS local,
           pontos_mandante AS pontos, gols_mandante AS gols_pro, gols_visitante AS gols_contra,
           resultado = 'M' AS vitoria
    FROM partidas WHERE mandante = 'Athletico-PR'
    UNION ALL
    SELECT temporada, 'fora', pontos_visitante, gols_visitante, gols_mandante, resultado = 'V'
    FROM partidas WHERE visitante = 'Athletico-PR'
)
SELECT
    CASE WHEN temporada < :ano_sintetico THEN 'grama natural' ELSE 'grama sintética' END AS periodo,
    local,
    COUNT(*)                                       AS jogos,
    COUNT(DISTINCT temporada)                      AS temporadas,
    ROUND(100.0 * SUM(pontos) / (3 * COUNT(*)), 1) AS aproveitamento,
    ROUND(100.0 * AVG(vitoria), 1)                 AS pct_vitorias,
    ROUND(AVG(gols_pro), 2)                        AS gols_pro_por_jogo,
    ROUND(AVG(gols_contra), 2)                     AS gols_contra_por_jogo
FROM jogos
WHERE local != 'casa_outro_estadio'
GROUP BY periodo, local
ORDER BY periodo DESC, local;
