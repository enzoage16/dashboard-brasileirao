-- Média da liga nos mesmos períodos, para saber se a mudança foi do Athletico ou do campeonato todo
SELECT
    CASE WHEN temporada < :ano_sintetico THEN 'grama natural' ELSE 'grama sintética' END AS periodo,
    ROUND(100.0 * AVG(pontos_mandante) / 3, 1)  AS aprov_casa,
    ROUND(100.0 * AVG(pontos_visitante) / 3, 1) AS aprov_fora
FROM partidas
GROUP BY periodo
ORDER BY periodo DESC;
