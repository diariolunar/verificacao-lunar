import { DIAS_SEMANA, SEM_OBRA_ID } from "./config.js";

import {
  listarMembros,
  listarObras,
  buscarGrade,
  salvarGrade
} from "./data.js";

import { gerarGradeExportada } from "./exportar-grade.js";

import {
  abrirModal,
  copiarTexto,
  escapeHTML,
  mostrarToast
} from "./utils.js";

function membroAtivo(membro) {
  return membro?.ativo !== false;
}

let fecharPickerAoClicarFora;

export async function renderGradePage(context) {
  const { state, setSubtitle, refresh } = context;

  setSubtitle("Montagem e exportação da grade semanal.");

  const view = document.getElementById("view");

  const [membros, obras, grade] = await Promise.all([
    listarMembros(state.subId),
    listarObras(state.subId),
    buscarGrade(state.subId)
  ]);
  const membrosAtivos = membros.filter(membroAtivo);
  const idsMembrosAtivos = new Set(membrosAtivos.map(membro => membro.id));
  const obrasDisponiveis = obras.filter(obra => idsMembrosAtivos.has(obra.membroId) && !obra.oculto);

  if (!membrosAtivos.length || !obrasDisponiveis.length) {
    view.innerHTML = `
      <section class="card">
        <div class="card-header">
          <div>
            <h3>📅 Grade Semanal</h3>
            <p>Antes de montar a grade, cadastre membros e obras.</p>
          </div>
        </div>

        <div class="empty-state">
          ${!membrosAtivos.length ? "Cadastre ou reative pelo menos um membro." : "Cadastre pelo menos uma obra de membro ativo."}
        </div>
      </section>
    `;

    return;
  }

  const obrasPorDia = Number(state.subConfig?.obrasPorDia || 2);

  const opcoesObras = obrasDisponiveis.map(obra => `
    <option value="${obra.id}">${escapeHTML(obra.titulo)}</option>
  `).join("");

  const diasHTML = DIAS_SEMANA.map(dia => {
    const dadosDia = grade[dia] || {};

    return `
      <article class="grade-day">
        <h4>${dia}</h4>

        <div class="grade-columns ${obrasPorDia === 1 ? "grid-1" : ""}">
          <div class="grade-slot">
            <h5>Obra 01</h5>

            <label for="${dia}_obra1">Selecione a obra</label>
            <select id="${dia}_obra1">
              <option value="">Selecione</option>
              <option value="${SEM_OBRA_ID}">⏳ Sem Obra</option>
              ${opcoesObras}
            </select>
          </div>

          ${obrasPorDia === 2 ? `
            <div class="grade-slot">
              <h5>Obra 02</h5>

              <label for="${dia}_obra2">Selecione a obra</label>
              <select id="${dia}_obra2">
                <option value="">Selecione</option>
                <option value="${SEM_OBRA_ID}">⏳ Sem Obra</option>
                ${opcoesObras}
              </select>
            </div>
          ` : ""}
        </div>
      </article>
    `;
  }).join("");

  view.innerHTML = `
    <section class="card">
      <div class="card-header">
        <div>
          <h3>📅 Grade Semanal</h3>
          <p>Escolha as obras de segunda a sexta. As observações são puxadas automaticamente do cadastro da obra.</p>
        </div>
      </div>

      <div class="grid">
        ${diasHTML}
      </div>

      <div class="card" style="box-shadow:none; margin-top:18px;">
        <div class="card-header">
          <div>
            <h3>📤 Exportar grade</h3>
            <p>Você pode exportar a semana completa ou apenas um dia.</p>
          </div>
        </div>

        <div class="export-panel">
          <div class="form-row">
            <label for="diaExportar">Dia para exportar</label>
            <select id="diaExportar">
              ${DIAS_SEMANA.map(dia => `<option value="${dia}">${dia}</option>`).join("")}
            </select>
          </div>

          <button class="btn secondary" id="exportarDiaButton">Exportar dia</button>
          <button class="btn" id="exportarSemanaButton">Exportar semana</button>
        </div>
      </div>

      <div class="form-actions">
        <button class="btn" id="salvarGradeButton">Salvar Grade</button>
      </div>
    </section>
  `;

  DIAS_SEMANA.forEach(dia => {
    document.getElementById(`${dia}_obra1`).value = grade[dia]?.obra1 || "";

    if (obrasPorDia === 2) {
      document.getElementById(`${dia}_obra2`).value = grade[dia]?.obra2 || "";
    }
  });
  configurarSeletoresDeObra(view);

  document.getElementById("salvarGradeButton").addEventListener("click", async () => {
    try {
      await salvarGradeDaTela(state.subId, obrasPorDia);
      mostrarToast("Grade salva.");
      await refresh();
    } catch (error) {
      console.error(error);
      mostrarToast("Erro ao salvar grade. Veja o console.");
    }
  });

  document.getElementById("exportarDiaButton").addEventListener("click", async () => {
    try {
      const gradeAtual = await salvarGradeDaTela(state.subId, obrasPorDia);
      const dia = document.getElementById("diaExportar").value;

      const texto = await gerarGradeExportada({
        sub: state.subConfig,
        tipo: "dia",
        dia,
        grade: gradeAtual,
        obras: obrasDisponiveis,
        membros: membrosAtivos
      });

      abrirExportacao(`Grade de ${dia}`, texto);
    } catch (error) {
      console.error(error);
      mostrarToast("Erro ao exportar grade do dia. Veja o console.");
    }
  });

  document.getElementById("exportarSemanaButton").addEventListener("click", async () => {
    try {
      const gradeAtual = await salvarGradeDaTela(state.subId, obrasPorDia);

      const texto = await gerarGradeExportada({
        sub: state.subConfig,
        tipo: "semana",
        dia: null,
        grade: gradeAtual,
        obras: obrasDisponiveis,
        membros: membrosAtivos
      });

      abrirExportacao("Grade da semana", texto);
    } catch (error) {
      console.error(error);
      mostrarToast("Erro ao exportar grade da semana. Veja o console.");
    }
  });
}

function configurarSeletoresDeObra(view) {
  const selects = [...view.querySelectorAll(".grade-slot select")];
  const estado = new Map();

  function atualizar() {
    const usados = new Set(selects.map(select => select.value).filter(value => value && value !== SEM_OBRA_ID));
    for (const select of selects) {
      const { rotulo, lista } = estado.get(select);
      rotulo.textContent = select.selectedOptions[0]?.textContent.trim() || "Selecione";
      for (const botao of lista.querySelectorAll("[data-obra-option]")) {
        const jaAdicionada = usados.has(botao.dataset.obraOption);
        botao.classList.toggle("ja-adicionada", jaAdicionada);
        botao.setAttribute("aria-selected", String(select.value === botao.dataset.obraOption));
        botao.querySelector("small").textContent = jaAdicionada ? "Já adicionada" : "";
      }
    }
  }

  function fecharListas() {
    for (const { lista, rotulo } of estado.values()) {
      lista.hidden = true;
      rotulo.setAttribute("aria-expanded", "false");
    }
  }

  for (const select of selects) {
    const picker = document.createElement("div");
    picker.className = "grade-picker";
    const rotulo = document.createElement("button");
    rotulo.type = "button";
    rotulo.className = "grade-picker-trigger";
    rotulo.setAttribute("aria-haspopup", "listbox");
    rotulo.setAttribute("aria-expanded", "false");
    const lista = document.createElement("div");
    lista.className = "grade-picker-list";
    lista.setAttribute("role", "listbox");
    lista.hidden = true;
    for (const option of select.options) {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "grade-picker-option";
      botao.dataset.obraOption = option.value;
      botao.setAttribute("role", "option");
      const nome = document.createElement("span");
      nome.textContent = option.textContent.trim();
      const indicacao = document.createElement("small");
      botao.append(nome, indicacao);
      botao.addEventListener("click", () => {
        select.value = option.value;
        fecharListas();
        atualizar();
        rotulo.focus();
      });
      lista.append(botao);
    }
    rotulo.addEventListener("click", () => {
      const abrir = lista.hidden;
      fecharListas();
      lista.hidden = !abrir;
      rotulo.setAttribute("aria-expanded", String(abrir));
      if (abrir) {
        const espacoAbaixo = window.innerHeight - rotulo.getBoundingClientRect().bottom;
        const espacoAcima = rotulo.getBoundingClientRect().top;
        lista.classList.toggle("open-up", espacoAbaixo < 280 && espacoAcima > espacoAbaixo);
        lista.querySelector("button")?.focus();
      }
    });
    picker.append(rotulo, lista);
    select.after(picker);
    select.classList.add("grade-native-select");
    estado.set(select, { rotulo, lista });
  }
  view.addEventListener("keydown", event => {
    if (event.key === "Escape") fecharListas();
  });
  if (fecharPickerAoClicarFora) document.removeEventListener("click", fecharPickerAoClicarFora);
  fecharPickerAoClicarFora = event => {
    if (!event.target.closest(".grade-picker")) fecharListas();
  };
  document.addEventListener("click", fecharPickerAoClicarFora);
  atualizar();
}

async function salvarGradeDaTela(subId, obrasPorDia) {
  const novaGrade = {};

  DIAS_SEMANA.forEach(dia => {
    novaGrade[dia] = {
      obra1: document.getElementById(`${dia}_obra1`).value,
      obra2: obrasPorDia === 2
        ? document.getElementById(`${dia}_obra2`).value
        : SEM_OBRA_ID
    };
  });

  await salvarGrade(subId, novaGrade);

  return novaGrade;
}

function abrirExportacao(titulo, texto) {
  abrirModal(titulo, `
    <div class="grid">
      <textarea id="textoExportado" readonly>${escapeHTML(texto)}</textarea>

      <div class="form-actions">
        <button class="btn" id="copiarExportacaoButton">Copiar grade</button>
      </div>
    </div>
  `);

  document.getElementById("copiarExportacaoButton").addEventListener("click", async () => {
    try {
      const conteudo = document.getElementById("textoExportado").value;
      await copiarTexto(conteudo);
      mostrarToast("Grade copiada.");
    } catch (error) {
      console.error(error);
      mostrarToast("Não foi possível copiar a grade.");
    }
  });
}
