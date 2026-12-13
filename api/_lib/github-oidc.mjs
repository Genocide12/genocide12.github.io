import {createPublicKey,verify} from 'node:crypto';
const issuer='https://token.actions.githubusercontent.com';
const audience='https://gen-projects.vercel.app/api/telegram';
const allowed=new Map([['Genocide12/Genopoisk','.github/workflows/notify-telegram.yml'],['Genocide12/Filmotiv','.github/workflows/notify-telegram.yml'],['Genocide12/trading-sim','.github/workflows/notify-deploy.yml'],['Genocide12/genocide12.github.io','.github/workflows/genrepos-events.yml']]);
let keys=[],expires=0;
export async function identity(header){
  try{
    if(typeof header!=='string'||!header.startsWith('Bearer ')||header.length>12000)return null;
    const token=header.slice(7),p=token.split('.');if(p.length!==3)return null;
    const h=JSON.parse(Buffer.from(p[0],'base64url')),c=JSON.parse(Buffer.from(p[1],'base64url'));
    const now=Math.floor(Date.now()/1000);
    if(h.alg!=='RS256'||typeof h.kid!=='string'||c.iss!==issuer||c.aud!==audience||!Number.isFinite(c.exp)||!Number.isFinite(c.nbf)||c.exp<now||c.nbf>now+30||c.exp>now+600||c.ref!=='refs/heads/main'||c.repository_owner!=='Genocide12')return null;
    const workflow=allowed.get(c.repository);if(!workflow||c.workflow_ref!==c.repository+'/'+workflow+'@refs/heads/main'||!['push','workflow_dispatch'].includes(c.event_name))return null;
    if(Date.now()>expires||!keys.some(k=>k.kid===h.kid)){const r=await fetch(issuer+'/.well-known/jwks',{signal:AbortSignal.timeout(6000)});if(!r.ok)return null;keys=(await r.json()).keys||[];expires=Date.now()+3600000}
    const jwk=keys.find(k=>k.kid===h.kid&&k.kty==='RSA');if(!jwk||!verify('RSA-SHA256',Buffer.from(p[0]+'.'+p[1]),createPublicKey({key:jwk,format:'jwk'}),Buffer.from(p[2],'base64url')))return null;
    if(!/^\d+$/.test(String(c.run_id))||!/^[a-f0-9]{40}$/.test(String(c.sha)))return null;
    return {repo:c.repository,sha:c.sha,run:String(c.run_id)};
  }catch{return null}
}
