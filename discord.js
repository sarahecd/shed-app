"use strict";
/* Login e links quando o galpão roda dentro do Discord. Fora dele (no computador), nada disso é usado. */
const NO_DISCORD = new URLSearchParams(location.search).has("frame_id");
const APP_ID = "1583192759106281623";
let sdk = null, sessao = null, entrando = null;

/* O navegador pode proibir guardar coisas dentro de um quadro: aí só não lembra. */
const memoria = {
  le(k) { try { return localStorage.getItem(k); } catch { return null; } },
  guarda(k, v) { try { localStorage.setItem(k, v); } catch { /* segue sem guardar */ } },
  apaga(k) { try { localStorage.removeItem(k); } catch { /* idem */ } },
};

const base64 = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function entra() {
  if (!sdk) {
    const { DiscordSDK } = await import("./discord-sdk.js");
    sdk = new DiscordSDK(APP_ID, { disableConsoleLogOverride: true });
  }
  await sdk.ready();
  const verifier = base64(crypto.getRandomValues(new Uint8Array(32)));
  const desafio = base64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  const { code } = await sdk.commands.authorize({
    client_id: APP_ID, response_type: "code", state: "", prompt: "none", scope: ["identify"],
    code_challenge: desafio, code_challenge_method: "S256",
  }).catch((e) => { console.error("authorize", e); throw new Error("O login do Discord não foi concluído."); });
  const r = await fetch("api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, verifier }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.token) throw new Error(d.error ?? "Não consegui entrar agora.");
  sessao = d.token;
}
/* Um login por vez, mesmo com vários pedidos juntos. */
const garante = () => entrando ??= entra().finally(() => { entrando = null; });

/** Igual ao fetch, com a pessoa logada. Sessão vencida: entra de novo uma vez. */
async function chama(caminho, corpo) {
  const vai = () => fetch(`api/${caminho}`, {
    method: corpo ? "POST" : "GET", body: corpo && JSON.stringify(corpo), cache: "no-store",
    headers: { ...(corpo && { "Content-Type": "application/json" }), ...(sessao && { "x-shed-token": sessao }) },
  });
  if (!NO_DISCORD) return vai();
  if (!sessao) await garante();
  const r = await vai();
  if (r.status !== 401) return r;
  sessao = null; await garante();
  return vai();
}

if (NO_DISCORD) {
  document.documentElement.classList.add("no-discord");
  // Links só abrem pelo próprio Discord.
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a) return;
    e.preventDefault();
    sdk?.commands.openExternalLink({ url: a.href }).catch((x) => console.error("link", x));
  });
}
