const auth=require(process.env.APPDATA+'/npm/node_modules/firebase-tools/lib/auth');
const {Firestore}=require('@google-cloud/firestore');
const account=auth.getGlobalDefaultAccount();
async function withDb(fn){
 const token=(await auth.getAccessToken(account.tokens.refresh_token,[])).access_token;
 const base='https://iam.googleapis.com/v1/';
 const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
 const r=await fetch(base+'projects/verificacao-lunar/serviceAccounts/cadastro-publico@verificacao-lunar.iam.gserviceaccount.com/keys',{method:'POST',headers,body:'{}'});
 if(!r.ok)throw Error('IAM '+r.status);
 const k=await r.json();
 try{
 const db=new Firestore({projectId:'verificacao-lunar',credentials:JSON.parse(Buffer.from(k.privateKeyData,'base64'))});
 return await fn(db);
 }finally{const revoked=await fetch(base+k.name,{method:'DELETE',headers});if(!revoked.ok)throw Error('Revocation '+revoked.status)}
}
module.exports=withDb;
if(require.main===module)withDb(async db=>{
 for(const sub of (await db.collection('v2_subs').get()).docs){
  const result={sub:sub.id};
  for(const [c,field] of [['membros','user'],['obras','link']]){
   const groups=new Map();
   for(const d of (await sub.ref.collection(c).get()).docs){
    let key=String(d.get(field)||'').normalize('NFKC').trim().toLowerCase().replace(/^@\s*/,'');
    if(c==='obras')key=key.match(/wattpad\.com\/story\/(\d+)/)?.[1]||key;
    if(key)groups.set(key,(groups.get(key)||0)+1);
   }
   result[c]=[...groups.values()].reduce((a,x)=>a+x-1,0);
  }
  console.log(result);
 }
}).catch(e=>{console.error(e.message);process.exitCode=1});
