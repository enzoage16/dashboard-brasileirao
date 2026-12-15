// Lê o dados.json gerado pelo pipeline e monta textos, tabelas e gráficos.
const COR = { casa: "#338ced", fora: "#e76624", cap: "#eb6263", fraco: "#8b949e", grade: "#21262d", faixa: "rgba(139,148,158,0.16)" };
const TIME = "Athletico-PR";

const fmt = (n, casas = 1) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const pct = (n) => `${fmt(n)}%`;
const media = (lista) => lista.reduce((a, b) => a + b, 0) / lista.length;

Chart.defaults.color = COR.fraco;
Chart.defaults.borderColor = COR.grade;
Chart.defaults.font.family = "Inter, system-ui, sans-serif";

// Plugin simples: pinta uma faixa de fundo entre dois rótulos do eixo X
const faixaPlugin = {
  id: "faixa",
  beforeDatasetsDraw(chart, _args, opts) {
    if (!opts || opts.de == null) return;
    const { ctx, chartArea, scales } = chart;
    const largura = scales.x.getPixelForValue(1) - scales.x.getPixelForValue(0);
    const x1 = scales.x.getPixelForValue(opts.de) - largura / 2;
    const x2 = scales.x.getPixelForValue(opts.ate) + largura / 2;
    ctx.save();
    ctx.fillStyle = COR.faixa;
    ctx.fillRect(Math.max(x1, chartArea.left), chartArea.top, Math.min(x2, chartArea.right) - Math.max(x1, chartArea.left), chartArea.bottom - chartArea.top);
    ctx.restore();
  },
};
Chart.register(faixaPlugin);

function tabela(el, colunas, linhas, realce) {
  const cab = colunas.map((c) => `<th class="${c.num ? "num" : ""}">${c.titulo}</th>`).join("");
  const corpo = linhas.map((l) => `<tr class="${realce && realce(l) ? "realce" : ""}">${
    colunas.map((c) => `<td class="${c.num ? "num" : ""} ${c.classe ? c.classe(l) : ""}">${c.valor(l)}</td>`).join("")
  }</tr>`).join("");
  document.getElementById(el).innerHTML = `<table><thead><tr>${cab}</tr></thead><tbody>${corpo}</tbody></table>`;
}

function linhaOpcoes(sufixo, extra = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.parsed.y == null ? "-" : fmt(c.parsed.y) + sufixo}` } },
      ...extra,
    },
    scales: {
      x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 12 } },
      y: { beginAtZero: true, ticks: { callback: (v) => v + sufixo } },
    },
  };
}

function serie(rotulo, valores, cor) {
  return { label: rotulo, data: valores, borderColor: cor, backgroundColor: cor, borderWidth: 2,
           pointRadius: 0, pointHoverRadius: 5, tension: 0.25, spanGaps: false };
}

function montar(d) {
  const r = d.resumo;

  // ---------- Cabeçalho e KPIs ----------
  const razao = r.pontos_mandante_por_jogo / r.pontos_visitante_por_jogo;
  document.getElementById("h-razao").textContent = razao >= 1.7 ? "quase o dobro" : `${fmt(razao)}x`;
  document.getElementById("lead").innerHTML =
    `Em <strong>${r.jogos.toLocaleString("pt-BR")} partidas</strong> do Brasileirão entre ${r.primeira_temporada} e ${r.ultima_temporada}, ` +
    `o mandante fez em média <strong>${fmt(r.pontos_mandante_por_jogo, 2)} pontos por jogo</strong>, contra ` +
    `<strong>${fmt(r.pontos_visitante_por_jogo, 2)}</strong> do visitante.`;

  const kpis = [
    ["vitórias", pct(r.pct_vitoria_mandante), pct(r.pct_vitoria_visitante), `empates: ${pct(r.pct_empate)}`],
    ["pontos por jogo", fmt(r.pontos_mandante_por_jogo, 2), fmt(r.pontos_visitante_por_jogo, 2), "3 por vitória, 1 por empate"],
    ["gols por jogo", fmt(r.gols_mandante_por_jogo, 2), fmt(r.gols_visitante_por_jogo, 2), `${pct((r.gols_mandante_por_jogo / r.gols_visitante_por_jogo - 1) * 100)} a mais em casa`],
  ];
  document.getElementById("kpis").innerHTML = kpis.map(([rot, casa, fora, sub]) => `
    <div class="kpi"><div class="rotulo">${rot} · <span style="color:${COR.casa}">mandante</span> vs <span style="color:${COR.fora}">visitante</span></div>
      <div class="valores"><span class="v">${casa}</span><span class="vs">vs</span><span class="v2">${fora}</span></div>
      <div class="sub">${sub}</div></div>`).join("");

  // ---------- Por temporada ----------
  const t = d.por_temporada;
  const anos = t.map((x) => String(x.temporada));
  const antes = t.filter((x) => x.temporada < 2020).map((x) => x.pct_vitoria_mandante);
  const depois = t.filter((x) => x.temporada >= 2020).map((x) => x.pct_vitoria_mandante);
  const t2020 = t.find((x) => x.temporada === 2020);
  document.getElementById("txt-temporadas").innerHTML =
    `De 2003 a 2019, o mandante venceu em média <strong>${pct(media(antes))}</strong> dos jogos. ` +
    `Em 2020, com os estádios vazios, foram <strong>${pct(t2020.pct_vitoria_mandante)}</strong>. E a vantagem não voltou com o público: ` +
    `de 2020 a 2024 a média ficou em <strong>${pct(media(depois))}</strong>.`;

  new Chart(document.getElementById("g-temporadas"), {
    type: "line",
    data: { labels: anos, datasets: [
      serie("Vitórias do mandante", t.map((x) => x.pct_vitoria_mandante), COR.casa),
      serie("Vitórias do visitante", t.map((x) => x.pct_vitoria_visitante), COR.fora),
    ] },
    options: linhaOpcoes("%", { faixa: { de: anos.indexOf("2020"), ate: anos.indexOf("2020") } }),
  });
  tabela("t-temporadas", [
    { titulo: "temporada", valor: (l) => l.temporada + (l.sem_publico ? " (sem público)" : "") },
    { titulo: "jogos", num: true, valor: (l) => l.jogos },
    { titulo: "vit. mandante", num: true, valor: (l) => pct(l.pct_vitoria_mandante) },
    { titulo: "empates", num: true, valor: (l) => pct(l.pct_empate) },
    { titulo: "vit. visitante", num: true, valor: (l) => pct(l.pct_vitoria_visitante) },
    { titulo: "pts/jogo mandante", num: true, valor: (l) => fmt(l.pontos_mandante_por_jogo, 2) },
  ], t);

  // ---------- Ranking ----------
  const rk = d.por_time;
  const cap = rk.find((x) => x.time === TIME);
  document.getElementById("txt-ranking").innerHTML =
    `Diferença entre o aproveitamento em casa e fora, em pontos percentuais. Entre ${rk.length} clubes com 8 ou mais temporadas na Série A, ` +
    `o <strong>${TIME}</strong> é o ${cap.posicao}º que mais depende do mando: <strong>${pct(cap.aprov_casa)}</strong> em casa e ` +
    `<strong>${pct(cap.aprov_fora)}</strong> fora, uma diferença de <strong>${fmt(cap.diferenca)} pontos</strong>.`;

  new Chart(document.getElementById("g-ranking"), {
    type: "bar",
    data: { labels: rk.map((x) => x.time), datasets: [{
      label: "Diferença casa − fora",
      data: rk.map((x) => x.diferenca),
      backgroundColor: rk.map((x) => (x.time === TIME ? COR.cap : COR.casa)),
      borderRadius: 4, borderSkipped: "start", barPercentage: 0.72, categoryPercentage: 1,
    }] },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: {
        label: (c) => { const x = rk[c.dataIndex]; return [` diferença: ${fmt(x.diferenca)} p.p.`, ` em casa: ${pct(x.aprov_casa)}`, ` fora: ${pct(x.aprov_fora)}`, ` temporadas: ${x.temporadas}`]; },
      } } },
      scales: {
        x: { beginAtZero: true, ticks: { callback: (v) => v + " p.p." } },
        y: { grid: { display: false }, ticks: { color: (c) => (rk[c.index] && rk[c.index].time === TIME ? COR.cap : COR.fraco),
             font: (c) => ({ weight: rk[c.index] && rk[c.index].time === TIME ? "700" : "400" }) } },
      },
    },
  });
  tabela("t-ranking", [
    { titulo: "#", num: true, valor: (l) => l.posicao },
    { titulo: "clube", valor: (l) => l.time },
    { titulo: "temporadas", num: true, valor: (l) => l.temporadas },
    { titulo: "aprov. casa", num: true, valor: (l) => pct(l.aprov_casa) },
    { titulo: "aprov. fora", num: true, valor: (l) => pct(l.aprov_fora) },
    { titulo: "diferença", num: true, valor: (l) => fmt(l.diferenca) + " p.p." },
  ], rk, (l) => l.time === TIME);

  // ---------- Athletico ----------
  const ano0 = d.por_temporada[0].temporada;
  const anoN = d.por_temporada[d.por_temporada.length - 1].temporada;
  const todosAnos = Array.from({ length: anoN - ano0 + 1 }, (_, i) => ano0 + i);
  const porAno = Object.fromEntries(d.athletico_por_temporada.map((x) => [x.temporada, x]));
  const rotulos = todosAnos.map(String);
  const sint = d.ano_grama_sintetica;

  new Chart(document.getElementById("g-athletico"), {
    type: "line",
    data: { labels: rotulos, datasets: [
      serie("Em casa", todosAnos.map((a) => (porAno[a] ? porAno[a].aprov_casa : null)), COR.casa),
      serie("Fora", todosAnos.map((a) => (porAno[a] ? porAno[a].aprov_fora : null)), COR.fora),
    ] },
    options: linhaOpcoes("%", { faixa: { de: rotulos.indexOf(String(sint)), ate: rotulos.length - 1 } }),
  });

  const ap = (periodo, local) => d.athletico_periodos.find((x) => x.periodo === periodo && x.local === local);
  const lg = (periodo) => d.liga_periodos.find((x) => x.periodo === periodo);
  const linhas = ["grama natural", "grama sintética"].map((p) => {
    const casa = ap(p, "casa_baixada"), fora = ap(p, "fora"), liga = lg(p);
    const gapCap = casa.aproveitamento - fora.aproveitamento;
    const gapLiga = liga.aprov_casa - liga.aprov_fora;
    return { p, casa, fora, gapCap, gapLiga, acima: gapCap - gapLiga,
             anos: p === "grama natural" ? `até ${sint - 1}` : `${sint} em diante` };
  });
  tabela("t-hipotese", [
    { titulo: "período", valor: (l) => `${l.p} <span style="color:${COR.fraco}">(${l.anos})</span>` },
    { titulo: "CAP na Baixada", num: true, valor: (l) => pct(l.casa.aproveitamento) },
    { titulo: "CAP fora", num: true, valor: (l) => pct(l.fora.aproveitamento) },
    { titulo: "diferença CAP", num: true, valor: (l) => fmt(l.gapCap) + " p.p." },
    { titulo: "diferença da liga", num: true, valor: (l) => fmt(l.gapLiga) + " p.p." },
    { titulo: "CAP acima da liga", num: true, valor: (l) => "+" + fmt(l.acima) + " p.p." },
  ], linhas);

  const [nat, sin] = linhas;
  const ano2016 = porAno[sint];
  document.getElementById("txt-hipotese").innerHTML =
    `A Arena da Baixada usa grama sintética desde ${sint}. A primeira temporada foi impressionante: ` +
    `<strong>${pct(ano2016.aprov_casa)}</strong> de aproveitamento em casa e só <strong>${pct(ano2016.aprov_fora)}</strong> fora. ` +
    `Mas um ano não prova nada. A pergunta é se o padrão se manteve.`;
  document.getElementById("txt-conclusao").innerHTML =
    `<strong>Hipótese não confirmada.</strong> Depois da grama sintética, o aproveitamento na Baixada caiu de ` +
    `${pct(nat.casa.aproveitamento)} para ${pct(sin.casa.aproveitamento)}. A diferença entre casa e fora também diminuiu, ` +
    `mas a da liga inteira diminuiu na mesma proporção. Descontada essa tendência, a vantagem extra do Athletico ficou praticamente igual: ` +
    `<strong>+${fmt(nat.acima)}</strong> antes e <strong>+${fmt(sin.acima)} p.p.</strong> depois. ` +
    `O Furacão sempre foi muito forte em casa, com ou sem grama sintética.`;
}

fetch("dados.json")
  .then((r) => r.json())
  .then(montar)
  .catch((e) => {
    document.getElementById("lead").textContent = "Não foi possível carregar os dados. Abra o site por um servidor (veja o README).";
    console.error(e);
  });
