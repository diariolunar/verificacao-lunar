const subs = { A1: "Chama Eterna", A2: "Entre Reinos", A6: "Trono Profano", A7: "Margens de Mundos", A10: "Quasar", A13: "Luar Profano", A15: "Pétalas ao Vento", A17: "Luar de Prata", A18: "Luar Sereno", PORTAL: "Portal Lunar" };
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
  identidade.fetchPriority = "high";
  identidade.src = sub === "A17" ? "./assets/banners/a17-v2.png" : `./assets/banners/${sub.toLowerCase()}-v2.webp`;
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
    try {
      const response = await fetch("/api/cadastro", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({...Object.fromEntries(new FormData(form)),sub})});
      const result = await response.json();
      if (result.status === "obra_existente") {
        mensagem.textContent = "";
        document.getElementById("duplicada").showModal();
        return;
      }
      if (!response.ok || result.status !== "cadastrado") throw Error();
      form.reset();
      form.hidden = true;
      document.getElementById("titulo").textContent = "Cadastro enviado!";
    } catch { mensagem.textContent = "Não foi possível enviar. Confira os dados e tente novamente."; }
    finally { botao.disabled = false; }
  });
}
