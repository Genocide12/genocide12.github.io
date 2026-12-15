import {registry as r} from '../catalog/registry.mjs';
import assert from 'node:assert/strict';
const apiHeaders={accept:'application/vnd.github+json','user-agent':'GEN-Projects-audit'};
if(process.env.GITHUB_TOKEN)apiHeaders.authorization='Bearer '+process.env.GITHUB_TOKEN;
const fetchText=async (url,headers={})=>{let last;for(let i=0;i<3;i++){try{const res=await fetch(url,{headers,signal:AbortSignal.timeout(15000),redirect:'follow'});if(!res.ok)throw Error('HTTP '+res.status+' '+url);return await res.text()}catch(e){last=e;if(i<2)await new Promise(r=>setTimeout(r,1500*(i+1)))}}throw last};
const expected=new Set(r.entries.flatMap(e=>e.repos.map(x=>x.name.toLowerCase())).concat(Object.keys(r.aliases).map(n=>n.toLowerCase()),r.hiddenProjects.map(n=>n.toLowerCase())));
const actual=[];for(let page=1;page<=10;page++){const rows=JSON.parse(await fetchText('https://api.github.com/users/Genocide12/repos?type=owner&per_page=100&page='+page,apiHeaders));assert(Array.isArray(rows));actual.push(...rows.filter(x=>x.private===false&&!x.archived&&x.owner?.login?.toLowerCase()==='genocide12'));if(rows.length<100)break;if(page===10)throw Error('pagination limit')}
const unseen=actual.filter(x=>!expected.has(x.name.toLowerCase()));const ids=new Map(actual.map(x=>[x.name.toLowerCase(),x.id]));const changed=r.entries.flatMap(e=>e.repos).filter(x=>ids.get(x.name.toLowerCase())!==x.id);
if(unseen.length)console.warn('::warning::New public repositories need registry classification: '+unseen.map(x=>x.name).join(', '));
if(changed.length)console.warn('::warning::Public repository identity/visibility changed: '+changed.map(x=>x.name).join(', '));
if(actual.length!==r.publicRepositoryCount)console.warn('::warning::Public repository count changed: '+actual.length);
const sites=['https://genocide12.github.io','https://gen-projects.vercel.app'];
const paths=['/','/catalog/','/catalog/work/','/catalog/stats/','/catalog/suite/','/catalog/status/','/launch/gencad/','/launch/filmotiv/','/launch/lenia-pond/'];
const results=await Promise.allSettled(sites.map(async site=>{for(const path of paths){const html=await fetchText(site+path);if(path==='/catalog/')assert.equal((html.match(/<article class="project"/g)||[]).length,r.entries.length,site+' catalogue count');if(path==='/catalog/work/')assert(html.includes('GEN Management'),site+' management');if(path==='/catalog/suite/'||path==='/launch/gencad/')assert(html.includes(r.suite.url),site+' canonical Suite');console.log('HTTP OK '+site+path)}}));
const failed=results.filter(x=>x.status==='rejected');for(const x of failed)console.error(x.reason);if(failed.length)process.exitCode=1;
console.log('Public inventory',actual.length,'repositories; live portal smoke checks',paths.length*sites.length,'attempted');
