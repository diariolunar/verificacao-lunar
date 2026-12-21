const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const fold = s => String(s || '').normalize('NFKC').trim().toLowerCase();
const userKey = s => fold(s).replace(/^@\s*/, '');
function linkKey(s) {
  try {
    const u = new URL(s);
    const id = /^(?:www\.|m\.)?wattpad\.com$/.test(u.hostname) && u.pathname.match(/^\/story\/(\d+)(?:[-/]|$)/);
    return id ? 'wattpad:'+id[1] : u.origin+u.pathname.replace(/\/$/,'')+u.search;
  } catch { return ''; }
}
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  if(req.method !== 'POST') return res.status(405).end();
  const d=req.body || {}, subs=['A1','A2','A6','A7','A10','A13','A15','A17','A18','PORTAL'];
  const bad=()=>res.status(400).json({status:'invalido'});
  if(!subs.includes(d.sub))return bad();
  const f={};
  for(const [k,max] of Object.entries({nome:200,user:200,perfilWattpad:500,obra:300,link:2000,gatilhos:2000,gatilhosObra:1900,capitulosLongos:1000,capitulosCurtos:1000})){
    if(typeof (d[k]??'')!=='string'||(d[k]?.length||0)>max)return bad();
    f[k]=(d[k]||'').trim();
  }
  if(!f.nome||!userKey(f.user)||!f.obra||!/^https?:\/\//i.test(f.link)||!linkKey(f.link))return bad();
  if(f.perfilWattpad&&!/^https:\/\/(?:www\.|m\.)?wattpad\.com\/user\/[a-z0-9_.-]+\/?(?:\?.*)?$/i.test(f.perfilWattpad))return bad();
  if(['prologo','longos','curtos'].some(k=>!['sim','nao'].includes(d[k])) || (d.longos==='sim'&&!f.capitulosLongos)||(d.curtos==='sim'&&!f.capitulosCurtos))return bad();
  try {
    if(!getApps().length)initializeApp({credential:cert(JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT,'base64').toString()))});
    const db=getFirestore(), sub=db.collection('v2_subs').doc(d.sub), members=sub.collection('membros'), works=sub.collection('obras'), lock=sub.collection('config').doc('cadastroPublicoLock');
    const status=await db.runTransaction(async tx=>{
      await tx.get(lock);
      const ms=(await tx.get(members)).docs.filter(m=>userKey(m.get('user'))===userKey(f.user));
      const ws=(await tx.get(works)).docs;
      if(ws.some(w=>linkKey(w.get('link'))===linkKey(f.link)||(ms.some(m=>m.id===w.get('membroId'))&&fold(w.get('titulo'))===fold(f.obra))))return 'obra_existente';
      if(ms.length>1)return 'revisao';
      const m=ms[0]?.ref || members.doc(), hoje=new Date().toLocaleDateString('en-CA',{timeZone:'America/Fortaleza'});
      const clean=s=>/^n[aã]o[.!]?$/i.test(s)?'':s;
      if(!ms.length)tx.create(m,{nome:f.nome,user:f.user,perfilWattpad:f.perfilWattpad,gatilhos:clean(f.gatilhos),semana:0,ativo:true,criadoEm:hoje,atualizadoEm:hoje});
      tx.create(works.doc(),{titulo:f.obra,link:f.link,membroId:m.id,isPoesia:false,capitulosMais4100:d.longos==='sim'?f.capitulosLongos:'',capitulosMenos500:d.curtos==='sim'?f.capitulosCurtos:'',prologoMais1000:d.prologo==='sim',observacoes:clean(f.gatilhosObra)?'Gatilhos da obra: '+f.gatilhosObra:'',alternativaTitulo:'',alternativaLink:'',alternativaIsPoesia:false,alternativaCapitulosMais4100:'',alternativaCapitulosMenos500:'',alternativaPrologoMais1000:false,alternativaObservacoes:'',criadoEm:hoje,atualizadoEm:hoje});
      tx.set(lock,{atualizadoEm:FieldValue.serverTimestamp()});
      return 'cadastrado';
    });
    return res.status(status==='revisao'?409:200).json({status});
  } catch(e){console.error('cadastro',e.code||e.name);return res.status(503).json({status:'indisponivel'});}
};
