"use strict";
const $ = (s, r = document) => r.querySelector(s);
let jogos = [], reunioes = [], links = {}, eu = null; // chegam em recebe()
const calmo = matchMedia("(prefers-reduced-motion: reduce)");
const FASES = { "prototipo": "🧪 Protótipo", "vertical-slice": "🧩 Vertical slice", "demo": "🎮 Demo", "pagina-steam": "🛒 Página Steam", "early-access": "🚧 Early Access", "lancado": "🏆 1.0 lançado" };
const sorteia = (l) => l[Math.floor(Math.random() * l.length)];

/* Cor do jogo e a cor de letra que dá para ler em cima dela. */
function pinta(el, j) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(j.cor.slice(i, i + 2), 16));
  el.style.setProperty("--cor", j.cor);
  el.style.setProperty("--letra", .299 * r + .587 * g + .114 * b > 130 ? "#060b12" : "#ffffff");
}
const cria = (tag, cls, texto) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texto) e.textContent = texto; return e; };

/* ---------- Som (feito na hora, sem arquivos) ---------- */
let som = memoria.le("som") !== "nao", ac = null;
function nota(de, ate, dur, vol = .12, tipo = "triangle", espera = 0) {
  if (!som || navigator.userActivation?.hasBeenActive === false) return; // o navegador só deixa tocar depois do primeiro clique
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
  voa: () => nota(170, 620, .16, .05, "sine"),
  chega: () => nota(260, 110, .1, .07, "sine"),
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
    cx.fill(); if (!p.poeira) { cx.lineWidth = 2; cx.strokeStyle = "#060b12"; cx.stroke(); }
    cx.restore();
  }
  if (po.length) requestAnimationFrame(quadro); else { rodando = false; antes = 0; }
}
const POEIRA = ["#9db7b8", "#5f8a8d", "#ffcf7d"];

/* ---------- E-Gor ---------- */
let calaBoca = 0;
const fala = (t) => { // no galpão 3D o balão some sozinho, para não tampar nem distrair
  $("#fala").textContent = $("#fala3").textContent = t; $("#fala3").classList.remove("some");
  clearTimeout(calaBoca); calaBoca = setTimeout(() => { if (window.g3 && g3.lugar !== "fora" && $("#denovo").hidden) $("#fala3").classList.add("some"); }, 3500);
};
/* Expressões: troca a imagem e, no galpão, volta ao normal depois de um tempo. */
const POSES = ["placa", "nervoso", "espia", "coral", "amei"];
const rosto = (img, p) => { img.src = p ? `egor/${p}.png` : "egor.png"; };
addEventListener("load", () => POSES.forEach((p) => rosto(new Image(), p)));
const cara = (p) => { rosto($(".bancada img"), p); window.g3?.pose(p); };
let voltaRosto = 0;
function egor(t, pula = true, pose) {
  fala(t);
  clearTimeout(voltaRosto); cara(pose);
  if (pose) voltaRosto = setTimeout(() => cara(), 5000);
  if (pula) window.g3?.pula();
  if (pula && !calmo.matches) $(".bancada img").animate({ translate: ["0 0", "0 8px", "0 -34px", "0 0", "0 -8px", "0 0"], scale: ["1", "1.1 .86", ".94 1.1", "1.08 .9", "1", "1"] }, { duration: 620, easing: "ease-out" });
}

/* ---------- Estante: uma fita por jogo ---------- */
const caixas = new Map(); // id do jogo → botão da fita na estante
const achar = (id) => jogos.find((j) => j.id === id);
function desenhoFita(j) { // rótulo com a cor do jogo e os dois carretéis
  const f = cria("span", "fita"), r = cria("span", "rotulo"), v = cria("span", "carretel");
  r.append(cria("b", "", j.emoji), cria("strong", "", j.nome)); v.append(cria("i"), cria("i")); f.append(r, v);
  pinta(f, j);
  return f;
}
/* Primeiro as fitas com teste seu, das mais atrasadas às mais folgadas. */
function naOrdem() {
  const vez = (j) => { const t = meuTeste(j.id); return t && pendente(t) ? t.venc ?? 9e15 : Infinity; };
  return jogos.map((j) => [j, vez(j)]).sort((a, b) => a[1] === b[1] ? 0 : a[1] - b[1]).map(([j]) => j);
}
function montaPrateleira() {
  const ordem = naOrdem();
  if (ordem.map((j) => j.id).join() !== [...caixas.keys()].join()) {
    caixas.clear(); $("#prateleira").replaceChildren();
    for (const { id } of ordem) {
      const vaga = cria("div", "vaga"), c = cria("button", "caixa");
      c.append(cria("small", "prazo"), cria("span", "fita"), cria("small", "donos"));
      c.onclick = () => abrir(achar(id));
      c.onmouseenter = () => SOM.passa();
      vaga.append(c); $("#prateleira").append(vaga); caixas.set(id, c);
    }
  }
  for (const j of jogos) {
    const c = caixas.get(j.id), m = meuTeste(j.id), t = m && pendente(m) ? m : null, q = t && alugada(t), p = $(".prazo", c);
    $(".fita", c).replaceWith(desenhoFita(j));
    $(".donos", c).textContent = j.donos.join(", ");
    p.hidden = !t; p.textContent = t ? (q ? "Com você" : prazo(t)) : "";
    p.classList.toggle("late", !!t && !q && t.situacao === "late"); p.classList.toggle("comigo", !!q);
    c.setAttribute("aria-label", `Abrir ${j.nome}${j.donos.length ? `, por ${j.donos.join(", ")}` : ""}${t ? `. Seu teste: ${q ? "com você, " : ""}${prazo(t)}` : ""}`);
  }
  window.g3?.dados();
}
/* As fitas perto do impacto pulam, com força pela distância. */
function sacode(c, forca = 10) {
  if (calmo.matches) return;
  if (window.g3 && aberto) return window.g3.sacode(aberto.id, forca);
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
/* A reunião que está acontecendo (até 1h30 depois de começar) ou a próxima. */
function reuniaoDaVez() { const r = proxima(reunioes, Date.now() - 54e5); return r && { r, agora: r !== proxima(), hoje: r.dia === new Date(Date.now() - 108e5).getUTCDay() }; }
/* Um quadradinho por projeto da reunião, com a última build e o feedback. */
function montaProjetos(el) {
  const m = reuniaoDaVez(), l = !m ? [] : m.r.quem.length ? jogos.filter((j) => j.donos.some((d) => m.r.quem.includes(d))) : jogos;
  const nova = JSON.stringify([m, l.map((j) => [j.id, j.nome, j.emoji, j.cor, j.build?.url, docDe(j)])]);
  if (el.feito === nova) return;
  el.feito = nova; el.classList.toggle("muitos", l.length > 4);
  const ul = cria("ul");
  ul.append(...l.map((j) => {
    const li = cria("li"), b = j.build?.url ? link("Build", j.build.url) : cria("span", "", "Sem build"), u = docDe(j), f = u ? link("Feedback", u) : cria("span", "", "Sem teste");
    li.style.setProperty("--cor", j.cor);
    if (j.build?.url) b.setAttribute("aria-label", `Última build de ${j.nome}`);
    if (u) { f.setAttribute("aria-label", `Feedback de ${j.nome}`); f.onclick = () => { foiEscrever = Date.now(); }; }
    const h = cria("strong"); h.append(cria("i", "", j.emoji), j.nome); li.append(h, b, f);
    return li;
  }));
  el.replaceChildren(cria("h3", "", !m ? "Nenhuma reunião marcada" : `${m.agora ? "Reunião agora" : `${m.hoje ? "Hoje" : DIAS[m.r.dia]}, ${hora(m.r)}`}${m.r.quem.length ? "" : " · Todos os projetos"}`), l.length ? ul : cria("p", "", m ? "Nenhum projeto de quem apresenta." : ""));
}
function montaTelao() {
  const m = reuniaoDaVez(), r = m?.r;
  $("#qual").textContent = m?.agora ? "Reunião agora" : "Próxima reunião";
  $("#quando").textContent = r ? `${DIAS[r.dia]}, ${hora(r)}` : jogos.length ? "Nenhuma marcada" : "…";
  $("#quem").textContent = !r ? "" : r.quem.length ? `Apresentam: ${r.quem.join(", ")}` : "Participação geral";
  const liga = $("#telao").getAttribute("aria-pressed") === "true";
  const vez = jogos.filter((j) => r && j.donos.some((d) => r.quem.includes(d)));
  for (const j of jogos) caixas.get(j.id).classList.toggle("acesa", liga && vez.includes(j));
  window.g3?.dados();
  return vez;
}
$("#telao").onclick = () => {
  const liga = $("#telao").getAttribute("aria-pressed") !== "true";
  $("#telao").setAttribute("aria-pressed", liga);
  const vez = montaTelao();
  if (liga) vez.forEach((j, i) => { SOM.item(i); if (!calmo.matches) caixas.get(j.id).animate({ translate: ["0 0", "0 -20px", "0 0"], scale: ["1", "1.05", "1"] }, { duration: 340, delay: i * 70, easing: "ease-out" }); });
  egor(!liga ? "Escolhe uma fita aí." : vez.length ? "Acendi as fitas de quem apresenta." : "Nessa todo mundo participa.");
};

/* ---------- O que tem dentro ---------- */
const ART = {
  build: '<rect x="6" y="6" width="40" height="40" rx="5" fill="#0e7d86"/><path d="M15 6h20v13H15z" fill="#eef6f3"/><path d="M29 9v7"/><rect x="13" y="27" width="26" height="19" fill="#ffcf7d"/>',
  journal: '<rect x="9" y="5" width="35" height="42" rx="4" fill="#4fae86"/><path d="M17 5v42M24 16h13M24 24h13"/>',
  card: '<rect x="8" y="9" width="36" height="38" rx="4" fill="#2b7f88"/><path d="M14 17h24v24H14z" fill="#eef6f3"/><rect x="18" y="4" width="16" height="9" rx="3" fill="#a9c4c6"/><path d="M19 25h14M19 33h9"/>',
  testes: '<path d="M20 5h12M22 5v15L9 41q-2 6 5 6h24q7 0 5-6L30 20V5" fill="#eef6f3"/><path d="M15 33h22l6 9q0 5-5 5H14q-6 0-5-5z" fill="#3fe0cf"/>',
  copia: '<path d="M9 5h24v32H9z" fill="#a9c4c6"/><path d="M19 15h24v32H19z" fill="#fff"/><path d="M25 25h12M25 32h12M25 39h7"/>',
  mural: '<path d="M6 8h22v22H6z" fill="#ffcf7d"/><path d="M24 22h22v22H24z" fill="#f07aa0"/><path d="M12 16h10M12 22h6M30 30h10M30 36h6"/>',
  lista: '<rect x="7" y="5" width="38" height="42" rx="4" fill="#ffcf7d"/><path d="M13 17l4 4 6-8M29 18h10M13 33l4 4 6-8M29 34h10"/>',
  fala: '<path d="M7 8h38v26H25L14 45V34H7z" fill="#3fe0cf"/><path d="M16 17h20M16 25h13"/>',
  ficha: '<circle cx="26" cy="26" r="20" fill="#f07aa0"/><path d="M34 17l-5 12-12 6 5-12z" fill="#eef6f3"/>',
};
const temFicha = (j) => !!(j.ficha.resumo || j.ficha.pilares.length || j.ficha.pronto || j.ficha.features.length);
const resumoFicha = (j) => { const f = j.ficha.features; return f.length ? `${f.filter((x) => x.feito).length} de ${conta(f.length, "feature pronta", "features prontas")}` : temFicha(j) ? "Resumo e pilares" : j.build?.novidades ? "O que mudou na build" : "Ainda vazia"; };
/* Ficha do jogo: tudo vem do card do jogo no ClickUp. */
function abreFicha(j) {
  const f = j.ficha, el = $("#papelada"), blocos = [], bloco = (t, ...x) => { const s = cria("section"); s.append(cria("h3", "", t), ...x); blocos.push(s); };
  pinta($("#ficha"), j); $("#tficha").textContent = `${j.emoji} ${j.nome}`; $("#qficha").textContent = FASES[j.fase] ?? j.fase;
  if (f.resumo) blocos.push(cria("p", "resumo", f.resumo));
  if (f.pilares.length) { const u = cria("ul", "pilares"); u.append(...f.pilares.map((p) => cria("li", "", p))); bloco("Pilares", u); }
  if (f.features.length) {
    const n = f.features.filter((x) => x.feito).length, b = cria("div", "progresso"), i = cria("i"), u = cria("ul", "features");
    i.style.width = `${100 * n / f.features.length}%`; b.append(i); u.append(...[...f.features].sort((a, c) => a.feito - c.feito).map((x) => cria("li", x.feito ? "feita" : "", x.titulo)));
    bloco(`Features · ${n} de ${f.features.length}`, b, u);
  }
  if (j.build) bloco(`Última build${j.build.nome ? ` · ${j.build.nome}` : ""}`, cria("p", "novo", j.build.novidades || (j.build.url ? "Sem novidades escritas no card da build." : "O card da build ainda não tem link.")));
  if (f.pronto) bloco("Pronto quando", cria("p", "", f.pronto));
  if (!temFicha(j)) blocos.unshift(cria("p", "vazia", "O card desse jogo ainda não tem a ficha."));
  const pe = cria("footer"); if (j.card) { const a = link("Editar no ClickUp", j.card); a.className = "botao"; pe.append(a); } if (j.build?.url) { const a = link("Baixar build", j.build.url); a.className = "botao claro"; pe.append(a); }
  el.replaceChildren(...blocos, pe); mostra($("#ficha"), [...el.children]); el.scrollTop = 0;
}
function conteudo(j) {
  const t = j.testes, falta = t.atraso + t.prazo;
  return [
    j.build?.url ? ["build", "Última build", j.build.nome || "Do ClickUp", j.build.url]
      : ["build", "Sem link de build", j.donos.length ? `Peça para ${j.donos.join(" ou ")}` : "Veja no card do ClickUp"],
    ["fala", "Dar feedback", docDe(j) ? "Comente no card com o seu nome" : "Você não tem teste desse jogo", docDe(j)],
    ["copia", "Copiar formato", "Para colar no seu card", (e) => copiaFormato(e.currentTarget)],
    ["mural", "Feedbacks", quantos(j), () => abreMural(j)],
    j.journal ? ["journal", "Dev Journal", "Conversa e devlogs", links.canal + j.journal] : ["journal", "Dev Journal", "Ainda não tem"],
    ...(j.lista ? [["lista", "Todolist", "O que falta fazer", j.lista]] : []),
    ["card", "Card no ClickUp", j.card ? "Tarefa principal" : "Não encontrei", j.card],
    ["testes", "Testes", falta ? `${falta} ${falta === 1 ? "pendente" : "pendentes"}` : "Nenhum pendente", links.testes],
    ["ficha", "Ficha do jogo", resumoFicha(j), () => abreFicha(j)],
  ];
}
/* Seu teste desse jogo: prazo, "Com você" e a caixinha de quem já tem o arquivo. */
function montaTeste(j) {
  const m = meuTeste(j.id), t = m && pendente(m) ? m : null, q = t && !!alugada(t);
  $("#meuteste").hidden = !t;
  if (!t) return;
  $("#mprazo").textContent = `${t.situacao === "late" ? "🔴" : "🟡"} Seu teste: ${prazo(t)}`;
  $("#calugada").hidden = !q; $("#tenho").checked = q; $("#mcard").href = t.url;
  $("#tenho").onchange = (e) => { if (e.target.checked) return pegou(t); memoria.apaga(aluguel(t)); SOM.item(0); montaTeste(j); montaPrateleira(); };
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
  montaTeste(j);
  $("#itens").replaceChildren(...conteudo(j).map(([tipo, nome, nota, url, vazio], i) => {
    const a = cria(typeof url === "function" ? "button" : url ? "a" : "div", "item" + (vazio || !url ? " vazio" : ""));
    if (typeof url === "function") a.onclick = url;
    else if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; }
    if (tipo === "build" && url) a.onclick = () => { const m = meuTeste(j.id); if (m && pendente(m) && !alugada(m)) pegou(m); };
    if (tipo === "fala" && url) a.onclick = () => { foiEscrever = Date.now(); };
    a.dataset.tipo = tipo;
    a.style.setProperty("--g", [-1.4, 1, -.6, 1.5, -1, .7, -1.2][i % 7] + "deg");
    a.innerHTML = `<svg viewBox="0 0 52 52" fill="none" stroke="#060b12" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[tipo]}</svg>`;
    const d = cria("div"); d.append(cria("strong", "", nome), cria("small", "", nota)); a.append(d);
    return a;
  }));
}

/* ---------- Bancada ---------- */
const meuTeste = (jogo) => { const l = eu ? [...afaz(), ...eu.testes].filter((t) => t.jogo === jogo) : []; return l.find(pendente) ?? l[0]; };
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
  const feitos = eu.testes.filter((t) => t.situacao === "done").length;
  $("#qfitas").textContent = feitos + testes.length ? `${feitos} de ${feitos + testes.length} carimbos` : "Nenhum teste ainda";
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
    b.onclick = () => achar(t.jogo) && abreMural(achar(t.jogo)); b.hidden = !achar(t.jogo); b.setAttribute("aria-label", `Dar feedback de ${t.nome}`);
    li.append(cria("b", "", t.emoji), d, ...(build?.url ? [link("Build", build.url)] : []), b);
    return li;
  }));
}
/* Close-in: a câmera chega perto do que foi clicado e volta quando a janela fecha. No celular não, porque o rodapé é preso na tela. */
const largo = matchMedia("(min-width:821px)"), ZOOM = 1.7;
let perto = null; // { dlg, a }
function aproxima(dlg, de) {
  soltaCamera();
  if (!largo.matches) return;
  const g = $("#galpao"), r = g.getBoundingClientRect(), [x, y] = centro(de);
  document.documentElement.style.overflow = "hidden"; // a cena maior não cria barra de rolagem
  g.style.transformOrigin = `${x - r.x}px ${y - r.y}px`;
  perto = { dlg, a: g.animate({ transform: ["none", `translate(${(innerWidth / 2 - x) * .5}px,${(innerHeight / 2 - y) * .5}px) scale(${ZOOM})`] }, { duration: 380, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" }) };
}
function soltaCamera() {
  if (!perto) return;
  perto.a.cancel(); perto = null; document.documentElement.style.overflow = "";
}
function afasta(dlg) {
  if (perto?.dlg !== dlg) return;
  const p = perto;
  p.a.onfinish = () => { if (perto === p) soltaCamera(); };
  p.a.updatePlaybackRate(-1.5); p.a.play();
}
/* Janelas: crescem de onde a pessoa clicou, os papéis caem um a um. */
function mostra(dlg, pecas = [], de = null) {
  if (window.g3) de = null; // no 3D, quem chega perto é a câmera
  const antes = de && centro(de);
  if (de && !calmo.matches) aproxima(dlg, de);
  dlg.showModal(); porCima(); SOM.pega();
  if (calmo.matches) return;
  if (antes) {
    const [x, y] = centro(dlg);
    dlg.animate({ transform: [`translate(${antes[0] - x}px,${antes[1] - y}px) scale(.12)`, "none"], opacity: [0, 1, 1] }, { duration: 420, delay: 90, easing: "cubic-bezier(.2,1.15,.4,1)", fill: "backwards" });
  } else if (window.g3) dlg.animate({ transform: ["scale(.82)", "none"], opacity: [0, 1] }, { duration: 200, easing: MOLA });
  else dlg.animate({ transform: ["translateY(60vh) rotate(4deg)", "none"], opacity: [0, 1] }, { duration: 420, easing: MOLA });
  pecas.forEach((e, i) => { SOM.item(Math.min(i, 8)); e.animate({ transform: ["translateY(-50px) scale(1.3) rotate(8deg)", "none"], opacity: [0, 1] }, { duration: 240, delay: 30 + Math.min(i, 10) * 18, easing: MOLA, fill: "backwards" }); });
}
for (const d of document.querySelectorAll("dialog")) {
  $(".fecha", d).onclick = () => d.close();
  let dentroDela = false; // selecionar texto e soltar fora não fecha
  d.addEventListener("pointerdown", (e) => { dentroDela = e.target !== d; });
  d.addEventListener("click", (e) => { if (e.target === d && !dentroDela) d.close(); });
  d.addEventListener("close", () => { SOM.baque(); afasta(d); if (novos) { const n = novos; novos = null; recebe(n); } });
}
$("#mesa").onclick = () => { if (ocupado || aberto) return; egor("Mãos à obra!"); mostra($("#oficina"), [...document.querySelectorAll("#tarefas li,#testes li")], $("#mesa")); };

/* ---------- Feedback: cada pessoa comenta no card de teste com o nome dela, no ClickUp; aqui só se lê ---------- */
let fb = null, fbEm = 0, buscandoFb = null, murando = null, foiEscrever = 0;
const daFita = (j) => fb ? fb.feedbacks.filter((f) => f.jogo === j.id) : null;
const docDe = (j) => meuTeste(j.id)?.url; // o card de teste de quem está usando
const quantos = (j) => { const l = daFita(j); return !l ? "Ver os feedbacks" : l.length ? conta(l.length, "feedback", "feedbacks") : "Nenhum ainda"; };
const modelo = () => `${eu?.nome ?? "Seu nome"} - ${new Date().toLocaleDateString("pt-BR")}
PC ou celular: 
Config: 
Vídeo: 

Pontos positivos
- 

Pontos de melhoria
- 

Bugs
- 
`;
const avisa = (t, ruim = false) => { $("#aviso").textContent = t; $("#aviso").classList.toggle("ruim", ruim); };
/** Lê os cards. Com "conferir", lê na hora e marca como feito o teste de quem acabou de escrever. */
function buscaFb(conferir = false) {
  if (buscandoFb) return conferir ? buscandoFb.catch(() => {}).then(() => buscaFb(true)) : buscandoFb;
  return buscandoFb = (async () => {
    const r = await chama("feedback", { conferir }).catch(() => null), d = await r?.json().catch(() => null);
    if (!r?.ok || !d?.feedbacks) throw new Error(d?.error ?? "Sem conexão. Tente de novo.");
    fb = d; fbEm = Date.now(); montaProjetos($("#projetos2")); window.g3?.projetos();
    if (murando && $("#papel").open) montaMural();
    if (aberto) { const n = $("#itens [data-tipo=mural] small"); if (n) n.textContent = quantos(aberto); const a = $("#itens a[data-tipo=fala]"); if (a && docDe(aberto)) a.href = docDe(aberto); }
    return d;
  })().finally(() => { buscandoFb = null; });
}
function montaMural() {
  const j = murando, l = daFita(j), n = innerWidth < 640 ? 1 : 2, cols = Array.from({ length: n }, () => cria("div"));
  const u = docDe(j); $("#fdoc").hidden = !u; if (u) $("#fdoc").href = u;
  $("#qfb").textContent = !l ? "Lendo os cards…" : conta(l.length, "feedback", "feedbacks");
  $("#fantigo").hidden = !fb?.antigo; if (fb?.antigo) $("#fantigo").href = fb.antigo;
  (l ?? []).forEach((f, x) => {
    const e = cria("article", "bilhete" + (f.meu ? " meu" : "")), p = cria("p", "", f.texto.replace(/^[^\n]{1,80}\.(png|jpe?g|gif|webp|mp4)[ \t]*$/gim, "").replace(/\n{3,}/g, "\n\n").trim() || "Mandou em link:"), id = f.id;
    e.style.setProperty("--cor", j.cor); e.style.setProperty("--g", [-.5, .4, -.3, .6][x % 4] + "deg");
    const h = cria("header"); h.append(cria("strong", f.nome ? "" : "anonimo", f.nome ?? "Sem assinatura"), cria("small", "", f.data ? f.data.split("-").reverse().join("/") : "Sem data"));
    e.append(h, p);
    if (f.texto.length > 420 || f.texto.split("\n").length > 10) {
      const b = cria("button", "ler"), mostraTudo = (v) => { p.classList.toggle("curta", !v); b.textContent = v ? "Ler menos" : "Ler tudo"; b.setAttribute("aria-expanded", v); };
      mostraTudo(abertas.has(id)); b.onclick = () => { if (!abertas.delete(id)) abertas.add(id); mostraTudo(abertas.has(id)); }; e.append(b);
    }
    for (const u of f.links) { const a = link(/drive\.google|docs\.google/.test(u) ? "📎 Abrir no Drive" : "📎 Abrir anexo", u); a.className = "anexo"; e.append(a); }
    for (const r of f.respostas) { const s = cria("small", "resp"); s.append(cria("b", "", `${r.nome}: `), r.texto); e.append(s); }
    const v = link("Ver no ClickUp", f.url); v.className = "vercard"; e.append(v);
    cols[x % n].append(e);
  });
  $("#bilhetes").replaceChildren(...(l?.length ? cols : l ? [cria("p", "nada", "Nenhum feedback ainda. O seu pode ser o primeiro!")] : []));
}
function abreMural(j) {
  murando = j; avisa(""); $("#modelo").hidden = true;
  $("#fjogo").textContent = `${j.emoji} Feedbacks: ${j.nome}`;
  montaMural(); mostra($("#papel"), [...document.querySelectorAll(".bilhete")].slice(0, 8)); $("#bilhetes").scrollTop = 0;
  if (Date.now() - fbEm > 12e4) buscaFb().catch((e) => { avisa(e.message, true); if (!fb) $("#qfb").textContent = ""; });
}
/** Copia o formato. Dentro do Discord o jeito novo de copiar pode ser proibido, por isso os dois. */
async function copiaFormato(botao) {
  const t = cria("textarea"); t.value = modelo(); t.className = "sr"; t.setAttribute("aria-hidden", "true");
  (botao.closest("dialog") ?? (aberto ? dentro : document.body)).append(t); t.select();
  let foi = false; try { foi = document.execCommand("copy"); } catch { /* tenta o outro */ }
  t.remove(); botao.focus({ preventScroll: true });
  if (!foi) foi = await navigator.clipboard?.writeText(modelo()).then(() => true, () => false) ?? false;
  if (foi) {
    const s = $("strong", botao) ?? botao, antes = s.dataset.antes ??= s.textContent;
    s.textContent = "Copiado!"; SOM.item(3); clearTimeout(s.volta); s.volta = setTimeout(() => { s.textContent = antes; }, 1800);
    if ($("#papel").open) avisa("Formato copiado. Cole como comentário no seu card.");
    return;
  }
  if (!$("#papel").open && aberto) abreMural(aberto);
  avisa("Não consegui copiar. Selecione o texto abaixo e copie.", true); $("#modelo").hidden = false; $("#modelo").value = modelo(); $("#modelo").select();
}
async function confere(quieto = false) {
  const b = $("#atualizar");
  if (b.disabled) return;
  b.disabled = true; b.textContent = "Lendo…"; if (!quieto) avisa("");
  try {
    const d = await buscaFb(true), t = eu?.testes.filter((x) => d.marcados.includes(x.id)) ?? [];
    if (d.marcados.length) foiEscrever = 0;
    if (t.length) return await entregue(t);
    if (d.erro) avisa("Li os cards, mas não consegui marcar o teste no ClickUp. Tente de novo.", true);
    else if (!quieto) avisa("Atualizado agora.");
  } catch (e) { if (!quieto) avisa(e.message, true); } finally { b.disabled = false; b.textContent = "Atualizar"; }
}
async function entregue(l) {
  for (const t of l) {
    const j = achar(t.jogo);
    if (j && pendente(t)) { j.testes[t.situacao === "late" ? "atraso" : "prazo"]--; j.testes.feito++; }
    t.situacao = "done"; memoria.apaga(aluguel(t));
  }
  novos = null; // dados buscados antes já estão velhos
  montaBancada(); await devolvida(l[0]);
}
$("#atualizar").onclick = () => confere();
$("#copiar").onclick = (e) => copiaFormato(e.currentTarget);
$("#fdoc").onclick = () => { foiEscrever = Date.now(); };
// Voltou do ClickUp: confere sozinho. Se o Discord não avisar a volta, o botão Atualizar resolve.
const voltou = () => { if (foiEscrever && !document.hidden && !ocupado && Date.now() - foiEscrever > 8e3) { foiEscrever = Date.now(); confere(true); } };
addEventListener("focus", voltou); document.addEventListener("visibilitychange", voltou);

/* ---------- Carteirinha: um carimbo por teste devolvido ---------- */
const aluguel = (t) => "aluguel:" + t.id; // lembrete só deste aparelho; o que vale é o card no ClickUp
const alugada = (t) => Number(memoria.le(aluguel(t))) || 0;
const atende = (t, pose = "placa") => {
  $("#atende").textContent = t;
  rosto($(".atende img"), pose); $(".balconista b").hidden = pose !== "placa";
  if (!calmo.matches) $(".atende img").animate({ translate: ["0 0", "0 6px", "0 -20px", "0 0"], scale: ["1", "1.1 .86", ".95 1.08", "1"] }, { duration: 460, easing: "ease-out" });
};
function montaCarteira() {
  const l = afaz(), feitos = eu.testes.filter((t) => t.situacao === "done"), total = feitos.length + l.length;
  $("#socio").textContent = `Carteirinha: ${eu.nome}`;
  $("#qcarimbos").textContent = total ? `${feitos.length} de ${total} ${total === 1 ? "teste devolvido" : "testes devolvidos"}` : "Nenhum teste ainda";
  $("#carimbos").replaceChildren(...[...feitos, ...l].map((t) => {
    const li = cria("li", t.situacao === "done" ? "ok" : "", t.emoji);
    li.dataset.id = t.id; li.title = `${t.nome}: ${t.situacao === "done" ? "devolvida" : "falta devolver"}`; li.setAttribute("aria-label", li.title);
    return li;
  }));
  const p = l[0], top = jogos.filter((j) => j.testes.feito).sort((a, b) => b.testes.feito - a.testes.feito).slice(0, 3);
  $("#proxima").hidden = !p;
  if (p) { $("#proxima").textContent = `Próxima fita: ${p.nome}`; $("#proxima").onclick = () => { $("#carteirinha").close(); const j = achar(p.jogo); if (!j) return; if (window.g3) window.g3.leva(j); else abrir(j); }; }
  $(".top").hidden = !top.length;
  $("#top").replaceChildren(...top.map((j) => { const li = cria("li"); li.append(cria("span", "", `${j.emoji} ${j.nome}`), cria("b", "", conta(j.testes.feito, "teste", "testes"))); return li; }));
  return l;
}
function saudacao(l) {
  const tarde = l.filter((t) => t.situacao === "late").length, com = l.find(alugada);
  return com ? `E aí, zerou ${com.nome}?` : tarde > 2 ? `${tarde} testes atrasados. Um de cada vez!` : tarde ? "Tem fita atrasada aí, hein." : l.length ? "Qual vai levar hoje?" : "Conta limpa! Nada para devolver.";
}
function carimba(el, cores, n = 26) {
  SOM.baque();
  if (calmo.matches) return;
  const [x, y] = centro(el);
  el.animate({ scale: [3, .85, 1.1, 1], opacity: [0, 1, 1, 1] }, { duration: 300, easing: "cubic-bezier(.5,0,.8,.5)" });
  setTimeout(() => solta(x, y, n, cores, { forca: 9, sobe: 7, peso: .32, tam: 10 }), 120);
}
/* Baixou a build ou já tinha o arquivo: a fita fica com você. */
function pegou(t) {
  memoria.guarda(aluguel(t), Date.now());
  const j = achar(t.jogo);
  montaTeste(j); montaPrateleira();
  carimba($("#calugada"), [j.cor, "#ffcf7d", "#eef6f3"]);
}
async function devolvida(t) {
  $("#papel").close(); if ($("#oficina").open) $("#oficina").close();
  if (aberto) await fechar();
  montaPrateleira();
  egor("Achei seu feedback. Valeu!", false, "amei");
  const l = montaCarteira(), prox = l[0];
  mostra($("#carteirinha"));
  atende(prox ? `${t.nome} devolvida! Valeu!` : "Devolveu tudo! Sócio do mês.", prox ? "amei" : "coral");
  const selo = $(`#carimbos [data-id="${t.id}"]`);
  selo?.scrollIntoView({ block: "nearest" });
  await Promise.all($("#carteirinha").getAnimations().map((a) => a.finished.catch(() => {}))); // o carimbo cai depois que a janela pousa
  if (selo?.isConnected && $("#carteirinha").open) { carimba(selo, ["#ffcf7d", "#3fe0cf", "#f07aa0", "#fff3b8"], prox ? 40 : 110); SOM.abre(); }
}
$("#balcao").onclick = () => {
  if (ocupado || aberto || !eu) return;
  const l = montaCarteira();
  mostra($("#carteirinha"), [...document.querySelectorAll("#carimbos li")], $("#balcao")); atende(saudacao(l), l.length ? "placa" : "coral");
};

/* ---------- Reuniões: as duas salas ---------- */
let salas = null, pediuSalas = 0;
function montaSalas(erro = false) {
  montaProjetos($("#projetos2"));
  const q = salas?.discord.quem, r = proxima();
  $("#qreuniao").textContent = r ? `Próxima: ${DIAS[r.dia].toLowerCase()}, ${hora(r)} · ${r.quem.length ? `Apresentam: ${r.quem.join(", ")}` : "Participação geral"}` : "Nenhuma marcada";
  $("#qsala").textContent = q?.length ? `${conta(q.length, "pessoa", "pessoas")} na sala` : "Entrar nas salas";
  $("#porta").classList.toggle("cheia", !!q?.length);
  $("#sdiscord").textContent = q?.length ? `${conta(q.length, "pessoa", "pessoas")} da equipe agora` : q ? "Ninguém da equipe agora" : salas || erro ? "Não consegui ver quem está" : "Vendo quem está…";
  $("#sclickup").textContent = salas?.clickup.url ? "O ClickUp não mostra quem está" : salas ? "Falta o link da sala" : erro ? "Sem conexão" : "Buscando…";
  for (const [a, s] of [["#edc", salas?.discord], ["#ecu", salas?.clickup]]) { $(a).hidden = !s?.url; if (s?.url) $(a).href = s.url; }
  $("#edc").textContent = "Entrar na call";
  $("#dentrosala").replaceChildren(...(q ?? []).map((p) => {
    const li = cria("li"), f = cria("span", "", p.nome[0]);
    if (p.foto) { const i = new Image(); i.alt = ""; i.onload = () => f.replaceChildren(i); i.src = p.foto; } // sem foto, fica a inicial
    li.append(f, p.nome);
    return li;
  }));
  window.g3?.salas();
}
async function buscaSalas() {
  const n = ++pediuSalas;
  const d = await chama("salas").then((r) => r.ok ? r.json() : null).catch(() => null);
  if (n !== pediuSalas) return;
  if (d?.discord) salas = d; else if (salas) salas.discord.quem = null; // não mostra gente de antes como se fosse agora
  montaSalas(!d);
}
$("#porta").onclick = () => {
  if (ocupado || aberto) return;
  montaSalas(); mostra($("#reunioes"), [...document.querySelectorAll(".sala")], $("#porta"));
  egor(salas?.discord.quem?.length ? "Tem gente na sala!" : "Qual sala vai ser?"); buscaSalas();
};
setInterval(() => { if (!document.hidden && ($("#reunioes").open || ["reunioes", "discord", "clickup"].includes(window.g3?.lugar))) buscaSalas(); }, 2e4);

/* ---------- Presença: quem veio em cada reunião ---------- */
let pres = null, presEm = 0;
const hojePres = () => pres?.dias.find((d) => d.dia === pres.aberta), chegou = () => !!hojePres()?.pessoas.find((p) => p.eu)?.veio;
function montaPresenca() {
  const d = hojePres();
  $("#cheguei").hidden = !d || chegou(); $("#qpres").textContent = !pres ? "Buscando…" : d ? `${d.pessoas.filter((p) => p.veio).length} de ${d.pessoas.length} já chegaram` : "A lista abre 15 minutos antes da reunião";
  $("#dias").replaceChildren(...(pres?.dias.length ? pres.dias.map((d) => {
    const s = cria("section", "dia"), foi = d.pessoas.filter((p) => p.veio), nao = d.pessoas.filter((p) => !p.veio), b = cria("div", "progresso"), i = cria("i");
    i.style.width = `${d.pessoas.length ? 100 * foi.length / d.pessoas.length : 0}%`; b.append(i);
    const h = cria("header"); h.append(cria("h3", "", `${DIAS[new Date(`${d.dia}T12:00Z`).getUTCDay()]}, ${d.dia.slice(8)}/${d.dia.slice(5, 7)}`), cria("strong", "", `${foi.length} de ${d.pessoas.length}`)); s.append(h, b);
    for (const [t, l, c] of [["Participaram", foi, "veio"], [d.acabou ? "Não marcaram presença" : "Ainda não chegaram", nao, "falta"]]) {
      if (!l.length) continue;
      const u = cria("ul", c);
      u.append(...l.map((p) => {
        const li = cria("li"), x = cria(pres.admin ? "button" : "span", p.eu ? "eu" : ""); x.append(cria("i", "", p.nome[0]), p.nome);
        if (pres.admin) { x.setAttribute("aria-label", `${p.nome}: ${p.veio ? "marcar que não veio" : "marcar que veio"}`); x.onclick = () => mandaPres({ acao: "corrige", dia: d.dia, quem: p.id, veio: !p.veio }); }
        li.append(x); return li;
      }));
      s.append(cria("h4", "", t), u);
    }
    return s;
  }) : pres ? [cria("p", "nada", "Nenhuma reunião registrada ainda.")] : []));
  window.g3?.presenca?.();
}
async function buscaPres(corpo) {
  const r = await chama("presenca", corpo).catch(() => null), d = await r?.json().catch(() => null);
  if (!r?.ok || !d?.dias) throw new Error(d?.error ?? "Sem conexão. Tente de novo.");
  pres = d; presEm = Date.now(); montaPresenca();
}
let marcando = false;
async function mandaPres(corpo) {
  if (marcando) return;
  marcando = true; $("#cheguei").disabled = true; $("#apres").textContent = "";
  try {
    await buscaPres(corpo); SOM.item(4);
    if (corpo.acao === "cheguei") { SOM.abre(); $("#apres").textContent = "Presença marcada!"; egor("Bora pra reunião!", true, "amei"); solta(innerWidth / 2, innerHeight / 2, 30, ["#ffcf7d", "#3fe0cf", "#f07aa0"], { forca: 10, sobe: 9, peso: .35 }); }
  } catch (e) { $("#apres").textContent = e.message; if (!$("#presenca").open) egor(e.message, false, "nervoso"); }
  marcando = false; $("#cheguei").disabled = false;
}
function abrePres() {
  if (ocupado || aberto) return;
  $("#reunioes").close(); $("#apres").textContent = ""; montaPresenca(); mostra($("#presenca"), [...document.querySelectorAll(".dia")].slice(0, 6)); $("#dias").scrollTop = 0;
  buscaPres().catch((e) => { $("#apres").textContent = e.message; if (!pres) $("#qpres").textContent = ""; });
}
$("#cheguei").onclick = () => mandaPres({ acao: "cheguei" });
$("#vaipres").onclick = abrePres;
$("#pres3").onclick = () => hojePres() && !chegou() ? mandaPres({ acao: "cheguei" }) : abrePres();
setInterval(() => { if (!document.hidden && $("#presenca").open && !marcando && Date.now() - presEm > 2e4) buscaPres().catch(() => {}); }, 2e4);

/* ---------- Parede de ideias ---------- */
let ideias = null, pedido = 0, escrevendo = 0;
const porNota = (a, b) => b.media - a.media || b.notas - a.notas;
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
function bilhete(i) {
  const e = cria("article", "ideia"), pe = cria("footer"), n = [...i.id].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7);
  e.dataset.id = i.id;
  e.style.setProperty("--cor", ["#ffcf7d", "#f07aa0", "#3fe0cf", "#9ba1ff"][n % 4]);
  e.style.setProperty("--g", [-1.5, 1.1, -.6, 1.6, .5, -1][n % 6] + "deg");
  e.style.setProperty("--t", 1 + .06 * i.media); // nota maior, bilhete maior
  e.append(cria("p", "", i.texto), cria("small", "", `por ${i.autor}`), pe);
  if (i.texto.length > 130) {
    e.classList.toggle("curta", !abertas.has(i.id));
    const b = cria("button", "", abertas.has(i.id) ? "Ler menos" : "Ler tudo"); b.dataset.f = "ler";
    b.onclick = () => { if (!abertas.delete(i.id)) abertas.add(i.id); e.classList.toggle("curta", !abertas.has(i.id)); b.textContent = abertas.has(i.id) ? "Ler menos" : "Ler tudo"; };
    pe.prepend(b);
  }
  const notas = cria("div", "notas"); notas.setAttribute("role", "group"); notas.setAttribute("aria-label", "Sua nota");
  for (let n = 1; n <= 5; n++) {
    const b = cria("button", n <= i.nota ? "minha" : "", "★"); b.dataset.f = `nota${n}`;
    b.setAttribute("aria-label", `Nota ${n}`); b.setAttribute("aria-pressed", n === i.nota); b.onclick = () => avalia(i.id, n); notas.append(b);
  }
  pe.before(notas, cria("small", "media", i.notas ? `Média ${i.media.toFixed(1).replace(".", ",")} · ${conta(i.notas, "nota", "notas")}` : "Sem notas ainda"));
  if (i.minha) { const t = cria("button", "", "Tirar"); t.dataset.f = "tirar"; t.onclick = () => tira(i); pe.append(t); }
  return e;
}
/* As de maior nota ficam no meio: as colunas enchem do centro para fora, cada uma crescendo para baixo e para cima. */
function montaParede() {
  $("#parede").disabled = !ideias;
  if (!ideias) return;
  $("#qideias").textContent = conta(ideias.length, "ideia", "ideias");
  window.g3?.ideias();
  const onde = new Map([...document.querySelectorAll(".ideia")].map((e) => [e.dataset.id, e.getBoundingClientRect()]));
  const foco = document.activeElement?.closest(".ideia") && [document.activeElement.closest(".ideia").dataset.id, document.activeElement.dataset.f];
  const n = innerWidth < 560 ? 1 : innerWidth < 900 ? 2 : 4, meio = (n - 1) / 2;
  const ordem = [...Array(n).keys()].sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio));
  const cols = ordem.map(() => []);
  [...ideias].sort(porNota).forEach((i, k) => {
    const c = cols[ordem[k % n]], volta = Math.floor(k / n);
    if (n > 1 && volta && volta % 2 === 0) c.unshift(bilhete(i)); else c.push(bilhete(i));
  });
  $("#mural").replaceChildren(...(ideias.length ? cols.map((c) => { const d = cria("div"); d.append(...c); return d; }) : [cria("p", "", "Parede vazia. Qual jogo você queria fazer?")]));
  if (foco) $(`.ideia[data-id="${foco[0]}"] [data-f="${foco[1]}"]`)?.focus({ preventScroll: true });
  if (!$("#ideias").open || calmo.matches) return;
  for (const e of document.querySelectorAll(".ideia")) { // cada bilhete desliza do lugar antigo para o novo
    const a = onde.get(e.dataset.id), b = e.getBoundingClientRect();
    if (!a) e.animate({ transform: ["translateY(-120px) scale(1.7) rotate(14deg)", "none"], opacity: [0, 1] }, { duration: 420, easing: MOLA });
    else if (Math.hypot(a.x - b.x, a.y - b.y) > 1) e.animate({ transform: [`translate(${a.x - b.x}px,${a.y - b.y}px)`, "none"] }, { duration: 420, easing: MOLA });
  }
}
async function avalia(id, n) {
  const i = ideias.find((x) => x.id === id); if (!i) return;
  const antes = { nota: i.nota, notas: i.notas, media: i.media }, nota = n === i.nota ? 0 : n; // clicar na mesma estrela tira a nota
  const soma = i.media * i.notas - i.nota + nota; i.notas += (nota ? 1 : 0) - (i.nota ? 1 : 0); i.media = i.notas ? soma / i.notas : 0; i.nota = nota;
  montaParede(); recado(""); // muda na hora e confirma depois
  if (nota) { SOM.abre(); const [x, y] = centro($(`.ideia[data-id="${id}"] [data-f="nota${n}"]`)); solta(x, y, 4 + n * 4, ["#ffb62e", "#3fe0cf", "#eef6f3"], { forca: 6, sobe: 8, peso: .3, tam: 9 }); } else SOM.item(0);
  try { await pede({ acao: "nota", id, nota }); } catch (e) { const j = ideias.find((x) => x.id === id); if (j) Object.assign(j, antes); montaParede(); recado(`A nota não entrou. ${e.message}`, true); }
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
    await pede({ acao: "colar", texto: f.texto.value });
    f.texto.value = ""; SOM.baque(); recado("Colada!"); egor(sorteia(["Essa eu queria jogar!", "Boa! Já imagino.", "Anotado na parede."]), true, "amei");
    const nova = ideias.find((i) => i.minha), el = nova && $(`.ideia[data-id="${nova.id}"]`);
    if (el) { el.scrollIntoView({ block: "nearest" }); const [x, y] = centro(el); solta(x, y, 18, POEIRA, { poeira: true, forca: 7, sobe: 1, peso: .02, largo: 160 }); }
  } catch (x) { recado(`Não colou. ${x.message}`, true); }
  b.disabled = false; b.textContent = "Colar na parede"; f.texto.focus();
};
$("#parede").onclick = () => {
  if (ocupado || aberto || !ideias) return;
  recado(""); montaParede(); mostra($("#ideias"), [...document.querySelectorAll(".ideia")], $("#parede"));
  const m = $("#mural"); m.scrollTop = innerWidth < 560 ? 0 : (m.scrollHeight - m.clientHeight) / 2;
  buscaIdeias();
};
let larguraAntes = innerWidth;
addEventListener("resize", () => { if (innerWidth !== larguraAntes) { larguraAntes = innerWidth; montaParede(); } });

/* ---------- A fita vem para a frente ---------- */
const frente = $("#frente"), voo = $(".voo"), cena = $(".cena"), cubo = $(".cubo"), raios = $(".raios"), dentro = $(".dentro");
let aberto = null, ocupado = false, pular = false, ritmo = 1, ativas = [];
const vistas = new Set();
const gira = (x, y, z = 0) => `rotateX(${x}deg) rotateY(${y}deg) rotateZ(${z}deg)`;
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

/* A fita que voa: o botão da estante ou, no 3D, o lugar dela na tela. */
function peca(id) {
  const g = window.g3;
  if (!g) return caixas.get(id);
  const nada = { finished: Promise.resolve(), cancel() {}, finish() {} };
  return { getBoundingClientRect: () => g.ret(id), animate: () => nada, focus: () => g.foca(), classList: { add: () => g.some(id, true), remove: () => g.some(id, false) } };
}

async function abrir(j) {
  if (ocupado || aberto) return;
  soltaCamera();
  ocupado = true; pular = false; aberto = j;
  ritmo = vistas.has(j.id) ? 1.3 : 1; vistas.add(j.id); // já viu essa fita: abre mais rápido
  const c = peca(j.id), cores = [j.cor, "#ffcf7d", "#3fe0cf", "#f07aa0", "#eef6f3"];
  pinta(frente, j); enche(j);
  cubo.replaceChildren(desenhoFita(j), cria("span", "verso"));
  document.body.style.overflow = "hidden"; $("#galpao").inert = true;
  egor(sorteia(["Boa escolha!", "Essa é boa.", "Rebobinada e pronta.", "Deixa que eu pego."]));

  // 1. Encolhe na prateleira antes de saltar
  const pe = c.getBoundingClientRect();
  await move(c, { transform: ["none", "scale(1.1,.8)", "scale(.94,1.1) translateY(-6px)"] }, 70);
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
    ], 300, "linear"),
    move(cubo, [{ transform: gira(0, 0) }, { transform: gira(-14, 200, o.x < 0 ? 12 : -12), offset: .55 }, { transform: gira(0, 360) }], 300),
  ]);
  // 3. Bate, estoura e já abre
  toca("baque"); toca("abre"); tremor(8);
  if (!pular) { const [x, y, r] = centro(cena); solta(x, y - r.height * .2, 34, cores, { forca: 10, sobe: 10, peso: .4, tam: 12, largo: r.width * .5 }); }
  await Promise.all([
    move(cena, { transform: ["scale(1.18,.76)", "scale(.94,1.1)", "none"] }, 130),
    move(raios, { transform: ["scale(0) rotate(0deg)", "scale(1) rotate(40deg)"], opacity: [0, 1] }, 130),
  ]);

  // 4. Mergulha e os objetos pulam para fora
  dentro.style.visibility = "visible";
  const [mx, my] = centro($(".miolo")), itens = [...$("#itens").children];
  await Promise.all([
    move(cubo, { transform: [gira(0, 0), gira(-24, 0)] }, 170, "ease-in"),
    move(voo, { transform: ["none", "scale(2.6)"], opacity: [1, 1, 0] }, 170, "ease-in"),
    move(dentro, { transform: ["scale(.4)", "none"] }, 240, MOLA, 40),
    move(dentro, { opacity: [0, 1] }, 80, "linear", 40),
    ...itens.map((e, i) => {
      const [x, y] = centro(e); toca("item", i);
      return move(e, { transform: [`translate(${mx - x}px,${my - y}px) scale(0) rotate(${i % 2 ? 50 : -50}deg)`, "none"] }, 230, MOLA, 70 + i * 22);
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
  const c = peca(aberto.id), [mx, my] = centro($(".miolo"));
  frente.classList.add("abrindo");
  const itens = [...$("#itens").children];
  // Os objetos voltam para dentro da fita
  await Promise.all(itens.map((e, i) => { const [x, y] = centro(e); return move(e, { transform: ["none", `translate(${mx - x}px,${my - y}px) scale(0)`] }, 80, "ease-in", i * 6); }));
  voo.getAnimations().forEach((a) => a.cancel()); raios.getAnimations().forEach((a) => a.cancel());
  await Promise.all([
    move(dentro, { transform: ["none", "scale(.35)"], opacity: [1, 0] }, 90, "ease-in"),
    move(cubo, { transform: [gira(-24, 0), gira(0, 0)] }, 90),
  ]);
  toca("baque"); tremor(4);
  const o = origem(c); toca("pega");
  await Promise.all([
    move(cubo, { transform: [gira(0, 0), gira(0, -360)] }, 230),
    move(voo, [{ transform: em(0, 0, 1), easing: "ease-out" }, { transform: em(o.x * .55, o.y * .55 - 70, (1 + o.s) / 2), offset: .5, easing: "ease-in" }, { transform: em(o.x, o.y, o.s) }], 230, "linear"),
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
  const f = [...dentro.querySelectorAll("button,a[href],input")], i = f.indexOf(document.activeElement);
  if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0).focus(); }
});

/* ---------- Dados ao vivo ---------- */
let novos = null, ultimo = 0;
function recebe(d) {
  if (aberto || $("dialog[open]")) { novos = d; return; } // não mexe no que a pessoa está olhando
  ({ jogos, reunioes, links, eu } = d);
  montaPrateleira(); montaTelao(); montaBancada(); montaSalas();
}
async function atualiza() {
  $("#denovo").hidden = true;
  try {
    const r = await chama("dados"), d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error ?? "Sem conexão.");
    buscaIdeias(); buscaSalas(); buscaPres().catch((e) => console.error("presença", e)); if (Date.now() - fbEm > 6e5) buscaFb().catch((e) => console.error("feedback", e));
    const primeira = !ultimo;
    if (primeira) cara();
    recebe(d); if (primeira && eu) fala(saudacao(afaz())); ultimo = Date.now();
    $("#estado").textContent = `Dados ao vivo · ${new Date(d.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
  } catch (e) {
    $("#estado").textContent = ultimo ? "Sem conexão · mostrando os últimos dados" : "Não abriu";
    if (ultimo) return;
    fala(e instanceof TypeError ? "Sem conexão." : e.message); cara("nervoso"); $("#denovo").hidden = false;
    $("#resumo").textContent = $("#qfitas").textContent = $("#qideias").textContent = "";
  }
}
$("#denovo").onclick = () => { fala("Vou tentar…"); atualiza(); };
/* ---------- Galpão 3D (galpao3d.js). Sem ele, ou se o aparelho não aguentar, fica a estante simples. ---------- */
const corpo = document.body.classList;
function sem3d() { window.g3 = null; corpo.remove("espera3", "g3", "andando"); }
window.shed = {
  get jogos() { return jogos; }, get eu() { return eu; }, get salas() { return salas; }, get ideias() { return ideias; }, get ocupado() { return ocupado; }, get aberto() { return aberto; },
  presente: () => ({ aberta: !!hojePres(), chegou: chegou() }), achar, naOrdem, reuniaoDaVez, montaProjetos, meuTeste, pendente, alugada, prazo, conta, proxima, DIAS, hora, abrir, fala, SOM, afaz, buscaSalas, sem3d,
  acesa: (id) => !!caixas.get(id)?.classList.contains("acesa"),
};
if ((() => { try { return document.createElement("canvas").getContext("webgl2"); } catch { return null; } })()) {
  const desiste = () => { if (!window.g3) corpo.remove("espera3"); };
  corpo.add("espera3"); setTimeout(desiste, 15000);
  addEventListener("error", (e) => { if (e instanceof ErrorEvent || e.target === $("#m3d")) desiste(); }, true);
  const m = $("#m3d"); m.type = "module"; m.src = m.dataset.src;
}
montaTelao(); atualiza();
setInterval(() => { if (!document.hidden) atualiza(); }, 12e4);
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - ultimo > 12e4) atualiza(); });
