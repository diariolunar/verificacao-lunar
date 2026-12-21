import { db } from "./firebase.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-firestore.js";

import { COLLECTION_ROOT, CONFIG_ROOT, DEFAULT_SUBS, DEFAULT_MODELOS, SUBS_OFICIAIS } from "./config.js";
import { getTodayISO, ordenarPorCriacao } from "./utils.js";

const MIGRACAO_SUBS_OFICIAIS_ID = "recadastro_subs_oficiais_modelos_a10_a17_2026_07_31";
const MIGRACAO_A3_DUAS_OBRAS_ID = "ajuste_a3_duas_obras_2026_08_20";
const MIGRACAO_GRADE_PADRAO_A2_A3_ID = "grade_padrao_a2_a3_2026_08_20";
const MIGRACAO_A17_LUAR_DE_PRATA_ID = "a17_luar_de_prata_modelos_2026_08_24";
const SUBS_EXCLUIDOS_ID = "subs_excluidos_intencionalmente";

function subDoc(subId) {
  return doc(db, COLLECTION_ROOT, subId);
}

function membrosCollection(subId) {
  return collection(db, COLLECTION_ROOT, subId, "membros");
}

function obrasCollection(subId) {
  return collection(db, COLLECTION_ROOT, subId, "obras");
}

function verificacoesCollection(subId) {
  return collection(db, COLLECTION_ROOT, subId, "verificacoes");
}

function gradeDoc(subId) {
  return doc(db, COLLECTION_ROOT, subId, "config", "gradeSemanal");
}

function verificacaoSemanalDoc(subId) {
  return doc(db, COLLECTION_ROOT, subId, "config", "verificacaoSemanal");
}

export const podeEditarPreparacao = subId => subId === "A6" || subId === "A7";

function preparacaoAtividadeLegadaDoc(subId, atividade) {
  return doc(db, COLLECTION_ROOT, subId, "config", `preparacao_${atividade}`);
}

function preparacaoAtividadeCompartilhadaDoc(atividade) {
  return configDoc(`preparacao_compartilhada_${atividade}`);
}

function verificacaoDoc(subId, dia) {
  return doc(db, COLLECTION_ROOT, subId, "verificacoes", dia);
}

function subConfigCollection(subId) {
  return collection(db, COLLECTION_ROOT, subId, "config");
}

function configDoc(id) {
  return doc(db, CONFIG_ROOT, id);
}

function modelosPadrao(modelo) {
  return DEFAULT_MODELOS[modelo] || DEFAULT_MODELOS.trono;
}

function normalizarSubId(subId) {
  return String(subId || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/^([A-Z]+)-(\d+)$/, "$1$2");
}

function separarCodigoSub(subId) {
  const texto = normalizarSubId(subId);
  const match = texto.match(/^([A-Z]+)(\d+)$/);

  if (!match) {
    return {
      prefixo: texto,
      numero: Number.MAX_SAFE_INTEGER
    };
  }

  return {
    prefixo: match[1],
    numero: Number(match[2])
  };
}

function compararCodigoSub(a, b) {
  const codigoA = separarCodigoSub(a?.id || a);
  const codigoB = separarCodigoSub(b?.id || b);
  const prefixo = codigoA.prefixo.localeCompare(codigoB.prefixo);

  if (prefixo !== 0) return prefixo;
  if (codigoA.numero !== codigoB.numero) return codigoA.numero - codigoB.numero;

  return String(a?.id || a || "").localeCompare(String(b?.id || b || ""));
}

async function excluirDocumentosDaColecao(collectionRef) {
  const snap = await getDocs(collectionRef);

  for (const docSnap of snap.docs) {
    await deleteDoc(docSnap.ref);
  }
}

async function excluirDadosDoSub(subId) {
  await excluirDocumentosDaColecao(membrosCollection(subId));
  await excluirDocumentosDaColecao(obrasCollection(subId));
  await excluirDocumentosDaColecao(verificacoesCollection(subId));
  await excluirDocumentosDaColecao(subConfigCollection(subId));
}

function normalizarObra(dados) {
  return {
    oculto: Boolean(dados.oculto),
    titulo: dados.titulo || "",
    link: dados.link || "",
    membroId: dados.membroId || "",

    isPoesia: Boolean(dados.isPoesia),

    capitulosMais4100: dados.capitulosMais4100 || "",
    capitulosMenos500: dados.capitulosMenos500 || "",
    prologoMais1000: Boolean(dados.prologoMais1000),

    observacoes: dados.observacoes || "",

    alternativaTitulo: dados.alternativaTitulo || "",
    alternativaLink: dados.alternativaLink || "",

    alternativaIsPoesia: Boolean(dados.alternativaIsPoesia),
    alternativaCapitulosMais4100: dados.alternativaCapitulosMais4100 || "",
    alternativaCapitulosMenos500: dados.alternativaCapitulosMenos500 || "",
    alternativaPrologoMais1000: Boolean(dados.alternativaPrologoMais1000),

    alternativaObservacoes: dados.alternativaObservacoes || ""
  };
}

/* CONFIG GERAL */

export async function buscarConfigGeral(id) {
  const snap = await getDoc(configDoc(id));

  if (!snap.exists()) return null;

  return {
    id: snap.id,
    ...snap.data()
  };
}

export async function salvarConfigGeral(id, dados) {
  await setDoc(configDoc(id), {
    ...dados,
    atualizadoEm: getTodayISO()
  }, { merge: true });
}

/* SUBS */

export async function criarSubsPadraoSeNecessario() {
  await migrarA19ParaA18();
  const snap = await getDocs(collection(db, COLLECTION_ROOT));
  const subsExistentes = new Map(snap.docs.map(docSnap => [docSnap.id, docSnap.data()]));
  const migracaoSnap = await getDoc(configDoc(MIGRACAO_SUBS_OFICIAIS_ID));
  const migracaoA3Snap = await getDoc(configDoc(MIGRACAO_A3_DUAS_OBRAS_ID));
  const migracaoGradePadraoA2A3Snap = await getDoc(configDoc(MIGRACAO_GRADE_PADRAO_A2_A3_ID));
  const subsExcluidosSnap = await getDoc(configDoc(SUBS_EXCLUIDOS_ID));
  const subsExcluidos = new Set(
    Object.entries(subsExcluidosSnap.data() || {})
      .filter(([id, excluido]) => id !== "atualizadoEm" && excluido === true)
      .map(([id]) => id)
  );
  const migracaoA17Snap = await getDoc(configDoc(MIGRACAO_A17_LUAR_DE_PRATA_ID));
  if (!migracaoA17Snap.exists() && subsExistentes.has("A17") && !subsExcluidos.has("A17")) {
    const padraoA17 = DEFAULT_SUBS.A17;
    await updateDoc(subDoc("A17"), {
      nome: padraoA17.nome,
      botao: padraoA17.botao,
      cor: padraoA17.cor,
      modelo: padraoA17.modelo,
      modelos: DEFAULT_MODELOS.lamina,
      atualizadoEm: getTodayISO()
    });
    await setDoc(configDoc(MIGRACAO_A17_LUAR_DE_PRATA_ID), { aplicadoEm: getTodayISO() });
  }
  const deveRecadastrarSubsOficiais = !migracaoSnap.exists();
  const idsOficiais = new Set(SUBS_OFICIAIS);

  for (const subId of SUBS_OFICIAIS) {
    const sub = DEFAULT_SUBS[subId];

    if (!sub || subsExcluidos.has(sub.id)) continue;

    const existente = subsExistentes.get(sub.id);

    if (!deveRecadastrarSubsOficiais && existente) {
      continue;
    }

    await setDoc(subDoc(sub.id), {
      ...sub,
      criadoEm: existente?.criadoEm || getTodayISO(),
      atualizadoEm: getTodayISO()
    });
  }

  if (!migracaoA3Snap.exists()) {
    const subA3 = DEFAULT_SUBS.A3;
    const existenteA3 = subsExistentes.get(subA3.id);

    if (!subsExcluidos.has(subA3.id)) {
      await setDoc(subDoc(subA3.id), {
        ...subA3,
        criadoEm: existenteA3?.criadoEm || getTodayISO(),
        atualizadoEm: getTodayISO()
      }, { merge: true });
    }

    await setDoc(configDoc(MIGRACAO_A3_DUAS_OBRAS_ID), {
      aplicadoEm: getTodayISO(),
      sub: subA3.id,
      obrasPorDia: subA3.obrasPorDia
    });
  }

  if (!migracaoGradePadraoA2A3Snap.exists()) {
    const subsAtualizados = ["A2", "A3"];

    for (const subId of subsAtualizados) {
      const sub = DEFAULT_SUBS[subId];
      const existente = subsExistentes.get(sub.id);

      if (subsExcluidos.has(sub.id)) continue;

      await setDoc(subDoc(sub.id), {
        ...sub,
        criadoEm: existente?.criadoEm || getTodayISO(),
        atualizadoEm: getTodayISO()
      }, { merge: true });
    }

    await setDoc(configDoc(MIGRACAO_GRADE_PADRAO_A2_A3_ID), {
      aplicadoEm: getTodayISO(),
      subs: subsAtualizados
    });
  }

  if (!deveRecadastrarSubsOficiais) {
    return;
  }

  const falhasExclusao = [];

  for (const docSnap of snap.docs) {
    const subId = docSnap.id;

    if (!idsOficiais.has(subId)) {
      try {
        await excluirSub(subId, { registrarExclusao: false });
      } catch (error) {
        console.error(`Erro ao excluir o sub antigo ${subId}:`, error);
        falhasExclusao.push(subId);
      }
    }
  }

  if (falhasExclusao.length) {
    return;
  }

  await setDoc(configDoc(MIGRACAO_SUBS_OFICIAIS_ID), {
    aplicadoEm: getTodayISO(),
    subs: SUBS_OFICIAIS
  });
}

async function migrarA19ParaA18() {
  const origem = await getDoc(subDoc("A19"));
  if (!origem.exists() || origem.data().migradoPara === "A18") return;

  const destino = await getDoc(subDoc("A18"));
  if (destino.exists()) throw new Error("Migração A19: já existe um sub A18; nenhum dado foi alterado.");

  const colecoes = ["membros", "obras", "verificacoes", "config"];
  const snapshots = await Promise.all(colecoes.map(nome => getDocs(collection(db, COLLECTION_ROOT, "A19", nome))));
  const quantidade = snapshots.reduce((total, snap) => total + snap.size, 0);
  if (quantidade > 498) throw new Error("Migração A19: quantidade de registros excede o limite de uma operação segura.");

  const batch = writeBatch(db);
  snapshots.forEach((snap, indice) => snap.docs.forEach(registro => {
    batch.set(doc(db, COLLECTION_ROOT, "A18", colecoes[indice], registro.id), registro.data());
  }));
  const dados = origem.data();
  const renomear = valor => typeof valor === "string" ? valor.replace(/A\s*-?\s*19\b/gi, "A-18") : valor;
  const modelos = Object.fromEntries(Object.entries(dados.modelos || {}).map(([chave, valor]) => [chave, renomear(valor)]));
  batch.set(subDoc("A18"), { ...dados, id: "A18", nome: renomear(dados.nome), botao: renomear(dados.botao), subtitulo: renomear(dados.subtitulo), modelos });
  batch.update(subDoc("A19"), { ativo: false, migradoPara: "A18" });
  await batch.commit();
}

export async function listarSubs() {
  const snap = await getDocs(collection(db, COLLECTION_ROOT));

  const subs = snap.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  }));

  return subs.sort(compararCodigoSub);
}

export async function buscarSub(subId) {
  const snap = await getDoc(subDoc(normalizarSubId(subId)));

  if (!snap.exists()) return null;

  return {
    id: snap.id,
    ...snap.data()
  };
}

export async function atualizarPausaSub(subId, pausado) {
  await updateDoc(subDoc(normalizarSubId(subId)), {
    pausado: Boolean(pausado),
    atualizadoEm: getTodayISO()
  });
}

export async function salvarSub(sub) {
  const id = normalizarSubId(sub.id);
  const modelo = sub.modelo || "chama";

  if (!id) {
    throw new Error("Código do sub obrigatório.");
  }

  const batch = writeBatch(db);

  batch.set(subDoc(id), {
    id,
    nome: sub.nome || id,
    botao: sub.botao || sub.nome || id,
    subtitulo: sub.subtitulo || `Sub Lunar ${id}`,
    cor: sub.cor || "#10b981",
    modelo,
    obrasPorDia: Number(sub.obrasPorDia || 2),
    ativo: Boolean(sub.ativo),
    icone: sub.icone || "",
    iconeImagem: sub.iconeImagem || "",
    imagemCard: sub.imagemCard || "",
    modelos: {
      ...modelosPadrao(modelo),
      ...(sub.modelos || {})
    },
    atualizadoEm: getTodayISO(),
    criadoEm: sub.criadoEm || getTodayISO()
  }, { merge: true });

  batch.set(configDoc(SUBS_EXCLUIDOS_ID), {
    [id]: false,
    atualizadoEm: getTodayISO()
  }, { merge: true });

  await batch.commit();
}

export async function atualizarSub(subId, dados) {
  const id = normalizarSubId(subId);
  const modelo = dados.modelo || "chama";

  await updateDoc(subDoc(id), {
    nome: dados.nome,
    botao: dados.botao,
    subtitulo: dados.subtitulo,
    cor: dados.cor,
    modelo,
    obrasPorDia: Number(dados.obrasPorDia || 2),
    ativo: Boolean(dados.ativo),
    icone: dados.icone || "",
    iconeImagem: dados.iconeImagem || "",
    imagemCard: dados.imagemCard || "",
    modelos: {
      ...modelosPadrao(modelo),
      ...(dados.modelos || {})
    },
    atualizadoEm: getTodayISO()
  });
}

export async function excluirSub(subId, { registrarExclusao = true } = {}) {
  const id = normalizarSubId(subId);

  if (!id) {
    throw new Error("Código do sub obrigatório.");
  }

  try {
    await excluirDadosDoSub(id);
  } catch (error) {
    console.error(`Erro ao limpar dados internos do sub ${id}:`, error);
  }

  if (!registrarExclusao) {
    await deleteDoc(subDoc(id));
    return;
  }

  const batch = writeBatch(db);

  batch.delete(subDoc(id));
  batch.set(configDoc(SUBS_EXCLUIDOS_ID), {
    [id]: true,
    atualizadoEm: getTodayISO()
  }, { merge: true });

  await batch.commit();
}

export async function garantirSub(sub) {
  const id = normalizarSubId(sub?.id);
  const modelo = sub?.modelo || "chama";

  if (!id) return;

  await setDoc(subDoc(id), {
    ...sub,
    id,
    modelos: {
      ...modelosPadrao(modelo),
      ...(sub?.modelos || {})
    },
    atualizadoEm: getTodayISO()
  }, { merge: true });
}

/* MEMBROS */

export async function listarMembros(subId) {
  const snap = await getDocs(membrosCollection(subId));

  const membros = snap.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  }));

  return ordenarPorCriacao(membros);
}

export async function buscarMembro(subId, membroId) {
  const ref = doc(db, COLLECTION_ROOT, subId, "membros", membroId);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  return {
    id: snap.id,
    ...snap.data()
  };
}

export async function criarMembro(subId, dados) {
  const ref = await addDoc(membrosCollection(subId), {
    nome: dados.nome || "",
    user: dados.user || "",
    perfilWattpad: dados.perfilWattpad || "",
    semana: Number(dados.semana || 0),
    gatilhos: dados.gatilhos || "",
    ativo: dados.ativo !== false,
    criadoEm: getTodayISO(),
    atualizadoEm: getTodayISO()
  });

  return ref.id;
}

export async function atualizarMembro(subId, membroId, dados) {
  const ref = doc(db, COLLECTION_ROOT, subId, "membros", membroId);

  await updateDoc(ref, {
    nome: dados.nome || "",
    user: dados.user || "",
    perfilWattpad: dados.perfilWattpad || "",
    semana: Number(dados.semana || 0),
    gatilhos: dados.gatilhos || "",
    ativo: dados.ativo !== false,
    atualizadoEm: getTodayISO()
  });
}

export async function atualizarStatusMembro(subId, membroId, ativo) {
  const ref = doc(db, COLLECTION_ROOT, subId, "membros", membroId);

  await updateDoc(ref, {
    ativo: Boolean(ativo),
    atualizadoEm: getTodayISO()
  });
}

export async function atualizarSemanaMembro(subId, membroId, novaSemana) {
  const ref = doc(db, COLLECTION_ROOT, subId, "membros", membroId);

  await updateDoc(ref, {
    semana: Number(novaSemana || 0),
    atualizadoEm: getTodayISO()
  });
}

export async function excluirMembro(subId, membroId) {
  const membroRef = doc(db, COLLECTION_ROOT, subId, "membros", membroId);
  await deleteDoc(membroRef);

  const obras = await listarObras(subId);

  for (const obra of obras) {
    if (obra.membroId === membroId) {
      await excluirObra(subId, obra.id);
    }
  }
}

/* OBRAS */

export async function listarObras(subId) {
  const snap = await getDocs(obrasCollection(subId));

  const obras = snap.docs.map(docSnap => ({
    id: docSnap.id,
    ...docSnap.data()
  }));

  return ordenarPorCriacao(obras);
}

export async function buscarObra(subId, obraId) {
  const ref = doc(db, COLLECTION_ROOT, subId, "obras", obraId);
  const snap = await getDoc(ref);

  if (!snap.exists()) return null;

  return {
    id: snap.id,
    ...snap.data()
  };
}

export async function criarObra(subId, dados) {
  const obra = normalizarObra(dados);

  const ref = await addDoc(obrasCollection(subId), {
    ...obra,
    criadoEm: getTodayISO(),
    atualizadoEm: getTodayISO()
  });

  return ref.id;
}

export async function atualizarObra(subId, obraId, dados) {
  const ref = doc(db, COLLECTION_ROOT, subId, "obras", obraId);
  const obra = normalizarObra(dados);

  await updateDoc(ref, {
    ...obra,
    atualizadoEm: getTodayISO()
  });
}

export async function atualizarOcultacaoObra(subId, obraId, oculto) {
  const ref = doc(db, COLLECTION_ROOT, subId, "obras", obraId);
  await updateDoc(ref, { oculto: Boolean(oculto), atualizadoEm: getTodayISO() });
}

export async function excluirObra(subId, obraId) {
  const ref = doc(db, COLLECTION_ROOT, subId, "obras", obraId);
  await deleteDoc(ref);

  const grade = await buscarGrade(subId);

  let alterou = false;

  Object.keys(grade).forEach(dia => {
    if (grade[dia]?.obra1 === obraId) {
      grade[dia].obra1 = "";
      alterou = true;
    }

    if (grade[dia]?.obra2 === obraId) {
      grade[dia].obra2 = "";
      alterou = true;
    }
  });

  if (alterou) {
    await salvarGrade(subId, grade);
  }
}

/* GRADE */

export async function buscarGrade(subId) {
  const snap = await getDoc(gradeDoc(subId));

  if (!snap.exists()) return {};

  return snap.data();
}

export async function salvarGrade(subId, grade) {
  await setDoc(gradeDoc(subId), {
    ...grade,
    atualizadoEm: getTodayISO()
  });
}

/* VERIFICAÇÕES */

export async function listarVerificacoes(subId) {
  const snap = await getDocs(verificacoesCollection(subId));

  const dados = {};

  snap.docs.forEach(docSnap => {
    dados[docSnap.id] = docSnap.data();
  });

  return dados;
}

export async function buscarVerificacaoDia(subId, dia) {
  const snap = await getDoc(verificacaoDoc(subId, dia));

  if (!snap.exists()) return null;

  return snap.data();
}

export async function salvarVerificacaoDia(subId, dia, dados) {
  await setDoc(verificacaoDoc(subId, dia), {
    ...dados,
    dia,
    atualizadoEm: getTodayISO()
  });
}

export async function buscarVerificacaoSemanal(subId) {
  const snap = await getDoc(verificacaoSemanalDoc(subId));

  if (!snap.exists()) return null;

  return snap.data();
}

export async function salvarVerificacaoSemanal(subId, dados) {
  await setDoc(verificacaoSemanalDoc(subId), {
    ...dados,
    atualizadoEm: getTodayISO()
  });
}

export async function buscarPreparacaoAtividade(subId, atividade) {
  const compartilhada = await getDoc(preparacaoAtividadeCompartilhadaDoc(atividade));

  if (compartilhada.exists()) return compartilhada.data();
  if (!podeEditarPreparacao(subId)) return null;

  // Preserva o que ja estava salvo no sub aberto e o torna a base compartilhada.
  const legada = await getDoc(preparacaoAtividadeLegadaDoc(subId, atividade));

  if (legada.exists()) {
    const dados = legada.data();

    await setDoc(preparacaoAtividadeCompartilhadaDoc(atividade), {
      ...dados,
      migradaDoSub: subId,
      atualizadoEm: dados.atualizadoEm || getTodayISO()
    });

    return dados;
  }

  return null;
}

export async function salvarPreparacaoAtividade(subId, atividade, dados) {
  if (!podeEditarPreparacao(subId)) throw new Error("Edição disponível apenas no A-6 e A-7.");
  await setDoc(preparacaoAtividadeCompartilhadaDoc(atividade), {
    ...dados,
    salvaNoSub: subId,
    atualizadoEm: getTodayISO()
  });
}

export async function salvarVerificacoesCompletas(subId, dia, dadosDia, dadosSemanais) {
  const batch = writeBatch(db);
  const atualizadoEm = getTodayISO();

  batch.set(verificacaoDoc(subId, dia), {
    ...dadosDia,
    dia,
    atualizadoEm
  });

  batch.set(verificacaoSemanalDoc(subId), {
    ...dadosSemanais,
    atualizadoEm
  });

  await batch.commit();
}

export async function limparVerificacoesDaSemana(subId, diasSemana) {
  for (const dia of diasSemana) {
    await deleteDoc(verificacaoDoc(subId, dia));
  }

  await deleteDoc(verificacaoSemanalDoc(subId));
}
