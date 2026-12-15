-- Aproveitamento em casa x fora de cada clube.
-- Só entram clubes com pelo menos :min_temporadas temporadas na Série A.
WITH jogos_por_time AS (
    -- Cada partida vira duas linhas: uma do mandante e uma do visitante
    SELECT temporada, mandante AS time, 'casa' AS local, pontos_mandante AS pontos FROM partidas
    UNION ALL
    SELECT temporada, visitante AS time, 'fora' AS local, pontos_visitante AS pontos FROM partidas
),
resumo AS (
    SELECT
        time,
        COUNT(DISTINCT temporada)                                                     AS temporadas,
        SUM(local = 'casa')                                                           AS jogos_casa,
        ROUND(100.0 * SUM(CASE WHEN local = 'casa' THEN pontos END) / (3 * SUM(local = 'casa')), 1) AS aprov_casa,
        ROUND(100.0 * SUM(CASE WHEN local = 'fora' THEN pontos END) / (3 * SUM(local = 'fora')), 1) AS aprov_fora
    FROM jogos_por_time
    GROUP BY time
)
SELECT
    time,
    temporadas,
    jogos_casa,
    aprov_casa,
    aprov_fora,
    ROUND(aprov_casa - aprov_fora, 1)                              AS diferenca,
    RANK() OVER (ORDER BY aprov_casa - aprov_fora DESC)            AS posicao
FROM resumo
WHERE temporadas >= :min_temporadas
ORDER BY diferenca DESC;
