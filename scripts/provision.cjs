const auth = require(process.env.APPDATA+'/npm/node_modules/firebase-tools/lib/auth');
const {spawnSync} = require('node:child_process');
(async()=>{
 const token=(await auth.getAccessToken(auth.getGlobalDefaultAccount().tokens.refresh_token,[])).access_token;
 const project='verificacao-lunar', email='cadastro-publico@'+project+'.iam.gserviceaccount.com';
 async function api(url,body,optional=false){
  const r=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  if(optional&&r.status===404)return null;
  if(!r.ok)throw Error(r.status+' '+(await r.json()).error.message);
  return r.json();
 }
 const base='https://iam.googleapis.com/v1/projects/'+project+'/serviceAccounts';
 if(!await api(base+'/'+email,null,true))await api(base,{accountId:'cadastro-publico',serviceAccount:{displayName:'Cadastro publico Lunar'}});
 const iam='https://cloudresourcemanager.googleapis.com/v1/projects/'+project;
 const p=await api(iam+':getIamPolicy',{options:{requestedPolicyVersion:3}});
 let b=p.bindings.find(x=>x.role==='roles/datastore.user'&&!x.condition);
 if(!b){b={role:'roles/datastore.user',members:[]};p.bindings.push(b)}
 if(!b.members.includes('serviceAccount:'+email)){b.members.push('serviceAccount:'+email);await api(iam+':setIamPolicy',{policy:p})}
 const key=await api(base+'/'+email+'/keys',{privateKeyType:'TYPE_GOOGLE_CREDENTIALS_FILE'});
 const out=spawnSync('cmd.exe',['/d','/c','vercel.cmd env add FIREBASE_SERVICE_ACCOUNT production --sensitive'],{input:key.privateKeyData,encoding:'utf8'});
 if(out.status!==0)throw Error('Vercel env failed: '+out.stderr.replaceAll(key.privateKeyData,'[redacted]'));
 console.log('Production credential configured.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
