import { db } from "./firebase.js";
import { collection, doc, writeBatch } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

const subs = { A1: "Chama Eterna", A2: "Entre Reinos", A6: "Trono Profano", A7: "Margens de Mundos", A10: "Quasar", A13: "Luar Profano", A15: "Pétalas ao Vento", A18: "Luar Sereno", PORTAL: "Portal Lunar" };
const sub = new URLSearchParams(location.search).get("sub")?.toUpperCase();
const form = document.getElementById("cadastro");
const mensagem = document.getElementById("mensagem");
if (!Object.hasOwn(subs, sub)) {
  form.hidden = true;
  document.getElementById("titulo").textContent = "Link de cadastro inválido";
} else {
  document.getElementById("titulo").textContent = `Cadastro • ${subs[sub]}`;
  document.body.dataset.sub = sub;
  const identidade = document.getElementById("identidade");
  identidade.src = `./assets/subs/${sub.toLowerCase()}.${sub === "A2" ? "jpg" : "png"}`;
  identidade.alt = `Identidade visual ${subs[sub]}`;
  identidade.hidden = false;
  for (const [select, campo, input] of [["longos", "longosCampo", "capitulosLongos"], ["curtos", "curtosCampo", "capitulosCurtos"]]) {
    form.elements[select].addEventListener("change", () => {
      const mostrar = form.elements[select].value === "sim";
      document.getElementById(campo).hidden = !mostrar;
      form.elements[input].required = mostrar;
      if (!mostrar) form.elements[input].value = "";
    });
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    mensagem.textContent = "Enviando...";
    const valor = nome => form.elements[nome].value.trim();
    const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Fortaleza" });
    const membro = doc(collection(db, "v2_subs", sub, "membros"));
    const obra = doc(db, "v2_subs", sub, "obras", membro.id);
    const gatilhoObra = valor("gatilhosObra");
    const temGatilho = !/^n[aã]o[.!]?$/i.test(gatilhoObra);
    const batch = writeBatch(db);
    batch.set(membro, { nome: valor("nome"), user: valor("user"), semana: 0, gatilhos: /^n[aã]o[.!]?$/i.test(valor("gatilhos")) ? "" : valor("gatilhos"), ativo: true, criadoEm: hoje, atualizadoEm: hoje });
    batch.set(obra, { titulo: valor("obra"), link: valor("link"), membroId: membro.id, isPoesia: false, capitulosMais4100: valor("capitulosLongos"), capitulosMenos500: valor("capitulosCurtos"), prologoMais1000: valor("prologo") === "sim", observacoes: temGatilho ? `Gatilhos da obra: ${gatilhoObra}` : "", alternativaTitulo: "", alternativaLink: "", alternativaIsPoesia: false, alternativaCapitulosMais4100: "", alternativaCapitulosMenos500: "", alternativaPrologoMais1000: false, alternativaObservacoes: "", criadoEm: hoje, atualizadoEm: hoje });
    try { await batch.commit(); form.reset(); form.hidden = true; document.getElementById("titulo").textContent = "Cadastro enviado!"; }
    catch (error) { console.error(error); mensagem.textContent = "Não foi possível enviar. Tente novamente."; botao.disabled = false; }
  });
}
