import {
  abrirModal,
  copiarTexto,
  escapeHTML,
  mostrarToast
} from "./utils.js";

import {
  buscarPreparacaoAtividade, podeEditarPreparacao,
  salvarPreparacaoAtividade
} from "./data.js";

function configurarSomenteLeitura(form, dadosSalvos) {
  if (!dadosSalvos) {
    form.insertAdjacentHTML("afterbegin", "<p>Nenhuma preparação salva pelo A-6 ou A-7.</p>");
  }
  for (const campo of form.querySelectorAll("input, select")) campo.disabled = true;
  form.querySelector('[type="submit"]').disabled = !dadosSalvos;
  form.querySelector(".btn.secondary")?.remove();
}

function campoTexto(id, label, tipo = "text", atributos = "") {
  return `
    <div class="form-row">
      <label for="${id}">${label}</label>
      <input id="${id}" name="${id}" type="${tipo}" ${atributos} required />
    </div>
  `;
}

function obterDadosComuns(form) {
  const dados = new FormData(form);

  return {
    obra: String(dados.get("nomeObra") || "").trim(),
    autor: String(dados.get("autor") || "").trim(),
    user: String(dados.get("user") || "").trim(),
    link: String(dados.get("link") || "").trim()
  };
}

function preencherDadosComuns(form, dados = {}) {
  const valores = dados || {};

  form.elements.nomeObra.value = valores.obra || "";
  form.elements.autor.value = valores.autor || "";
  form.elements.user.value = valores.user || "";
  form.elements.link.value = valores.link || "";
}

function abrirExportacao(titulo, texto) {
  abrirModal(titulo, `
    <div class="grid">
      <textarea id="textoAtividadeExportada" readonly>${escapeHTML(texto)}</textarea>

      <div class="form-actions">
        <button class="btn" type="button" id="copiarAtividadeButton">Copiar texto</button>
      </div>
    </div>
  `);

  document.getElementById("copiarAtividadeButton")?.addEventListener("click", async () => {
    try {
      await copiarTexto(document.getElementById("textoAtividadeExportada")?.value || "");
      mostrarToast("Texto copiado.");
    } catch (error) {
      console.error(error);
      mostrarToast("Não foi possível copiar o texto.");
    }
  });
}

export function gerarLeituraLunar(subId, dados) {
  const prologo = dados.prologoMaisDeMil === "sim" ? "Sim" : "Não";
  const capitulos = dados.temCapitulosLongos ? dados.capitulosLongos : "Não";
  const capitulosCurtos = dados.temCapitulosCurtos ? dados.capitulosCurtos : "Não";

  const modelos = {
    A10: `━─────── • 𝐒𝐔𝐁 𝐀-10 • ───────━
🌙🪽 LEITURA LUNAR

🌋 Nome da Obra: ${dados.obra}
🪽 Autor: ${dados.autor}
🔥 User: ${dados.user}
🔗 Link: ${dados.link}

🌙 Prólogo com mais de 1.000 palavras? ${prologo}
🌋 Capítulos com mais de 4.100 palavras? ${capitulos}
🪶 Capítulos com 500 palavras ou menos? ${capitulosCurtos}

━─────── • 𝐏𝐫𝐨𝐣. 𝐋𝐮𝐧𝐚𝐫 • ───────━`,
    A13: `∘₊✧──────── ☾ ────────✧₊∘
𓆩❦𓆪 𝐋𝐔𝐀𝐑 𝐏𝐑𝐎𝐅𝐀𝐍𝐎 • 𝐀-𝟏𝟑 𓆩❦𓆪
✦ 𝐋𝐄𝐈𝐓𝐔𝐑𝐀 𝐋𝐔𝐍𝐀𝐑 ✦
∘₊✧──────── ☾ ────────✧₊∘

𓉸 𝕹𝖔𝖒𝖊 𝖉𝖆 𝕺𝖇𝖗𝖆: ${dados.obra}
❦ 𝕬𝖚𝖙𝖔𝖗: ${dados.autor}
☯️︎ 𝖀𝖘𝖊𝖗: ${dados.user}
✧ 𝕷𝖎𝖓𝖐: ${dados.link}

☾ Prólogo com mais de 1.000 palavras? ${prologo}
✦ Capítulos com mais de 4.100 palavras? ${capitulos}
❦ Capítulos com 500 palavras ou menos? ${capitulosCurtos}

∘₊✧──── 𝐏𝐑𝐎𝐉. 𝐋𝐔𝐍𝐀𝐑 ────✧₊∘`,
    A15: `🌸 ⋆｡˚♡ ──────────── ♡˚｡⋆ 🌸
🌙 LEITURA LUNAR 🌙

🌸 Nome da Obra: ${dados.obra}
🩷 Autor: ${dados.autor}
💐 User: ${dados.user}
🔗 Link: ${dados.link}

🌸 Prólogo com mais de 1.000 palavras? ${prologo}
🩷 Capítulos com mais de 4.100 palavras? ${capitulos}
💗 Capítulos com 500 palavras ou menos? ${capitulosCurtos}

🌸 ⋆｡˚♡ ──────────── ♡˚｡⋆ 🌸`,
    A18: `｡･ﾟﾟ･　☾︎　🪷　✧　🌙　✧　🪷　☽︎　･ﾟﾟ･｡
🌙 LEITURA LUNAR 🌙
· · ───── · 🦋  · ───── · ·

📖 Nome da Obra: ${dados.obra}
🪷 Autor: ${dados.autor}
🤍 User: ${dados.user}
🔗 Link: ${dados.link}

🌙 Prólogo com mais de 1.000 palavras? ${prologo}
🪷 Capítulos com mais de 4.100 palavras? ${capitulos}
🦋 Capítulos com 500 palavras ou menos? ${capitulosCurtos}

🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷`,
    A1: `🏮🔥 Cʜᴀᴍᴀ ᴇᴛᴇʀɴᴀ 🅐 ❶ 🐦‍🔥🍁
               🌙 Leitura Lunar

🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶

🔥 Nome da Obra: ${dados.obra}
🐦‍🔥 Autor(a): ${dados.autor}
🍁 User: ${dados.user}
🔗 Link: ${dados.link}

🔶 Prólogo com mais de 1.000 palavras? ${prologo}

🏮 Capítulos com mais de 4.100 palavras? ${capitulos}

🍁 Capítulos com menos de 500 palavras? ${capitulosCurtos}

🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶`,
    A2: `🐉✨🧙‍♀️ ⋆｡˚✦ ─ ⭒ ─ ✦˚｡⋆ 🏰✨🧚‍♀️

⤷🌙🧚‍♀️  LEITURA LUNAR ˎˊ˗

📖Nome da Obra: ${dados.obra}
👤 Autor: ${dados.autor}
🧙‍♀️ User: ${dados.user}
🔗 Link: ${dados.link}
📜 Prólogo com mais de 1.000 palavras? ${prologo}
🐉 Capítulos com mais de 4.100 palavras? ${capitulos}
🧚‍♀️ Capítulos com 500 palavras ou menos? ${capitulosCurtos}

🐉✨🧙‍♀️ ⋆｡˚✦ ─ ⭒ ─ ✦˚｡⋆ 🏰✨🧚‍♀️`,
    A6: `𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐

🔥 LEITURA LUNAR 🔥

𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐

🩸 Nome da Obra: ${dados.obra}
⛓️ Autor(a): ${dados.autor}
🕯️ User: ${dados.user}
🔗 Link: ${dados.link}

👁️ O prólogo contém mais de mil palavras? Se sim, quantas? ${prologo}

📖 A obra ultrapassa 4.1k palavras? Se sim, quais capítulos? Apenas números: ${capitulos}

🗝️ A obra tem capítulos com 500 palavras ou menos? Se sim, quais capítulos? Apenas números: ${capitulosCurtos}

𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐`,
    A7: `🗺️✦━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✦🗺️
                🌙 LEITURA LUNAR ✨
             A-7 MARGENS DE MUNDOS
🗺️✦━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✦🗺️

📖 Nome da Obra: ${dados.obra}
✒️ Autor(a): ${dados.autor}
🌿 User: ${dados.user}
🔗 Link: ${dados.link}

🧭  O prólogo contém mais de mil palavras? ${prologo}

🌍 A obra tem capítulos que ultrapassa 4.1k palavras? Quais? ${capitulos}

🗝️ A obra tem capítulos com 500 palavras ou menos? Quais? ${capitulosCurtos}

━━━━━━━━━━━ ✦ ━━━━━━━━━━━

🌌 Que os mundos sejam abertos, que as leituras atravessem fronteiras,
e que cada obra encontre seu caminho nas 𝐌𝐚𝐫𝐠𝐞𝐧𝐬 𝐝𝐞 𝐌𝐮𝐧𝐝𝐨𝐬.`,
    A17: `🌙✦ ⋆｡˚ ☾ ˚｡⋆ ✦🌙
𝐀-𝟏𝟕 • 𝐋𝐔𝐀𝐑 𝐃𝐄 𝐏𝐑𝐀𝐓𝐀
━━━━━━━ ☽✧☾ ━━━━━━━
🌕 𝐋𝐄𝐈𝐓𝐔𝐑𝐀 𝐋𝐔𝐍𝐀𝐑
━━━━━━━ ☽✧☾ ━━━━━━━

📖 𝐎𝐛𝐫𝐚: ${dados.obra}
✦ 𝐀𝐮𝐭𝐨𝐫(𝐚): ${dados.autor}
✧ 𝐔𝐬𝐞𝐫: ${dados.user}
🔗 𝐋𝐢𝐧𝐤: ${dados.link}

🌒 𝐎 𝐩𝐫𝐨́𝐥𝐨𝐠𝐨 𝐜𝐨𝐧𝐭𝐞́𝐦 𝐦𝐚𝐢𝐬 𝐝𝐞 𝟏𝐊 𝐝𝐞 𝐩𝐚𝐥𝐚𝐯𝐫𝐚𝐬? ${prologo}

🌕 𝐀𝐥𝐠𝐮𝐦 𝐜𝐚𝐩𝐢́𝐭𝐮𝐥𝐨 𝐮𝐥𝐭𝐫𝐚𝐩𝐚𝐬𝐬𝐚 𝟒.𝟏𝐊 𝐩𝐚𝐥𝐚𝐯𝐫𝐚𝐬? ${capitulos}

🌘 𝐀𝐥𝐠𝐮𝐦 𝐜𝐚𝐩𝐢́𝐭𝐮𝐥𝐨 𝐭𝐞𝐦 𝟓𝟎𝟎 𝐩𝐚𝐥𝐚𝐯𝐫𝐚𝐬 𝐨𝐮 𝐦𝐞𝐧𝐨𝐬? ${capitulosCurtos}

━━━━━━━ ☽✧☾ ━━━━━━━

🤍 𝐒𝐨𝐛 𝐚 𝐥𝐮𝐳 𝐩𝐫𝐚𝐭𝐞𝐚𝐝𝐚 𝐝𝐚 𝐥𝐮𝐚, 𝐧𝐨𝐯𝐚𝐬 𝐩𝐚́𝐠𝐢𝐧𝐚𝐬 𝐬𝐞 𝐚𝐛𝐫𝐞𝐦, 𝐧𝐨𝐯𝐨𝐬 𝐮𝐧𝐢𝐯𝐞𝐫𝐬𝐨𝐬 𝐝𝐞𝐬𝐩𝐞𝐫𝐭𝐚𝐦 𝐞 𝐦𝐚𝐢𝐬 𝐮𝐦𝐚 𝐡𝐢𝐬𝐭𝐨́𝐫𝐢𝐚 𝐠𝐚𝐧𝐡𝐚 𝐬𝐞𝐮 𝐥𝐮𝐠𝐚𝐫 𝐞𝐧𝐭𝐫𝐞 𝐚𝐬 𝐞𝐬𝐭𝐫𝐞𝐥𝐚𝐬.

━━━━━━━ ☽✧☾ ━━━━━━━
𝐀-𝟏𝟕 • 𝐋𝐔𝐀𝐑 𝐃𝐄 𝐏𝐑𝐀𝐓𝐀
🌙✦ ⋆｡˚ ☾ ˚｡⋆ ✦🌙`
  };

  return modelos[subId] ?? `🌙 Leitura Lunar • ${subId}\n\nObra: ${dados.obra}\nAutor(a): ${dados.autor}\nUser: ${dados.user}\nLink: ${dados.link}\n\nPrólogo com mais de 1.000 palavras? ${prologo}\nCapítulos com mais de 4.100 palavras: ${capitulos}\nCapítulos com menos de 500 palavras: ${capitulosCurtos}`;
}

export function formatarDataCurta(dataISO) {
  const [ano, mes, dia] = String(dataISO || "").split("-");
  return ano && mes && dia ? `${dia}/${mes}` : "";
}

export function gerarChuvaEstrelas(subId, dados) {
  const prazo = formatarDataCurta(dados.prazo);
  const modelos = {
    A10: `━─────── • 𝐒𝐔𝐁 𝐀-10 • ───────━
🔥🪽CHUVA DE ESTRELAS

🌋 Nome da Obra: ${dados.obra}
🪽 Autor: ${dados.autor}
🔥 User: ${dados.user}
🔗 Link: ${dados.link}
🪶 Número de Capítulos: ${dados.numeroCapitulos}

👁️  PRAZO: Sábado - Dia ${prazo} às 12h
📖 Enviar o vídeo ou os prints para o ADM Duda: +55 35 9868-4945

━─────── • 𝐏𝐫𝐨𝐣. 𝐋𝐮𝐧𝐚𝐫 • ───────━`,
    A13: `∘₊✧──────── ☾ ────────✧₊∘

𓆩❦𓆪 𝐋𝐔𝐀𝐑 𝐏𝐑𝐎𝐅𝐀𝐍𝐎 • 𝐀-𝟏𝟑 𓆩❦𓆪

✦ 𝐂𝐇𝐔𝐕𝐀 𝐃𝐄 𝐄𝐒𝐓𝐑𝐄𝐋𝐀𝐒 ✦

∘₊✧──────── ☾ ────────✧₊∘

𓉸 𝕹𝖔𝖒𝖊 𝖉𝖆 𝕺𝖇𝖗𝖆: ${dados.obra}
❦ 𝕬𝖚𝖙𝖔𝖗: ${dados.autor}
☯️︎ 𝖀𝖘𝖊𝖗: ${dados.user}
✧ 𝕷𝖎𝖓𝖐: ${dados.link}
☾ 𝕹𝖚́𝖒𝖊𝖗𝖔 𝖉𝖊 𝕮𝖆𝖕𝖎́𝖙𝖚𝖑𝖔𝖘: ${dados.numeroCapitulos}

✦ ─────── ☾ ─────── ✦

𓆩❦𓆪 𝕻𝖗𝖆𝖟𝖔: Sábado - Dia ${prazo} às 12h
𓉸 𝕰𝖓𝖛𝖎𝖆𝖗 𝖔 𝖛𝖎́𝖉𝖊𝖔 𝖔𝖚 𝖔𝖘 𝖕𝖗𝖎𝖓𝖙𝖘 𝖕𝖆𝖗𝖆 𝖆 𝕬𝕯𝕸 𝕯𝖚𝖉𝖆:
+55 35 9868-4945

∘₊✧──── 𝐏𝐑𝐎𝐉. 𝐋𝐔𝐍𝐀𝐑 ────✧₊∘`,
    A15: `🌸 ⋆｡˚♡ ──────────── ♡˚｡⋆ 🌸

🌠CHUVA DE ESTRELAS🌠

🌸 Nome da Obra: ${dados.obra}
🩷 Autor: ${dados.autor}
💐 User: ${dados.user}
🔗 Link: ${dados.link}
💗 Número de Capítulos: ${dados.numeroCapitulos}

👁️  PRAZO: Sábado - Dia ${prazo} às 12h
📖 Enviar o vídeo ou os prints para o ADM Duda: +55 35 9868-4945

🌸 ⋆｡˚♡ ──────────── ♡˚｡⋆ 🌸`,
    A18: `｡･ﾟﾟ･　☾︎　🪷　✧　🌙　✧　🪷　☽︎　･ﾟﾟ･｡

　　　　🌠CHUVA DE ESTRELAS🌠

· · ───── · 🦋  · ───── · ·

📖 Nome da Obra: ${dados.obra}
🪷 Autor: ${dados.autor}
🤍 User: ${dados.user}
🔗 Link: ${dados.link}
🌙 Número de Capítulos: ${dados.numeroCapitulos}

👁️  PRAZO: Sábado - Dia ${prazo} às 12h
📖 Enviar o vídeo ou os prints para o ADM Duda: +55 35 9868-4945

🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷🪷`,
    A2: `🐉✨🧙‍♀️ ⋆｡˚✦ ─ ⭒ ─ ✦˚｡⋆ 🏰✨🧚‍♀️

⤷✨🧚‍♀️  CHUVA DE ESTRELAS ˎˊ˗

📖Nome da Obra: ${dados.obra}
👤 Autor: ${dados.autor}
🧙‍♀️ User: ${dados.user}
🔗 Link: ${dados.link}
📜 Número de Capítulos: ${dados.numeroCapitulos}

👁️  PRAZO: Sábado - Dia ${prazo} às 12h
📖 Enviar o vídeo ou os prints para o ADM Duda: +55 35 9868-4945

🐉✨🧙‍♀️ ⋆｡˚✦ ─ ⭒ ─ ✦˚｡⋆ 🏰✨🧚‍♀️`,
    A1: `🏮🔥 Cʜᴀᴍᴀ ᴇᴛᴇʀɴᴀ 🅐 ❶ 🐦‍🔥🍁
     ✨ CHUVA DE ESTRELAS✨

🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶

🔥 Nome da Obra: ${dados.obra}
🐦‍🔥 Autor(a): ${dados.autor}
🍁 User: ${dados.user}
🔗 Link: ${dados.link}
🏮 Número de Capítulos: ${dados.numeroCapitulos}

🍂 PRAZO: Sábado - Dia ${prazo} às 12h
♦️ Enviar o vídeo ou os prints para a ADM Duda: +55 35 9868-4945

🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶🔶`,
    A6: `𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐

🔥CHUVA DE ESTRELAS🔥

𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐

🩸 Nome da Obra: ${dados.obra}
⛓️ Autora: ${dados.autor}
🕯️ User: ${dados.user}
🔗 Link ${dados.link}
♦️ Número de Capítulos: ${dados.numeroCapitulos}

👁️  PRAZO: Sábado - Dia ${prazo} às 12h
📖 Enviar o vídeo ou os prints para a ADM Duda: +55 35 9868-4945

𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐𖤐`,
    A7: `🗺️✦━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✦🗺️
          🌙 CHUVA DE ESTRELAS ✨
             A-7 MARGENS DE MUNDOS
🗺️✦━━━━━━━━━━━━━━━━━━━━━━━━━━━━━✦🗺️

📖 Nome da Obra: ${dados.obra}
✒️ Autora: ${dados.autor}
🌿 User: ${dados.user}
🔗 Link: ${dados.link}
🛣️  Número de Capítulos: ${dados.numeroCapitulos}

🧭  PRAZO: Sábado - Dia ${prazo} às 12h
🌍  Enviar o vídeo ou os prints para a ADM Duda: +55 35 9868-4945

━━━━━━━━━━━ ✦ ━━━━━━━━━━━

🌌 Que os mundos sejam abertos, que as leituras atravessem fronteiras,
e que cada obra encontre seu caminho nas 𝐌𝐚𝐫𝐠𝐞𝐧𝐬 𝐝𝐞 𝐌𝐮𝐧𝐝𝐨𝐬.`,
    A17: `🌙✦ ⋆｡˚ ☾ ˚｡⋆ ✦🌙
𝐀-𝟏𝟕 • 𝐋𝐔𝐀𝐑 𝐃𝐄 𝐏𝐑𝐀𝐓𝐀
━━━━━━━ ☽✧☾ ━━━━━━━
🌠 𝐂𝐇𝐔𝐕𝐀 𝐃𝐄 𝐄𝐒𝐓𝐑𝐄𝐋𝐀𝐒
━━━━━━━ ☽✧☾ ━━━━━━━

📖 𝐎𝐛𝐫𝐚: ${dados.obra}
✦ 𝐀𝐮𝐭𝐨𝐫(𝐚): ${dados.autor}
✧ 𝐔𝐬𝐞𝐫: ${dados.user}
🔗 𝐋𝐢𝐧𝐤: ${dados.link}
💫 𝐍𝐮́𝐦𝐞𝐫𝐨 𝐝𝐞 𝐂𝐚𝐩𝐢́𝐭𝐮𝐥𝐨𝐬: ${dados.numeroCapitulos}

━━━━━━━ ☽✧☾ ━━━━━━━

⏳ 𝐏𝐑𝐀𝐙𝐎: Sábado - Dia ${prazo} às 12h

📲 Enviar o vídeo ou os prints para a ADM Duda: +55 35 9868-4945

━━━━━━━ ☽✧☾ ━━━━━━━

🤍 𝐐𝐮𝐞 𝐜𝐚𝐝𝐚 𝐯𝐨𝐭𝐨 𝐬𝐞𝐣𝐚 𝐮𝐦𝐚 𝐞𝐬𝐭𝐫𝐞𝐥𝐚, 𝐪𝐮𝐞 𝐜𝐚𝐝𝐚 𝐡𝐢𝐬𝐭𝐨́𝐫𝐢𝐚 𝐠𝐚𝐧𝐡𝐞 𝐮𝐦 𝐧𝐨𝐯𝐨 𝐛𝐫𝐢𝐥𝐡𝐨 𝐞 𝐪𝐮𝐞, 𝐣𝐮𝐧𝐭𝐨𝐬, 𝐢𝐥𝐮𝐦𝐢𝐧𝐞𝐦𝐨𝐬 𝐨 𝐟𝐢𝐫𝐦𝐚𝐦𝐞𝐧𝐭𝐨 𝐝𝐨 𝐋𝐮𝐚𝐫 𝐝𝐞 𝐏𝐫𝐚𝐭𝐚.

━━━━━━━ ☽✧☾ ━━━━━━━
𝐀-𝟏𝟕 • 𝐋𝐔𝐀𝐑 𝐃𝐄 𝐏𝐑𝐀𝐓𝐀
🌙✦ ⋆｡˚ ☾ ˚｡⋆ ✦🌙`
  };

  return modelos[subId] ?? `✨ Chuva de Estrelas • ${subId}\n\nObra: ${dados.obra}\nAutor(a): ${dados.autor}\nUser: ${dados.user}\nLink: ${dados.link}\nNúmero de capítulos: ${dados.numeroCapitulos}\n\nPRAZO: Sábado - Dia ${prazo} às 12h\nEnviar o vídeo ou os prints para a ADM Duda: +55 35 9868-4945`;
}

function garantirSubSuportado(state) {
  const subId = String(state.subId || "").toUpperCase();

  if (!subId) {
    throw new Error("Preparação semanal indisponível para este sub.");
  }

  return subId;
}

function camposComuns() {
  return `
    <div class="grid-2">
      ${campoTexto("nomeObra", "Nome da Obra")}
      ${campoTexto("autor", "Autor")}
      ${campoTexto("user", "User")}
      ${campoTexto("link", "Link", "url", 'placeholder="https://www.wattpad.com/story/..."')}
    </div>
  `;
}

export async function renderPrepararLeituraLunarPage(context) {
  const { state, setSubtitle } = context;
  const subId = garantirSubSuportado(state);
  const buscarPreparacao = context.buscarPreparacaoAtividade || buscarPreparacaoAtividade;
  const salvarPreparacao = context.salvarPreparacaoAtividade || salvarPreparacaoAtividade;
  const dadosSalvos = await buscarPreparacao(subId, "leituraLunar");
  if (!podeEditarPreparacao(subId)) setSubtitle("Exportar Leitura Lunar");

  setSubtitle("Prepare e exporte a Leitura Lunar no padrão do sub.");

  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="card">
      <div class="card-header">
        <div>
          <h3>🌙 Preparar Leitura Lunar</h3>
          <p>Preencha os dados para gerar o texto no padrão de ${escapeHTML(subId)}.</p>
        </div>
      </div>

      <form class="grid" id="prepararLeituraLunarForm">
        ${camposComuns()}

        <div class="grid-2">
          <div class="form-row">
            <label for="prologoMaisDeMil">Prólogo tem mais de 1k de palavras?</label>
            <select id="prologoMaisDeMil" name="prologoMaisDeMil" required>
              <option value="nao">Não</option>
              <option value="sim">Sim</option>
            </select>
          </div>

          <div class="form-row">
            <label for="temCapitulosLongos">Algum capítulo tem mais de 4,1k de palavras?</label>
            <select id="temCapitulosLongos" name="temCapitulosLongos" required>
              <option value="nao">Não</option>
              <option value="sim">Sim</option>
            </select>
          </div>

          <div class="form-row">
            <label for="temCapitulosCurtos">Algum capítulo tem menos de 500 palavras?</label>
            <select id="temCapitulosCurtos" name="temCapitulosCurtos" required>
              <option value="nao">Não</option>
              <option value="sim">Sim</option>
            </select>
          </div>
        </div>

        <div class="form-row" id="capitulosLongosRow" hidden>
          <label for="capitulosLongos">Quais capítulos?</label>
          <input id="capitulosLongos" name="capitulosLongos" type="text" placeholder="Ex.: 1, 4, 7" />
        </div>

        <div class="form-row" id="capitulosCurtosRow" hidden>
          <label for="capitulosCurtos">Quais capítulos têm menos de 500 palavras?</label>
          <input id="capitulosCurtos" name="capitulosCurtos" type="text" placeholder="Ex.: 2, 5, 8" />
        </div>

        <div class="form-actions">
          <button class="btn secondary" type="button" id="salvarLeituraLunarButton">Salvar</button>
          <button class="btn" type="submit">Exportar</button>
        </div>
      </form>
    </section>
  `;

  const form = document.getElementById("prepararLeituraLunarForm");
  const selectCapitulos = document.getElementById("temCapitulosLongos");
  const capitulosRow = document.getElementById("capitulosLongosRow");
  const capitulosInput = document.getElementById("capitulosLongos");
  const selectCapitulosCurtos = document.getElementById("temCapitulosCurtos");
  const capitulosCurtosRow = document.getElementById("capitulosCurtosRow");
  const capitulosCurtosInput = document.getElementById("capitulosCurtos");

  preencherDadosComuns(form, dadosSalvos);
  form.elements.prologoMaisDeMil.value = dadosSalvos?.prologoMaisDeMil || "nao";
  form.elements.temCapitulosLongos.value = dadosSalvos?.temCapitulosLongos === true || dadosSalvos?.temCapitulosLongos === "sim" ? "sim" : "nao";
  capitulosInput.value = dadosSalvos?.capitulosLongos || "";
  form.elements.temCapitulosCurtos.value = dadosSalvos?.temCapitulosCurtos === true || dadosSalvos?.temCapitulosCurtos === "sim" ? "sim" : "nao";
  capitulosCurtosInput.value = dadosSalvos?.capitulosCurtos || "";

  function atualizarCampoCapitulos() {
    const mostrar = selectCapitulos.value === "sim";
    capitulosRow.hidden = !mostrar;
    capitulosRow.style.display = mostrar ? "grid" : "none";
    capitulosInput.required = mostrar;

    if (!mostrar) capitulosInput.value = "";
  }

  selectCapitulos.addEventListener("change", atualizarCampoCapitulos);
  atualizarCampoCapitulos();

  function atualizarCampoCapitulosCurtos() {
    const mostrar = selectCapitulosCurtos.value === "sim";
    capitulosCurtosRow.hidden = !mostrar;
    capitulosCurtosRow.style.display = mostrar ? "grid" : "none";
    capitulosCurtosInput.required = mostrar;

    if (!mostrar) capitulosCurtosInput.value = "";
  }

  selectCapitulosCurtos.addEventListener("change", atualizarCampoCapitulosCurtos);
  atualizarCampoCapitulosCurtos();
  if (!podeEditarPreparacao(subId)) configurarSomenteLeitura(form, dadosSalvos);

  function coletarLeituraLunar() {
    const comuns = obterDadosComuns(form);
    const dados = new FormData(form);

    return {
      ...comuns,
      prologoMaisDeMil: String(dados.get("prologoMaisDeMil") || "nao"),
      temCapitulosLongos: String(dados.get("temCapitulosLongos") || "nao") === "sim",
      capitulosLongos: String(dados.get("capitulosLongos") || "").trim(),
      temCapitulosCurtos: String(dados.get("temCapitulosCurtos") || "nao") === "sim",
      capitulosCurtos: String(dados.get("capitulosCurtos") || "").trim()
    };
  }

  document.getElementById("salvarLeituraLunarButton")?.addEventListener("click", async () => {
    if (!form.reportValidity()) return;

    try {
      await salvarPreparacao(subId, "leituraLunar", coletarLeituraLunar());
      mostrarToast("Leitura Lunar salva.");
    } catch (error) {
      console.error(error);
      mostrarToast("Não foi possível salvar a Leitura Lunar.");
    }
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const texto = gerarLeituraLunar(subId, podeEditarPreparacao(subId) ? coletarLeituraLunar() : dadosSalvos);

    abrirExportacao("Leitura Lunar", texto);
  });
}

export async function renderPrepararChuvaEstrelasPage(context) {
  const { state, setSubtitle } = context;
  const subId = garantirSubSuportado(state);
  const buscarPreparacao = context.buscarPreparacaoAtividade || buscarPreparacaoAtividade;
  const salvarPreparacao = context.salvarPreparacaoAtividade || salvarPreparacaoAtividade;
  const dadosSalvos = await buscarPreparacao(subId, "chuvaEstrelas");
  if (!podeEditarPreparacao(subId)) setSubtitle("Exportar Chuva de Estrelas");

  setSubtitle("Prepare e exporte a Chuva de Estrelas no padrão do sub.");

  const view = document.getElementById("view");
  view.innerHTML = `
    <section class="card">
      <div class="card-header">
        <div>
          <h3>✨ Preparar Chuva de Estrelas</h3>
          <p>Preencha os dados para gerar o texto no padrão de ${escapeHTML(subId)}.</p>
        </div>
      </div>

      <form class="grid" id="prepararChuvaEstrelasForm">
        ${camposComuns()}

        <div class="grid-2">
          ${campoTexto("numeroCapitulos", "Número de Capítulos", "number", 'min="1" step="1"')}
          ${campoTexto("prazo", "Prazo de Entrega", "date")}
        </div>

        <div class="form-actions">
          <button class="btn secondary" type="button" id="salvarChuvaEstrelasButton">Salvar</button>
          <button class="btn" type="submit">Exportar</button>
        </div>
      </form>
    </section>
  `;

  const form = document.getElementById("prepararChuvaEstrelasForm");
  preencherDadosComuns(form, dadosSalvos);
  form.elements.numeroCapitulos.value = dadosSalvos?.numeroCapitulos || "";
  form.elements.prazo.value = dadosSalvos?.prazo || "";
  if (!podeEditarPreparacao(subId)) configurarSomenteLeitura(form, dadosSalvos);

  function coletarChuvaEstrelas() {
    const comuns = obterDadosComuns(form);
    const dados = new FormData(form);

    return {
      ...comuns,
      numeroCapitulos: String(dados.get("numeroCapitulos") || "").trim(),
      prazo: String(dados.get("prazo") || "")
    };
  }

  document.getElementById("salvarChuvaEstrelasButton")?.addEventListener("click", async () => {
    if (!form.reportValidity()) return;

    try {
      await salvarPreparacao(subId, "chuvaEstrelas", coletarChuvaEstrelas());
      mostrarToast("Chuva de Estrelas salva.");
    } catch (error) {
      console.error(error);
      mostrarToast("Não foi possível salvar a Chuva de Estrelas.");
    }
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const texto = gerarChuvaEstrelas(subId, podeEditarPreparacao(subId) ? coletarChuvaEstrelas() : dadosSalvos);

    abrirExportacao("Chuva de Estrelas", texto);
  });
}
