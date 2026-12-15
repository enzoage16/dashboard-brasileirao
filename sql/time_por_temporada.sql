-- Aproveitamento de um clube (:time) em casa e fora, temporada a temporada
WITH jogos AS (
    SELECT temporada, 'casa' AS local, pontos_mandante AS pontos, gols_mandante AS gols_pro, gols_visitante AS gols_contra
    FROM partidas WHERE mandante = :time
    UNION ALL
    SELECT temporada, 'fora', pontos_visitante, gols_visitante, gols_mandante
    FROM partidas WHERE visitante = :time
)
SELECT
    temporada,
    ROUND(100.0 * SUM(CASE WHEN local = 'casa' THEN pontos END) / (3 * SUM(local = 'casa')), 1) AS aprov_casa,
    ROUND(100.0 * SUM(CASE WHEN local = 'fora' THEN pontos END) / (3 * SUM(local = 'fora')), 1) AS aprov_fora,
    SUM(pontos)                                                                                 AS pontos,
    SUM(gols_pro) - SUM(gols_contra)                                                            AS saldo
FROM jogos
GROUP BY temporada
ORDER BY temporada;
