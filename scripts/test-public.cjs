const assert=require('node:assert/strict');
const withDb=require('./audit.cjs');
const origin='https://verificacao-lunar-89sx.vercel.app';
withDb(async db=>{
 const tag='qa-'+require('node:crypto').randomUUID(), sub='A1';
 const obj={sub,nome:tag,user:tag,obra:tag,link:'https://example.org/'+tag,prologo:'nao',longos:'nao',curtos:'nao'};
 const post=async extra=>{const r=await fetch(origin+'/api/cadastro',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...obj,...extra})});return (await r.json()).status};
 const members=db.collection('v2_subs/A1/membros'),works=db.collection('v2_subs/A1/obras');
 try{
  assert.equal(await post({user:''}),'invalido');
  const results=await Promise.all([post({}),post({}),post({})]);
  assert.deepEqual(results.sort(),['cadastrado','obra_existente','obra_existente']);
  assert.equal(await post({user:'@'+tag.toUpperCase(),obra:tag+' B',link:obj.link+'/2'}),'cadastrado');
  const ms=await members.where('nome','==',tag).get();
  assert.equal(ms.size,1);
  const ws=await works.where('membroId','==',ms.docs[0].id).get();
  assert.equal(ws.size,2);
  assert(ws.docs.every(w=>w.get('observacoes')===''));
  for(const sub of ['a1','a2','a6','a7','a10','a13','a15','a18','portal']){
   const r=await fetch(origin+'/assets/banners/'+sub+'-v2.webp',{method:'HEAD'});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/webp/);
  }
  console.log('Production: concurrent retry, existing member, links, blank triggers, validation and nine banner assets passed.');
 }finally{
  for(const m of (await members.where('nome','==',tag).get()).docs){
   for(const w of (await works.where('membroId','==',m.id).get()).docs)await w.ref.delete();
   await m.ref.delete();
  }
 }
}).catch(e=>{console.error(e.message);process.exitCode=1});
