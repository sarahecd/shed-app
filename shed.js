"use strict";
const $ = (s, r = document) => r.querySelector(s);
let jogos = [], reunioes = [], links = {}, eu = null; // chegam em recebe()
const calmo = matchMedia("(prefers-reduced-motion: reduce)");
const FASES = { "prototipo": "🧪 Protótipo", "vertical-slice": "🧩 Vertical slice", "demo": "🎮 Demo", "pagina-steam": "🛒 Página Steam", "early-access": "🚧 Early Access", "lancado": "🏆 1.0 lançado" };
const ORDEM = Object.keys(FASES);
const sorteia = (l) => l[Math.floor(Math.random() * l.length)];

/* A madeira é do protótipo; a partir da demo a caixa ganha a cor do jogo. */
function pinta(el, j) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(j.cor.slice(i, i + 2), 16));
  const tons = ORDEM.indexOf(j.fase) >= 2
    ? [j.cor, `color-mix(in srgb,${j.cor} 80%,#1b0f2b)`, `color-mix(in srgb,${j.cor} 55%,#1b0f2b)`, `color-mix(in srgb,${j.cor} 28%,#1b0f2b)`]
    : ["var(--m1)", "var(--m2)", "var(--m3)", "var(--m4)"];
  tons.forEach((t, i) => el.style.setProperty("--c" + (i + 1), t));
  el.style.setProperty("--cor", j.cor);
  el.style.setProperty("--letra", .299 * r + .587 * g + .114 * b > 130 ? "#1b0f2b" : "#ffffff");
}
const cria = (tag, cls, texto) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texto) e.textContent = texto; return e; };

/* ---------- Som (feito na hora, sem arquivos) ---------- */
let som = memoria.le("som") !== "nao", ac = null;
function nota(de, ate, dur, vol = .12, tipo = "triangle", espera = 0) {
  if (!som) return;
  ac ??= new AudioContext();
  const t = ac.currentTime + espera, o = ac.createOscillator(), g = ac.createGain();
  o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
const SOM = {
  pega: () => nota(180, 520, .22, .09),
  baque: () => { nota(150, 42, .2, .3, "sine"); nota(90, 50, .07, .07, "square"); },
  treme: () => [0, .07, .14, .21].forEach((t, i) => nota(210 + i * 35, 120, .05, .05, "square", t)),
  abre: () => [392, 523, 659, 784].forEach((f, i) => nota(f, f * 1.01, .38, .08, "triangle", i * .045)),
  item: (i) => nota(420 + i * 70, 640 + i * 90, .09, .06, "sine", .06 + i * .055),
  passa: () => nota(300, 360, .04, .025, "sine"),
};
const botaoSom = () => { $("#som").textContent = som ? "Som ligado" : "Som desligado"; $("#som").setAttribute("aria-pressed", som); };
$("#som").onclick = () => { som = !som; memoria.guarda("som", som ? "sim" : "nao"); botaoSom(); SOM.item(2); };
botaoSom();

/* ---------- Poeira e faíscas ---------- */
const tela = $("#po"), cx = tela.getContext("2d");
let po = [], rodando = false;
/* O desenho fica por cima de tudo, até das janelas abertas. */
const porCima = () => { if (!tela.showPopover) return; if (tela.matches(":popover-open")) tela.hidePopover(); tela.showPopover(); };
porCima();
function solta(x, y, n, cores, { forca = 7, sobe = 4, peso = .28, tam = 9, largo = 0, poeira = false } = {}) {
  if (calmo.matches) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, f = forca * (.35 + Math.random() * .65);
    po.push({ x: x + (Math.random() - .5) * largo, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f * (poeira ? .25 : 1) - sobe * Math.random(), g: peso, t: tam * (.5 + Math.random()), r: a, vr: (Math.random() - .5) * .4, v: 1, d: .012 + Math.random() * .016, c: sorteia(cores), poeira });
  }
  if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
}
let antes = 0;
function quadro(agora) {
  const k = Math.min(2.5, (agora - (antes || agora - 16)) / 16.7); antes = agora;
  if (tela.width !== innerWidth || tela.height !== innerHeight) { tela.width = innerWidth; tela.height = innerHeight; }
  cx.clearRect(0, 0, tela.width, tela.height);
  po = po.filter((p) => (p.v -= p.d * k) > 0);
  for (const p of po) {
    p.vy += p.g * k; p.vx *= .97 ** k; p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = p.poeira ? p.v * .6 : Math.min(1, p.v * 2); cx.fillStyle = p.c;
    cx.beginPath();
    if (p.poeira) cx.arc(0, 0, p.t * (2 - p.v), 0, 7); else cx.rect(-p.t / 2, -p.t / 3, p.t, p.t / 1.5);
    cx.fill(); if (!p.poeira) { cx.lineWidth = 2; cx.strokeStyle = "#1b0f2b"; cx.stroke(); }
    cx.restore();
  }
  if (po.length) requestAnimationFrame(quadro); else { rodando = false; antes = 0; }
}
const POEIRA = ["#d9b48c", "#b98a5d", "#8d6bb5"];

/* ---------- E-Gor ---------- */
const fala = (t) => { $("#fala").textContent = t; };
/* Expressões: troca a imagem e, no galpão, volta ao normal depois de um tempo. */
const POSES = ["placa", "nervoso", "espia", "coral", "amei"];
const rosto = (img, p) => { img.src = p ? `egor/${p}.png` : "egor.png"; };
addEventListener("load", () => POSES.forEach((p) => rosto(new Image(), p)));
let voltaRosto = 0;
function egor(t, pula = true, pose) {
  fala(t);
  clearTimeout(voltaRosto); rosto($(".bancada img"), pose);
  if (pose) voltaRosto = setTimeout(() => rosto($(".bancada img")), 5000);
  if (pula && !calmo.matches) $(".bancada img").animate({ translate: ["0 0", "0 8px", "0 -34px", "0 0", "0 -8px", "0 0"], scale: ["1", "1.1 .86", ".94 1.1", "1.08 .9", "1", "1"] }, { duration: 620, easing: "ease-out" });
}

/* ---------- Prateleira ---------- */
const caixas = new Map();
const achar = (id) => jogos.find((j) => j.id === id);
function montaPrateleira() {
  if (jogos.length !== caixas.size || jogos.some((j) => !caixas.has(j.id))) {
    caixas.clear(); $("#prateleira").replaceChildren();
    for (const { id } of jogos) {
      const vaga = cria("div", "vaga"), c = cria("button", "caixa");
      c.append(cria("b"), cria("span"));
      c.onclick = () => abrir(achar(id));
      c.onmouseenter = () => { SOM.passa(); c.onfocus(); };
      c.onfocus = () => { const j = achar(id); if (!ocupado && !aberto) fala(`${j.nome}, por ${j.donos.join(", ") || "alguém a definir"}.`); };
      vaga.append(c); $("#prateleira").append(vaga); caixas.set(id, c);
    }
  }
  for (const j of jogos) {
    const c = caixas.get(j.id);
    c.setAttribute("aria-label", `Abrir a caixa de ${j.nome}`);
    c.firstChild.textContent = j.emoji; c.lastChild.textContent = j.nome; pinta(c, j);
  }
}
/* As caixas perto do impacto pulam, com força pela distância. */
function sacode(c, forca = 10) {
  if (calmo.matches) return;
  const a = c.getBoundingClientRect();
  for (const o of caixas.values()) {
    if (o === c) continue;
    const b = o.getBoundingClientRect(), d = Math.hypot(a.x - b.x, a.y - b.y) / a.width, f = forca / (d + .4);
    if (f > 1.5) o.animate({ translate: ["0 0", `0 ${-f}px`, "0 0", `0 ${-f / 4}px`, "0 0"], rotate: ["0deg", `${a.x > b.x ? -f / 4 : f / 4}deg`, "0deg", "0deg", "0deg"] }, { duration: 330, delay: d * 35, easing: "ease-out" });
  }
}

/* ---------- Telão (horário de Brasília, UTC-3) ---------- */
const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
function proxima(lista = reunioes, agora = Date.now()) {
  const l = new Date(agora - 108e5);
  return lista.flatMap((r) => {
    const [h, m] = r.hora.split(":").map(Number);
    return [...Array(8).keys()].map((d) => ({ r, em: Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate() + d, h + 3, m) }));
  }).filter(({ r, em }) => em > agora && new Date(em - 108e5).getUTCDay() === r.dia).sort((a, b) => a.em - b.em)[0]?.r;
}
const hora = (r) => r.hora.replace(/^0/, "").replace(":00", "h");
function montaTelao() {
  const r = proxima();
  $("#quando").textContent = r ? `${DIAS[r.dia]}, ${hora(r)}` : jogos.length ? "Nenhuma marcada" : "…";
  $("#quem").textContent = !r ? "" : r.quem.length ? `Apresentam: ${r.quem.join(", ")}` : "Participação geral";
  const liga = $("#telao").getAttribute("aria-pressed") === "true";
  const vez = jogos.filter((j) => r && j.donos.some((d) => r.quem.includes(d)));
  for (const j of jogos) caixas.get(j.id).classList.toggle("acesa", liga && vez.includes(j));
  return vez;
}
$("#telao").onclick = () => {
  const liga = $("#telao").getAttribute("aria-pressed") !== "true";
  $("#telao").setAttribute("aria-pressed", liga);
  const vez = montaTelao();
  if (liga) vez.forEach((j, i) => { SOM.item(i); if (!calmo.matches) caixas.get(j.id).animate({ translate: ["0 0", "0 -20px", "0 0"], scale: ["1", "1.05", "1"] }, { duration: 340, delay: i * 70, easing: "ease-out" }); });
  egor(!liga ? "Escolhe uma caixa aí." : vez.length ? "Acendi as caixas de quem apresenta." : "Nessa todo mundo participa.");
};

/* ---------- O que tem dentro ---------- */
const ART = {
  build: '<rect x="6" y="6" width="40" height="40" rx="5" fill="#9061cc"/><path d="M15 6h20v13H15z" fill="#f9eef3"/><path d="M29 9v7"/><rect x="13" y="27" width="26" height="19" fill="#f5a83c"/>',
  journal: '<rect x="9" y="5" width="35" height="42" rx="4" fill="#4fae86"/><path d="M17 5v42M24 16h13M24 24h13"/>',
  card: '<rect x="8" y="9" width="36" height="38" rx="4" fill="#c98545"/><path d="M14 17h24v24H14z" fill="#f9eef3"/><rect x="18" y="4" width="16" height="9" rx="3" fill="#b9b3c9"/><path d="M19 25h14M19 33h9"/>',
  testes: '<path d="M20 5h12M22 5v15L9 41q-2 6 5 6h24q7 0 5-6L30 20V5" fill="#f9eef3"/><path d="M15 33h22l6 9q0 5-5 5H14q-6 0-5-5z" fill="#8fd694"/>',
  doc: '<path d="M11 4h21l10 10v34H11z" fill="#fff"/><path d="M32 4v10h10M18 24h17M18 32h17M18 40h10"/>',
  lista: '<rect x="7" y="5" width="38" height="42" rx="4" fill="#f5a83c"/><path d="M13 17l4 4 6-8M29 18h10M13 33l4 4 6-8M29 34h10"/>',
  fala: '<path d="M7 8h38v26H25L14 45V34H7z" fill="#8fd694"/><path d="M16 17h20M16 25h13"/>',
  ficha: '<circle cx="26" cy="26" r="20" fill="#dda6f5"/><path d="M34 17l-5 12-12 6 5-12z" fill="#f9eef3"/>',
};
function conteudo(j) {
  const t = j.testes, falta = t.atraso + t.prazo, meu = meuTeste(j.id);
  return [
    j.build ? ["build", "Baixar build", j.build.nome || "Última do ClickUp", j.build.url] : ["build", "Build", "Ainda sem link"],
    meu ? ["fala", "Dar feedback", meu.situacao === "done" ? "Já enviado. Mandar mais" : pendente(meu) ? `Seu teste: ${prazo(meu)}` : "Sem pedido agora, mas pode", () => escreve(meu)]
      : ["fala", "Feedback", eu ? "Sem card de teste no seu nome" : "Ver os cards no ClickUp", links.testes, true],
    ["journal", "Dev Journal", "Conversa e devlogs", links.canal + j.journal],
    ...(j.lista ? [["lista", "Todolist", "O que falta fazer", j.lista]] : []),
    ["card", "Card no ClickUp", "Tarefa principal", j.card],
    ["testes", "Testes", falta ? `${falta} ${falta === 1 ? "pendente" : "pendentes"}` : "Nenhum pendente", links.testes],
    ...(j.doc ? [["doc", "Mural de feedback", "Google Docs da equipe", j.doc]] : []),
    j.ficha ? ["ficha", "Ficha de visão", "No Dev Journal", links.canal + j.journal] : ["ficha", "Ficha de visão", "Vazia. Preencher no #shed", links.canal + links.shed, true],
  ];
}
function enche(j) {
  $("#selo").textContent = j.emoji;
  $("#titulo").textContent = j.nome;
  $("#sub").textContent = `por ${j.donos.join(", ")}`;
  const t = j.testes;
  const dias = reunioes.filter((r) => r.quem.some((q) => j.donos.includes(q))).map((r) => `${DIAS[r.dia]} ${hora(r)}`);
  $("#hud").replaceChildren(...[
    FASES[j.fase] ?? j.fase, dias.length && `📅 ${dias.join(" e ")}`,
    t.atraso && `🔴 ${t.atraso} em atraso`, t.prazo && `🟡 ${t.prazo} no prazo`, t.feito && `🟢 ${t.feito} ${t.feito === 1 ? "feito" : "feitos"}`,
  ].filter(Boolean).map((x) => cria("li", "", x)));
  $("#itens").replaceChildren(...conteudo(j).map(([tipo, nome, nota, url, vazio], i) => {
    const a = cria(typeof url === "function" ? "button" : url ? "a" : "div", "item" + (vazio || !url ? " vazio" : ""));
    if (typeof url === "function") a.onclick = url;
    else if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; }
    a.style.setProperty("--g", [-1.4, 1, -.6, 1.5, -1, .7, -1.2][i % 7] + "deg");
    a.innerHTML = `<svg viewBox="0 0 52 52" fill="none" stroke="#1b0f2b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[tipo]}</svg>`;
    const d = cria("div"); d.append(cria("strong", "", nome), cria("small", "", nota)); a.append(d);
    return a;
  }));
}

/* ---------- Bancada ---------- */
const meuTeste = (jogo) => { const l = eu?.testes.filter((t) => t.jogo === jogo) ?? []; return l.find(pendente) ?? l[0]; };
const pendente = (t) => t.situacao === "late" || t.situacao === "requested";
const conta = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const diaDe = (ms) => Math.floor((ms - 108e5) / 864e5);
function prazo(t) {
  if (!t.venc) return "sem prazo";
  const d = diaDe(t.venc) - diaDe(Date.now());
  return d === 0 ? "para hoje" : d === 1 ? "para amanhã" : d === -1 ? "venceu ontem" : d < 0 ? `venceu há ${-d} dias` : `até ${new Date(t.venc - 108e5).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" })}`;
}
const afaz = () => eu.testes.filter(pendente).sort((a, b) => (a.venc ?? Infinity) - (b.venc ?? Infinity));
const link = (texto, url) => { const a = cria("a", "", texto); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
function montaBancada() {
  if (!eu) { $("#resumo").textContent = $("#qfitas").textContent = "Sem dados agora"; $("#mesa").disabled = $("#balcao").disabled = true; return; }
  $("#mesa").disabled = $("#balcao").disabled = false;
  const testes = afaz(), P = { block: 0, next: 1 }, tarefas = [...eu.tarefas ?? []].sort((a, b) => (P[a.prio] ?? 2) - (P[b.prio] ?? 2));
  const temLista = eu.lista || eu.tarefas === null;
  $("#resumo").textContent = temLista && eu.tarefas ? conta(tarefas.length, "tarefa", "tarefas") : "Sua agenda";
  $("#qfitas").textContent = testes.length ? conta(testes.length, "fita", "fitas") : "Tudo devolvido";
  $("#dono").textContent = `Bancada: ${eu.nome}`;
  const r = proxima(reunioes.filter((x) => x.quem.includes(eu.nome))), g = proxima();
  $("#agenda").textContent = [r && `Você apresenta ${DIAS[r.dia].toLowerCase()}, ${hora(r)}`, g && g !== r && `Próxima reunião: ${DIAS[g.dia].toLowerCase()}, ${hora(g)}`].filter(Boolean).join(" · ");
  $("#htarefas").parentElement.hidden = !temLista;
  $("#htarefas").textContent = !eu.tarefas ? "Não consegui ler a todolist agora" : tarefas.length ? `Todolist · ${conta(tarefas.length, "tarefa", "tarefas")}` : "Todolist · tudo feito 🎉";
  $("#tarefas").replaceChildren(...tarefas.map((t, i) => {
    const li = cria("li", t.prio ?? "");
    li.style.setProperty("--g", [-1.6, 1.2, -.7, 1.7][i % 4] + "deg");
    if (t.prio) li.append(cria("small", "", t.prio === "block" ? "Bloqueia o jogo" : "Próxima build"));
    li.append(t.texto);
    return li;
  }));
  $("#alista").hidden = !eu.lista; if (eu.lista) $("#alista").href = eu.lista;
  $("#htestes").textContent = testes.length ? `${conta(testes.length, "teste", "testes")} para fazer` : "Nenhum teste pendente 🎉";
  $("#testes").replaceChildren(...testes.map((t) => {
    const li = cria("li", t.situacao), d = cria("div"), b = cria("button", "botao", "Dar feedback"), build = achar(t.jogo)?.build;
    d.append(cria("strong", "", t.nome), cria("small", "", prazo(t)));
    b.onclick = () => escreve(t); b.setAttribute("aria-label", `Dar feedback de ${t.nome}`);
    li.append(cria("b", "", t.emoji), d, ...(build ? [link("Build", build.url)] : []), b);
    return li;
  }));
}
/* Janelas: entram com mola, os papéis caem um a um. */
function mostra(dlg, pecas = []) {
  dlg.showModal(); porCima(); SOM.pega();
  if (calmo.matches) return;
  dlg.animate({ transform: ["translateY(60vh) rotate(4deg)", "none"], opacity: [0, 1] }, { duration: 420, easing: MOLA });
  pecas.forEach((e, i) => { SOM.item(Math.min(i, 8)); e.animate({ transform: ["translateY(-50px) scale(1.3) rotate(8deg)", "none"], opacity: [0, 1] }, { duration: 360, delay: 120 + i * 35, easing: MOLA, fill: "backwards" }); });
}
for (const d of document.querySelectorAll("dialog")) {
  $(".fecha", d).onclick = () => d.close();
  let dentroDela = false; // selecionar texto e soltar fora não fecha
  d.addEventListener("pointerdown", (e) => { dentroDela = e.target !== d; });
  d.addEventListener("click", (e) => { if (e.target === d && !dentroDela) d.close(); });
  d.addEventListener("close", () => { SOM.baque(); if (novos) { const n = novos; novos = null; recebe(n); } });
}
$("#mesa").onclick = () => { if (ocupado || aberto) return; egor("Mãos à obra!"); mostra($("#oficina"), [...document.querySelectorAll("#tarefas li,#testes li")]); };

/* ---------- Feedback ---------- */
let testando = null, enviando = false;
const campos = () => [...document.querySelectorAll("#form textarea")];
const chave = (t) => "feedback:" + t.id;
const avisa = (t, ruim = false) => { $("#aviso").textContent = t; $("#aviso").classList.toggle("ruim", ruim); };
function escreve(t) {
  if (ocupado || enviando) return;
  testando = t; avisa("");
  let r = {}; try { r = JSON.parse(memoria.le(chave(t))) ?? {}; } catch { /* rascunho estragado: começa do zero */ }
  for (const c of campos()) { c.value = r[c.name] ?? ""; c.disabled = false; }
  $("#fjogo").textContent = `${t.emoji} Feedback: ${t.nome}`;
  $("#fcard").href = t.url; $("#envia").disabled = false; $("#envia").textContent = "Enviar para o ClickUp";
  mostra($("#papel")); campos()[0].focus();
}
// O rascunho fica guardado até o envio dar certo
$("#form").oninput = () => memoria.guarda(chave(testando), JSON.stringify(Object.fromEntries(campos().map((c) => [c.name, c.value]))));
$("#form").onsubmit = async (e) => {
  e.preventDefault();
  if (enviando) return;
  const t = testando, dados = Object.fromEntries(campos().map((c) => [c.name, c.value.trim()]));
  if (!Object.values(dados).some(Boolean)) { avisa("Nem rebobinou! Escreva pelo menos um campo.", true); return campos()[0].focus(); }
  enviando = true; $("#envia").disabled = true; $("#envia").textContent = "Enviando…"; avisa(""); campos().forEach((c) => { c.disabled = true; });
  let r = {};
  try {
    const x = await chama("feedback", { teste: t.id, ...dados });
    r = await x.json().catch(() => ({}));
  } catch { /* sem rede: cai no aviso abaixo */ }
  enviando = false;
  if (!r.ok) {
    campos().forEach((c) => { c.disabled = false; }); $("#envia").disabled = false; $("#envia").textContent = "Tentar de novo";
    return avisa(`Não foi enviado. ${r.error ?? "Sem conexão."} Seu texto está guardado.`, true);
  }
  memoria.apaga(chave(t));
  if (r.status) {
    const j = achar(t.jogo);
    if (j && pendente(t)) { j.testes[t.situacao === "late" ? "atraso" : "prazo"]--; j.testes.feito++; }
    t.situacao = "done";
  }
  if (r.status) { novos = null; memoria.apaga(aluguel(t)); } // dados buscados antes do envio já estão velhos
  montaBancada(); if (aberto) enche(aberto);
  if (r.status && $("#locadora").open) { $("#papel").close(); return devolvida(t); }
  $("#envia").textContent = "Enviado";
  avisa(r.status ? "Entregue! Está no card do ClickUp, marcado como feedback feito." : "O texto chegou ao card, mas o status não mudou. Marque \"feedback feito\" no ClickUp.", !r.status);
  SOM.abre(); egor("Feedback entregue. Valeu!", true, "amei");
  const q = $("#form").getBoundingClientRect();
  solta(q.x + q.width / 2, q.y + q.height / 2, 60, ["#f5a83c", "#8fd694", "#dda6f5", "#9061cc", "#fff3b8"], { forca: 13, sobe: 12, peso: .34, tam: 13, largo: q.width * .7 });
};

/* ---------- Locadora: cada teste pendente é uma fita ---------- */
let fita = null, trocando = false;
const aluguel = (t) => "aluguel:" + t.id; // lembrete só deste aparelho; o que vale é o card no ClickUp
const alugada = (t) => Number(memoria.le(aluguel(t))) || 0;
const atende = (t, pose = "placa") => {
  $("#atende").textContent = t;
  rosto($(".atende img"), pose); $(".balconista b").hidden = pose !== "placa";
  if (!calmo.matches) $(".atende img").animate({ translate: ["0 0", "0 6px", "0 -20px", "0 0"], scale: ["1", "1.1 .86", ".95 1.08", "1"] }, { duration: 460, easing: "ease-out" });
};
const corDe = (t) => achar(t.jogo) ?? { cor: "#9061cc", fase: "demo" };
function desenhoFita(t) { // frente da fita: rótulo com a cor do jogo e os dois carretéis
  const f = cria("span", "fita"), r = cria("span", "rotulo"), v = cria("span", "carretel");
  r.append(cria("b", "", t.emoji), cria("strong", "", t.nome)); v.append(cria("i"), cria("i")); f.append(r, v);
  pinta(f, corDe(t));
  return f;
}
function montaLoja() {
  const l = afaz().sort((a, b) => !!alugada(b) - !!alugada(a)), feitos = eu.testes.filter((t) => t.situacao === "done");
  $("#hfitas").textContent = l.length ? `${conta(l.length, "fita", "fitas")} no seu nome` : "Nenhuma fita para devolver 🎉";
  $("#fitas").replaceChildren(...l.map((t, i) => {
    const li = cria("li"), b = cria("button", "alugar" + (t.situacao === "late" ? " late" : "")), q = alugada(t);
    b.dataset.id = t.id; b.style.setProperty("--g", [-1.2, .8, -.5, 1.3][i % 4] + "deg");
    b.append(desenhoFita(t), cria("small", "", q ? `Com você · ${prazo(t)}` : prazo(t)));
    b.classList.toggle("comigo", !!q);
    b.onclick = () => pegaFita(t, b); b.onmouseenter = () => SOM.passa();
    li.append(b); return li;
  }));
  $("#socio").textContent = `Sócio: ${eu.nome}`;
  const total = feitos.length + l.length;
  $("#qcarimbos").textContent = total ? `${feitos.length} de ${total} ${total === 1 ? "devolvida" : "devolvidas"}` : "Nenhum teste ainda";
  $("#carimbos").replaceChildren(...[...feitos, ...l].map((t) => {
    const li = cria("li", t.situacao === "done" ? "ok" : "", t.emoji);
    li.dataset.id = t.id; li.title = `${t.nome}: ${t.situacao === "done" ? "devolvida" : "falta devolver"}`; li.setAttribute("aria-label", li.title);
    return li;
  }));
  const top = jogos.filter((j) => j.testes.feito).sort((a, b) => b.testes.feito - a.testes.feito).slice(0, 3);
  $(".top").hidden = !top.length;
  $("#top").replaceChildren(...top.map((j) => { const li = cria("li"); li.append(cria("span", "", `${j.emoji} ${j.nome}`), cria("b", "", conta(j.testes.feito, "teste", "testes"))); return li; }));
  return l;
}
function saudacao(l) {
  const tarde = l.filter((t) => t.situacao === "late").length, com = l.find(alugada);
  return com ? `E aí, zerou ${com.nome}?` : tarde > 2 ? `${tarde} atrasadas! A multa é um feedback.` : tarde ? "Tem fita atrasada aí, hein." : l.length ? "Qual vai levar hoje?" : "Conta limpa! Sócio exemplar.";
}
function enchecapa() {
  const t = fita, j = achar(t.jogo), q = alugada(t), acoes = $("#cacoes");
  pinta($("#capa"), corDe(t));
  $("#carte").replaceChildren(desenhoFita(t)); $("#cnome").textContent = t.nome;
  $("#cinfo").replaceChildren(...[`${t.situacao === "late" ? "🔴" : "🟡"} ${t.venc ? "Devolução: " : ""}${prazo(t)}`, j?.donos.length && `👤 ${j.donos.join(", ")}`, j?.build?.nome && `💾 ${j.build.nome}`].filter(Boolean).map((x) => cria("li", "", x)));
  $("#calugada").hidden = !q;
  $("#cpasso").textContent = q ? "Jogou? Conte o que achou e devolva a fita."
    : j?.build ? "Baixe a build, jogue e devolva com feedback." : j?.donos.length ? `Peça o link para ${j.donos.join(" ou ")}.` : "Veja no card do ClickUp.";
  const bt = (texto, faz, cls) => { const b = cria("button", cls, texto); b.onclick = faz; return b; };
  const build = j?.build ? link("Última build", j.build.url) : cria("span", "semlink", "Sem link de build");
  if (j?.build) { build.className = q ? "botao claro" : "botao"; build.onclick = () => { if (!alugada(t)) pegou(t); }; }
  const tenho = cria("label", "tenho"), cx = cria("input");
  cx.type = "checkbox"; cx.checked = !!q; tenho.append(cx, "Já tenho o arquivo da build");
  cx.onchange = () => { if (cx.checked) return pegou(t, true); memoria.apaga(aluguel(t)); SOM.item(0); enchecapa(); atende("Sem problema, guardei."); $("#cacoes input").focus(); };
  const devolver = bt("Devolver com feedback", () => escreve(t), q ? "botao" : "botao claro");
  acoes.replaceChildren(...(q ? [devolver, build] : [build, devolver]), tenho);
  acoes.append(link("Ver o card", t.url), bt("Outras fitas", voltaEstante, "simples"));
}
/* A fita sai da estante, vira e mostra o verso. */
function pegaFita(t, de) {
  if (trocando) return;
  const a = de.getBoundingClientRect(), capa = $("#capa");
  fita = t; enchecapa(); $("#estante").hidden = true; capa.hidden = false; $(".acervo").scrollTop = 0;
  SOM.pega(); if (alugada(t)) atende("Veio devolver?", "espia"); else if (t.situacao === "late") atende("Essa já devia ter voltado...", "nervoso"); else atende("Boa escolha!");
  capa.focus({ preventScroll: true });
  if (calmo.matches) return;
  const b = capa.getBoundingClientRect(), x = a.x + a.width / 2 - b.x - b.width / 2, y = a.y + a.height / 2 - b.y - b.height / 2, s = a.width / b.width;
  trocando = true;
  capa.animate([
    { transform: `perspective(1400px) translate(${x}px,${y}px) scale(${s}) rotateY(-180deg)`, easing: "cubic-bezier(.2,.7,.4,1)" },
    { transform: "perspective(1400px) translate(0,-26px) scale(1.04) rotateY(12deg)", offset: .7, easing: "ease-in" },
    { transform: "perspective(1400px) scale(1.03,.96)", offset: .86 }, { transform: "perspective(1400px)" },
  ], { duration: 460 }).finished.catch(() => {}).then(() => { trocando = false; });
  setTimeout(() => SOM.baque(), 390);
}
function voltaEstante() {
  const id = fita?.id;
  fita = null; $("#capa").hidden = true; $("#estante").hidden = false; montaLoja();
  ($(`#fitas [data-id="${id}"]`) ?? $("#fitas button") ?? $("#locadora .fecha")).focus();
}
function carimba(el, cores, n = 26) {
  SOM.baque();
  if (calmo.matches) return;
  const [x, y] = centro(el);
  el.animate({ scale: [3, .85, 1.1, 1], opacity: [0, 1, 1, 1] }, { duration: 300, easing: "cubic-bezier(.5,0,.8,.5)" });
  setTimeout(() => solta(x, y, n, cores, { forca: 9, sobe: 7, peso: .32, tam: 10 }), 120);
}
function pegou(t, pelaCaixa) {
  memoria.guarda(aluguel(t), Date.now());
  // Espera o clique terminar: se houver link, é ele que abre a build.
  setTimeout(() => {
    if (fita !== t) return;
    enchecapa(); $("#calugada").hidden = false; carimba($("#calugada"), [corDe(t).cor, "#f5a83c", "#f9eef3"]);
    atende("É sua! Rebobina antes de devolver.", "espia"); $(pelaCaixa ? "#cacoes input" : "#capa").focus({ preventScroll: true });
  });
}
function devolvida(t) {
  fita = null; $("#capa").hidden = true; $("#estante").hidden = false;
  const l = montaLoja(), selo = $(`#carimbos [data-id="${t.id}"]`), prox = l[0];
  egor("Feedback entregue. Valeu!", false, "amei");
  atende(prox ? `${t.nome} devolvida! Próxima: ${prox.nome}?` : "Devolveu tudo! Sócio do mês.", prox ? "amei" : "coral");
  selo?.scrollIntoView({ block: "nearest" });
  if (selo) carimba(selo, ["#f5a83c", "#8fd694", "#dda6f5", "#fff3b8"], prox ? 40 : 110);
  SOM.abre(); ($("#fitas button") ?? $("#locadora .fecha")).focus({ preventScroll: true });
}
$("#balcao").onclick = () => {
  if (ocupado || aberto || !eu) return;
  fita = null; $("#capa").hidden = true; $("#estante").hidden = false;
  const l = montaLoja();
  mostra($("#locadora"), [...document.querySelectorAll("#fitas li")]); atende(saudacao(l), l.length ? "placa" : "coral");
};
$("#locadora").addEventListener("cancel", (e) => { if (e.target === $("#locadora") && fita) { e.preventDefault(); voltaEstante(); } });

/* ---------- Parede de ideias ---------- */
let ideias = null, pedido = 0, escrevendo = 0;
const abertas = new Set(); // ideias longas com o texto inteiro à mostra
async function pede(corpo) {
  const n = ++pedido;
  if (corpo) escrevendo++;
  try {
    const r = await chama("ideias", corpo).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok || !d) throw new Error(d?.error ?? "Sem conexão. Tente de novo.");
    if (n === pedido) { ideias = d.ideias; montaParede(); } // resposta velha não passa por cima da nova
  } finally { if (corpo) escrevendo--; }
}
const buscaIdeias = () => escrevendo ? null : pede().catch(() => { if (!ideias) $("#qideias").textContent = "Sem conexão"; });
function recado(t, ruim = false, acao) {
  $("#recado").replaceChildren(t); $("#recado").classList.toggle("ruim", ruim);
  if (acao) { const b = cria("button", "", acao[0]); b.type = "button"; b.onclick = acao[1]; $("#recado").append(" ", b); }
}
function bilhete(i, maior) {
  const j = achar(i.jogo), e = cria("article", "ideia"), pe = cria("footer"), n = [...i.id].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7);
  e.dataset.id = i.id;
  e.style.setProperty("--cor", j?.cor ?? "#f5a83c");
  e.style.setProperty("--g", [-1.5, 1.1, -.6, 1.6, .5, -1][n % 6] + "deg");
  e.style.setProperty("--t", 1 + .4 * i.votos / Math.max(3, maior)); // mais votos, bilhete maior
  e.append(cria("p", "", i.texto), cria("small", "", `${j ? `${j.emoji} ${j.nome}` : "Geral"} · ${i.fixa ? "da todolist" : i.autor}`), pe);
  if (i.texto.length > 130) {
    e.classList.toggle("curta", !abertas.has(i.id));
    const b = cria("button", "", abertas.has(i.id) ? "Ler menos" : "Ler tudo"); b.dataset.f = "ler";
    b.onclick = () => { if (!abertas.delete(i.id)) abertas.add(i.id); e.classList.toggle("curta", !abertas.has(i.id)); b.textContent = abertas.has(i.id) ? "Ler menos" : "Ler tudo"; };
    pe.prepend(b);
  }
  if (!i.fixa) {
    const v = cria("button", "voto", `👍 ${i.votos}`); v.dataset.f = "voto";
    v.setAttribute("aria-pressed", i.votei); v.setAttribute("aria-label", `Votar nesta ideia. ${conta(i.votos, "voto", "votos")}`);
    v.onclick = () => vota(i.id); pe.prepend(v);
    if (i.minha) { const t = cria("button", "", "Tirar"); t.dataset.f = "tirar"; t.onclick = () => tira(i); pe.append(t); }
  }
  return e;
}
/* As mais votadas ficam no meio: as colunas enchem do centro para fora, cada uma crescendo para baixo e para cima. */
function montaParede() {
  $("#parede").disabled = !ideias;
  if (!ideias) return;
  $("#qideias").textContent = conta(ideias.length, "ideia", "ideias");
  const onde = new Map([...document.querySelectorAll(".ideia")].map((e) => [e.dataset.id, e.getBoundingClientRect()]));
  const foco = document.activeElement?.closest(".ideia") && [document.activeElement.closest(".ideia").dataset.id, document.activeElement.dataset.f];
  const n = innerWidth < 560 ? 1 : innerWidth < 900 ? 2 : 4, meio = (n - 1) / 2;
  const ordem = [...Array(n).keys()].sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio));
  const cols = ordem.map(() => []), maior = Math.max(0, ...ideias.map((i) => i.votos));
  [...ideias].sort((a, b) => b.votos - a.votos || !!a.fixa - !!b.fixa).forEach((i, k) => {
    const c = cols[ordem[k % n]], volta = Math.floor(k / n);
    if (n > 1 && volta && volta % 2 === 0) c.unshift(bilhete(i, maior)); else c.push(bilhete(i, maior));
  });
  $("#mural").replaceChildren(...(ideias.length ? cols.map((c) => { const d = cria("div"); d.append(...c); return d; }) : [cria("p", "", "Parede vazia. Cole a primeira ideia aí em cima.")]));
  if (foco) $(`.ideia[data-id="${foco[0]}"] [data-f="${foco[1]}"]`)?.focus({ preventScroll: true });
  if (!$("#ideias").open || calmo.matches) return;
  for (const e of document.querySelectorAll(".ideia")) { // cada bilhete desliza do lugar antigo para o novo
    const a = onde.get(e.dataset.id), b = e.getBoundingClientRect();
    if (!a) e.animate({ transform: ["translateY(-120px) scale(1.7) rotate(14deg)", "none"], opacity: [0, 1] }, { duration: 420, easing: MOLA });
    else if (Math.hypot(a.x - b.x, a.y - b.y) > 1) e.animate({ transform: [`translate(${a.x - b.x}px,${a.y - b.y}px)`, "none"] }, { duration: 420, easing: MOLA });
  }
}
async function vota(id) {
  const troca = () => { const i = ideias.find((x) => x.id === id); if (!i) return null; i.votei = !i.votei; i.votos += i.votei ? 1 : -1; montaParede(); return i; };
  const i = troca(); if (!i) return; // muda na hora e confirma depois
  recado("");
  if (i.votei) {
    SOM.abre();
    const [x, y] = centro($(`.ideia[data-id="${id}"] .voto`));
    solta(x, y, 16, [achar(i.jogo)?.cor ?? "#f5a83c", "#8fd694", "#f9eef3"], { forca: 6, sobe: 8, peso: .3, tam: 9 });
  } else SOM.item(0);
  try { await pede({ acao: "votar", id, voto: i.votei }); } catch (e) { troca(); recado(`O voto não entrou. ${e.message}`, true); }
}
async function tira(i) {
  try {
    await pede({ acao: "tirar", id: i.id }); SOM.baque(); $("#recado").focus?.();
    recado("Ideia tirada da parede.", false, ["Desfazer", async () => { try { await pede({ acao: "devolver", id: i.id }); recado("De volta na parede."); SOM.pega(); } catch (e) { recado(e.message, true); } }]);
  } catch (e) { recado(e.message, true); }
}
$("#cola").onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target, b = $(".botao", f);
  if (b.disabled) return;
  b.disabled = true; b.textContent = "Colando…"; recado("");
  try {
    await pede({ acao: "colar", texto: f.texto.value, jogo: f.jogo.value || null });
    f.texto.value = ""; SOM.baque(); recado("Colada!"); egor(sorteia(["Essa eu queria jogar!", "Boa! Já imagino.", "Anotado na parede."]), true, "amei");
    const nova = ideias.find((i) => i.minha), el = nova && $(`.ideia[data-id="${nova.id}"]`);
    if (el) { el.scrollIntoView({ block: "nearest" }); const [x, y] = centro(el); solta(x, y, 18, POEIRA, { poeira: true, forca: 7, sobe: 1, peso: .02, largo: 160 }); }
  } catch (x) { recado(`Não colou. ${x.message}`, true); }
  b.disabled = false; b.textContent = "Colar na parede"; f.texto.focus();
};
$("#parede").onclick = () => {
  if (ocupado || aberto || !ideias) return;
  const s = $("#cola").jogo, antes = s.value;
  s.replaceChildren(new Option("Geral", ""), ...jogos.map((j) => new Option(`${j.emoji} ${j.nome}`, j.id))); s.value = antes;
  recado(""); montaParede(); mostra($("#ideias"), [...document.querySelectorAll(".ideia")]);
  const m = $("#mural"); m.scrollTop = innerWidth < 560 ? 0 : (m.scrollHeight - m.clientHeight) / 2;
  buscaIdeias();
};
let larguraAntes = innerWidth;
addEventListener("resize", () => { if (innerWidth !== larguraAntes) { larguraAntes = innerWidth; montaParede(); } });

/* ---------- A caixa vem para a frente ---------- */
const frente = $("#frente"), voo = $(".voo"), cena = $(".cena"), cubo = $(".cubo"), tampa = $(".tampa"), raios = $(".raios"), dentro = $(".dentro");
let aberto = null, ocupado = false, pular = false, ritmo = 1, ativas = [];
const vistas = new Set();
const gira = (x, y, z = 0) => `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
const T = (a) => `translateZ(calc(var(--d)/-2)) rotateX(${a}deg)`;
const MOLA = "cubic-bezier(.25,1.6,.45,1)";
async function move(el, quadros, ms, easing = "ease-out", delay = 0) {
  const ja = pular || calmo.matches;
  const a = el.animate(quadros, { duration: ja ? 1 : ms / ritmo, delay: ja ? 0 : delay / ritmo, easing, fill: "both" });
  ativas.push(a);
  await a.finished;
}
const limpa = () => { ativas.forEach((a) => a.cancel()); ativas = []; };
const toca = (nome, ...x) => { if (!pular) SOM[nome](...x); };
const centro = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r]; };
function origem(c) {
  const [ax, ay, a] = centro(c), [bx, by, b] = centro(voo);
  return { x: ax - bx, y: ay - by, s: a.width / b.width };
}
const em = (x, y, s) => `translate(${x}px,${y}px) scale(${s})`;
const tremor = (f) => move(frente, { translate: ["0 0", `${f}px ${f}px`, `${-f}px ${f / 2}px`, `${f / 2}px ${-f / 2}px`, "0 0"] }, 200);

async function abrir(j) {
  if (ocupado || aberto) return;
  ocupado = true; pular = false; aberto = j;
  ritmo = vistas.has(j.id) ? 1.5 : 1; vistas.add(j.id); // já viu essa caixa: abre mais rápido
  const c = caixas.get(j.id), cores = [j.cor, "#f5a83c", "#8fd694", "#dda6f5", "#f9eef3"];
  pinta(frente, j); enche(j);
  $(".cara b").textContent = j.emoji; $(".cara span").textContent = j.nome;
  document.body.style.overflow = "hidden"; $("#galpao").inert = true;
  egor(sorteia(["Eita, pesada!", "Essa é boa.", "Cuidado com os dedos.", "Deixa que eu pego."]));

  // 1. Encolhe na prateleira antes de saltar
  const pe = c.getBoundingClientRect();
  await move(c, { transform: ["none", "scale(1.1,.8)", "scale(.94,1.1) translateY(-6px)"] }, 170);
  frente.classList.add("abrindo"); frente.hidden = false; dentro.style.visibility = "hidden"; $(".miolo").scrollTop = 0;
  limpa();
  const o = origem(c);
  c.classList.add("fora"); toca("pega"); sacode(c, 12);
  if (!pular) solta(pe.x + pe.width / 2, pe.bottom, 12, POEIRA, { poeira: true, forca: 5, sobe: 1, peso: .02, largo: pe.width });

  // 2. Voa em arco, passa do ponto e cai com peso
  await Promise.all([
    move(voo, [
      { transform: em(o.x, o.y, o.s), easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: em(o.x * .3, o.y * .3 - 90, 1.12), offset: .62, easing: "cubic-bezier(.6,0,.9,.6)" },
      { transform: em(0, 0, 1) },
    ], 520, "linear"),
    move(cubo, [{ transform: gira(0, 0) }, { transform: gira(-14, 24, o.x < 0 ? 12 : -12), offset: .5 }, { transform: gira(-30, -26) }], 520),
  ]);
  toca("baque"); tremor(9);
  if (!pular) { const [x, , r] = centro(cena); solta(x, r.bottom, 26, POEIRA, { poeira: true, forca: 10, sobe: 1.5, peso: .03, tam: 13, largo: r.width }); }
  await move(cena, { transform: ["scale(1.16,.78)", "scale(.94,1.09)", "scale(1.03,.97)", "none"] }, 300);

  // 3. Alguma coisa quer sair
  toca("treme");
  await move(cena, { transform: ["none", "rotate(-4deg)", "rotate(4deg)", "rotate(-5deg) scale(1.02)", "rotate(5deg) scale(1.04)", "scale(1.1,.88)"] }, 300, "linear");

  // 4. A tampa estoura
  toca("abre"); tremor(5);
  if (!pular) { const [x, y, r] = centro(cena); solta(x, y - r.height * .4, 46, cores, { forca: 10, sobe: 13, peso: .36, tam: 13, largo: r.width * .5 }); }
  await Promise.all([
    move(tampa, { transform: [T(90), T(232), T(196), T(210)] }, 340),
    move(cena, { transform: ["scale(1.1,.88)", "scale(.92,1.14) translateY(-14px)", "scale(1.03,.97)", "none"] }, 340),
    move(raios, { transform: ["scale(0) rotate(0deg)", "scale(1) rotate(40deg)"], opacity: [0, 1] }, 340),
  ]);

  // 5. Mergulha e os objetos pulam para fora
  dentro.style.visibility = "visible";
  const [mx, my] = centro($(".miolo")), itens = [...$("#itens").children];
  await Promise.all([
    move(cubo, { transform: [gira(-30, -26), gira(-78, 0)] }, 300, "ease-in"),
    move(voo, { transform: ["none", "scale(2.6)"], opacity: [1, 1, 0] }, 300, "ease-in"),
    move(dentro, { transform: ["scale(.4)", "none"] }, 460, MOLA, 120),
    move(dentro, { opacity: [0, 1] }, 140, "linear", 120),
    ...itens.map((e, i) => {
      const [x, y] = centro(e); toca("item", i);
      return move(e, { transform: [`translate(${mx - x}px,${my - y}px) scale(0) rotate(${i % 2 ? 50 : -50}deg)`, "none"] }, 480, MOLA, 190 + i * 50);
    }),
  ]);
  for (const e of [dentro, ...itens]) e.getAnimations().forEach((a) => a.cancel()); // já estão no lugar
  frente.classList.remove("abrindo");
  ocupado = false;
  $("#fechar").focus({ preventScroll: true });
}

async function fechar() {
  if (ocupado || !aberto) return;
  ocupado = true; pular = false; ritmo = 1;
  const c = caixas.get(aberto.id), [mx, my] = centro($(".miolo"));
  frente.classList.add("abrindo");
  const itens = [...$("#itens").children];
  // Os objetos voltam para dentro e a tampa bate
  await Promise.all(itens.map((e, i) => { const [x, y] = centro(e); return move(e, { transform: ["none", `translate(${mx - x}px,${my - y}px) scale(0)`] }, 170, "ease-in", i * 14); }));
  voo.getAnimations().forEach((a) => a.cancel()); raios.getAnimations().forEach((a) => a.cancel());
  await Promise.all([
    move(dentro, { transform: ["none", "scale(.35)"], opacity: [1, 0] }, 170, "ease-in"),
    move(cubo, { transform: [gira(-78, 0), gira(-30, -26)] }, 200),
    move(tampa, { transform: [T(210), T(90)] }, 200, "ease-in"),
  ]);
  toca("baque"); tremor(4);
  await move(cena, { transform: ["scale(1.1,.86)", "scale(.97,1.05)", "none"] }, 150);
  const o = origem(c); toca("pega");
  await Promise.all([
    move(cubo, { transform: [gira(-30, -26), gira(0, 0)] }, 340),
    move(voo, [{ transform: em(0, 0, 1), easing: "ease-out" }, { transform: em(o.x * .55, o.y * .55 - 70, (1 + o.s) / 2), offset: .5, easing: "ease-in" }, { transform: em(o.x, o.y, o.s) }], 340, "linear"),
  ]);
  frente.hidden = true; frente.classList.remove("abrindo"); limpa();
  c.classList.remove("fora"); $("#galpao").inert = false; document.body.style.overflow = "";
  toca("baque"); sacode(c, 9);
  const r = c.getBoundingClientRect();
  if (!pular) solta(r.x + r.width / 2, r.bottom, 14, POEIRA, { poeira: true, forca: 6, sobe: 1, peso: .02, largo: r.width });
  if (!calmo.matches) c.animate({ transform: ["scale(1.14,.8)", "scale(.95,1.07)", "scale(1.02,.98)", "none"] }, { duration: 300, easing: "ease-out" });
  c.focus({ preventScroll: true });
  aberto = null; ocupado = false;
  egor(sorteia(["Guardada.", "Próxima!", "Tudo no lugar."]), false);
  if (novos) { const n = novos; novos = null; recebe(n); }
}
$("#fechar").onclick = fechar;
document.addEventListener("click", (e) => {
  if (ocupado && e.detail && !e.target.closest(".caixa")) { pular = true; ativas.forEach((a) => a.finish()); po = []; } // clicar durante a animação pula
  else if (e.target === frente) fechar();
});
addEventListener("keydown", (e) => {
  if (!aberto || $("dialog[open]")) return;
  if (e.key === "Escape") return fechar();
  if (e.key !== "Tab") return;
  const f = [...dentro.querySelectorAll("button,a[href]")], i = f.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0).focus(); }
});

/* ---------- Dados ao vivo ---------- */
let novos = null, ultimo = 0;
function recebe(d) {
  if (aberto || $("dialog[open]")) { novos = d; return; } // não mexe no que a pessoa está olhando
  ({ jogos, reunioes, links, eu } = d);
  montaPrateleira(); montaTelao(); montaBancada();
}
async function atualiza() {
  $("#denovo").hidden = true;
  try {
    const r = await chama("dados"), d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error ?? "Sem conexão.");
    buscaIdeias();
    if (!ultimo) rosto($(".bancada img"));
    recebe(d); ultimo = Date.now();
    $("#estado").textContent = `Dados ao vivo · ${new Date(d.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  } catch (e) {
    $("#estado").textContent = ultimo ? "Sem conexão · mostrando os últimos dados" : "Não abriu";
    if (ultimo) return;
    fala(e instanceof TypeError ? "Sem conexão." : e.message); rosto($(".bancada img"), "nervoso"); $("#denovo").hidden = false;
    $("#resumo").textContent = $("#qfitas").textContent = $("#qideias").textContent = "";
  }
}
$("#denovo").onclick = () => { fala("Vou tentar…"); atualiza(); };
montaTelao(); atualiza();
setInterval(() => { if (!document.hidden) atualiza(); }, 12e4);
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - ultimo > 12e4) atualiza(); });
