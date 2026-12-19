// GRO Multiverse Atlas: deterministic, local rendering from the canonical application registry.
// Runtime pages contain static links; no cross-origin fetch or authentication override.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const BLOCK_START = '<!-- GRO: MULTIVERSE LAUNCHPAD START -->';
export const BLOCK_END = '<!-- GRO: MULTIVERSE LAUNCHPAD END -->';
const hosts = new Set(['greenroseorganization.com','ccconsciousness.github.io','youtube.com']);
const repos = new Set(['CCConsciousness/GreenRoseOrganization','CCConsciousness/Church-of-Cosmic-Consciousness','CCConsciousness/NEMORTALITY-RPG-Engine','CCConsciousness/OMNICOMMERCE-Engine']);
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeURL(value) {
  const u = new URL(value);
  assert.ok(u.protocol === 'https:' && hosts.has(u.hostname) && !u.username && !u.password && !u.port, 'Unexpected atlas URL: ' + value);
  return u;
}
export function validateRegistry(reg) {
  assert.equal(reg.schemaVersion,1);
  assert.equal(reg.atlas.version,1);
  assert.equal(reg.atlas.url,reg.headquarters+'atlas/');
  assert.equal(reg.atlas.membership,'https://ccconsciousness.github.io/Church-of-Cosmic-Consciousness/academy.html');
  assert.ok(Array.isArray(reg.atlas.groups) && new Set(reg.atlas.groups).size === reg.atlas.groups.length);
  const ids = new Set(reg.applications.map(a=>a.id)), destinations = new Set();
  assert.equal(ids.size,reg.applications.length);
  for(const a of reg.applications) {
    assert.match(a.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const t = a.atlas;
    assert.ok(t && t.name && t.summary, 'Missing atlas metadata: '+a.id);
    assert.ok(reg.atlas.groups.includes(t.group), 'Unknown group: '+a.id);
    assert.ok(['member','public'].includes(t.access));
    safeURL(t.destination);
    assert.ok(!destinations.has(t.destination), 'Duplicate atlas destination: '+a.id);
    destinations.add(t.destination);
    assert.ok(t.related.length && new Set(t.related).size === t.related.length, 'Missing or duplicate relations: '+a.id);
    for(const id of t.related) assert.ok(ids.has(id) && id !== a.id, 'Invalid relation: '+a.id+' → '+id);
    if(t.source) {
      assert.ok(repos.has(t.source.repo), 'Unknown source repository');
      assert.match(t.source.path,/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.html$/);
    } else assert.ok((a.id === 'media' || (a.id === 'ccc-youtube' && t.destination === 'https://youtube.com/@churchofcosmicconsciousness')) && t.access === 'public', 'Unverified source: '+a.id);
  }
  // Require a single connected graph, even where relationships are intentionally directed.
  const seen = new Set([reg.applications[0].id]), queue = [...seen];
  while(queue.length) {
    const id = queue.shift();
    for(const a of reg.applications) if(a.id===id || a.atlas.related.includes(id)){
      for(const next of [a.id,...a.atlas.related]) if(!seen.has(next)){seen.add(next);queue.push(next);}
    }
  }
  assert.equal(seen.size,ids.size,'Disconnected multiverse graph');
  return reg;
}
export function publicHref(reg,a) {
  if(a.atlas.access === 'public') return a.atlas.destination;
  if(a.id === 'rabbit-hole') return a.atlas.destination;
  return reg.atlas.membership+'?entry=multiverse&world='+encodeURIComponent(a.id)+'#multiverse-launchpad';
}
function atlasCard(reg,a) {
  const t=a.atlas, byId=new Map(reg.applications.map(x=>[x.id,x]));
  const relations=t.related.map(id=>'<a href="#world-'+esc(id)+'">'+esc(byId.get(id).atlas.name)+'</a>').join('');
  return '<article class="world" id="world-'+esc(a.id)+'" data-group="'+esc(t.group)+'" tabindex="-1"><h3>'+esc(t.name)+'</h3><p>'+esc(t.summary)+'</p><a class="enter" href="'+esc(publicHref(reg,a))+'">'+(t.access==='member'?'Enter through Members’ Sanctuary':'Open public page')+' <span aria-hidden="true">→</span></a><p class="related-label">Continue exploring</p><div class="relations">'+relations+'</div></article>';
}
export function renderAtlas(reg) {
  validateRegistry(reg);
  const groups=reg.atlas.groups.map(g=>'<section class="atlas-group" data-collection="'+esc(g)+'"><h2>'+esc(g)+'</h2><div class="world-grid">'+reg.applications.filter(a=>a.atlas.group===g).map(a=>atlasCard(reg,a)).join('\n')+'</div></section>').join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Green Rose Multiverse Atlas</title><style>
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:radial-gradient(ellipse at top,#1c4033,#091611 70%);color:#e8f3e9;font:16px/1.5 system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:24px 16px 70px}header{text-align:center;margin:14px auto 25px;max-width:740px}header img{width:100px;height:100px;object-fit:contain}h1,h2{font-family:Georgia,serif;color:#f0d999}h1{font-size:clamp(34px,7vw,60px);line-height:1.05;margin:14px 0}h2{margin:28px 0 14px;font-size:24px}h3{color:#f3dda1;margin:0 0 10px;font-size:19px}p{color:#c6dfd0}a{color:#bce9d0}a:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #f0d999;outline-offset:4px}.top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center}.controls{display:grid;grid-template-columns:1fr minmax(140px,240px);gap:14px;padding:16px;background:#142c23;border:1px solid #68806a;border-radius:14px}.controls label{display:grid;gap:6px}.controls input,.controls select{width:100%;padding:12px;background:#0b1c17;color:#edf5ed;border:1px solid #829c8a;border-radius:7px;font:inherit}.status{grid-column:1/-1;margin:0;font-size:14px}.world-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:16px}.world{scroll-margin-top:16px;display:flex;flex-direction:column;align-items:flex-start;padding:20px;border:1px solid #597863;border-radius:12px;background:#122c22;min-width:0}.world:target{outline:3px solid #f0d999;border-color:#f0d999}.world p{margin:0 0 14px}.enter{display:block;width:100%;padding:13px 14px;background:#23583c;border:1px solid #d2b56d;border-radius:8px;color:#fff2ce;font-weight:700;text-decoration:none;margin-top:auto}.enter:hover{background:#316d4b}.world .related-label{margin:14px 0 6px;font-size:13px;color:#d4c08b}.relations{display:flex;flex-wrap:wrap;gap:6px}.relations a{display:inline-block;font-size:13px;line-height:1.3;border:1px solid #597863;padding:7px 9px;border-radius:8px;text-decoration:none}.relations a:hover{border-color:#f0d999}.notice{font-size:14px}.footer{text-align:center;margin-top:32px}@media(max-width:520px){.controls{grid-template-columns:1fr}.world{padding:16px}}
</style></head><body><main><nav class="top" aria-label="Main navigation"><a href="../">← Green Rose Headquarters</a><a href="${esc(reg.atlas.membership)}">Members’ Sanctuary →</a></nav><header><img src="../seal.png" alt="Green Rose Organization seal"><h1>Multiverse Atlas</h1><p>Explore connected worlds, learn from their themes, and find your next destination. Each world connects to related experiences across the Green Rose ecosystem.</p></header><section class="controls" aria-label="Find applications" hidden><label>Search the multiverse<input type="search" id="atlas-search" placeholder="Search for a world, topic or experience"></label><label>Collection<select id="atlas-group"><option value="">All collections</option>${reg.atlas.groups.map(g=>'<option>'+esc(g)+'</option>').join('')}</select></label><p class="status" id="atlas-count" role="status"></p></section><p class="notice">Public introductions are freely available. Member experience links use the existing free email-verification Sanctuary. External media and original files remain subject to their providers’ access settings.</p>
${groups}
<footer class="footer"><a href="../">Return to Headquarters</a></footer></main><script>
(()=>{const cards=[...document.querySelectorAll('.world')],groups=[...document.querySelectorAll('.atlas-group')],ctrl=document.querySelector('.controls'),q=document.getElementById('atlas-search'),g=document.getElementById('atlas-group'),count=document.getElementById('atlas-count');function update(){const words=q.value.trim().toLowerCase().split(/\\s+/);let n=0;for(const card of cards){const show=(!g.value||card.dataset.group===g.value)&&words.every(w=>card.textContent.toLowerCase().includes(w));card.hidden=!show;if(show)n++;}for(const group of groups)group.hidden=![...group.querySelectorAll('.world')].some(c=>!c.hidden);count.textContent=n+' of '+cards.length+' experiences';}function follow(){const id=location.hash.slice(1),target=cards.find(c=>c.id===id);if(target){q.value='';g.value='';update();target.scrollIntoView({block:'start'});target.focus({preventScroll:true});}}q.addEventListener('input',update);g.addEventListener('change',update);window.addEventListener('hashchange',follow);ctrl.hidden=false;update();follow();})();
</script></body></html>
`;
}
function memberCard(a) {
  const t=a.atlas,rabbit=a.id==='rabbit-hole';
  const dest=rabbit?'#rabbit-hole':t.destination;
  return '<article class="multiverse-card" id="multiverse-'+esc(a.id)+'" data-world="'+esc(a.id)+'"><h3>'+esc(t.name)+'</h3><p>'+esc(t.summary)+'</p><a href="'+esc(dest)+'"'+(rabbit?'':' target="_blank" rel="noopener noreferrer"')+'>Open '+(rabbit?'research archive':'experience')+' →</a></article>';
}
export function renderLaunchpad(reg) {
  validateRegistry(reg);
  const members=reg.applications.filter(a=>a.atlas.access==='member');
  const featured=['yodabuntu','cosmic-poetry-slam'].map(id=>members.find(a=>a.id===id));
  const groups=reg.atlas.groups.map(g=>{const cards=members.filter(a=>a.atlas.group===g&&!featured.includes(a));return cards.length?'<details class="multiverse-collection"><summary>'+esc(g)+'</summary><div class="multiverse-grid">'+cards.map(memberCard).join('\n')+'</div></details>':'';}).join('\n');
  return `${BLOCK_START}
<section id="multiverse-launchpad" aria-labelledby="multiverse-title"><style>
#multiverse-launchpad{scroll-margin-top:86px;margin:20px 0;padding:18px;border:1px solid #d5b76b;border-radius:16px;background:#132e25}
#multiverse-launchpad h2,#multiverse-launchpad h3{color:#f3d88d}
#multiverse-launchpad .multiverse-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}
#multiverse-launchpad .multiverse-card{scroll-margin-top:90px;border:1px solid #648471;border-radius:10px;padding:14px;background:#10251d;min-width:0;display:flex;flex-direction:column}
#multiverse-launchpad .multiverse-card h3{margin:0 0 8px;font-size:18px}
#multiverse-launchpad .multiverse-card p{margin:0 0 12px}
#multiverse-launchpad .multiverse-card a{display:block;margin-top:auto;padding:10px;border:1px solid #d5b76b;border-radius:7px;background:#21583c;color:#fff0bc;text-decoration:none;font-weight:bold}
#multiverse-launchpad .multiverse-card.is-selected{outline:3px solid #e5c77b}
#multiverse-launchpad .multiverse-collection{margin:12px 0;border:1px solid #648471;border-radius:9px;padding:10px}
#multiverse-launchpad .multiverse-collection summary{cursor:pointer;font-weight:bold;color:#f3d88d;padding:8px}
#multiverse-launchpad .multiverse-collection .multiverse-grid{margin-top:8px}
</style><h2 id="multiverse-title">Multiverse Launchpad</h2><p>Choose an experience, or return to the <a href="${esc(reg.atlas.url)}">complete Multiverse Atlas</a>. Your existing game and journal data stays in its original application. Research is optional.</p><div class="multiverse-grid">${featured.map(memberCard).join('\n')}</div>
${groups}
</section>
<script id="multiverse-entry">(()=>{const params=new URLSearchParams(location.search);if(params.get('entry')!=='multiverse')return;const portal=document.getElementById('portal'),root=document.getElementById('multiverse-launchpad');if(!portal||!root)return;const cards=new Map([...root.querySelectorAll('[data-world]')].map(el=>[el.dataset.world,el]));const target=cards.get(params.get('world'))||root;const observer=new MutationObserver(reveal);function reveal(){if(portal.classList.contains('hidden')||portal.hidden)return;observer.disconnect();const parent=target.closest('details');if(parent)parent.open=true;if(target!==root)target.classList.add('is-selected');requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'auto'}));}observer.observe(portal,{attributes:true,attributeFilter:['class','hidden']});reveal();})();</script>
${BLOCK_END}`;
}
export function verifyLaunchpad(reg,html) {
  const begin=html.indexOf(BLOCK_START),end=html.indexOf(BLOCK_END);
  assert.ok(begin>=0&&end>begin,'Launchpad block missing');
  assert.equal(html.slice(begin,end+BLOCK_END.length),renderLaunchpad(reg),'Member launchpad out of sync with canonical registry');
  const portalStart=html.indexOf('id="portal" class="hidden"');
  assert.ok(portalStart>=0&&portalStart<begin&&begin<html.indexOf('id="rabbit-hole"'),'Launchpad must be within the existing member portal');
}
export function verifyAtlas(reg,html,hq) {
  assert.equal(html,renderAtlas(reg),'Multiverse Atlas out of sync with canonical registry');
  assert.ok(hq.includes('href="./atlas/"'),'Headquarters link to Atlas missing');
  for(const a of reg.applications) {
    const href=publicHref(reg,a);
    if(a.atlas.access==='member'&&a.id!=='rabbit-hole') assert.ok(href.startsWith(reg.atlas.membership+'?entry=multiverse&world='));
  }
}
// Cross-repository contract. The supplied reader must read only authorized checked-out source files.
export function verifyCrossRepository(reg,readSource) {
  validateRegistry(reg);
  const content=new Map();
  const read=(repo,path)=>{const key=repo+':'+path;if(!content.has(key))content.set(key,readSource(repo,path));return content.get(key);};
  for(const a of reg.applications) {
    if(!a.atlas.source)continue;
    const {repo,path}=a.atlas.source, html=read(repo,path);
    assert.ok(/<title\b[^>]*>[\s\S]+?<\/title>/i.test(html),'Missing HTML title: '+a.id);
    const fragment=new URL(a.atlas.destination).hash.slice(1);
    if(fragment)assert.ok(html.includes('id="'+fragment+'"'),'Missing destination anchor: '+a.id);
  }
  const hq='CCConsciousness/GreenRoseOrganization',ccc='CCConsciousness/Church-of-Cosmic-Consciousness',yoda='CCConsciousness/NEMORTALITY-RPG-Engine',commerce='CCConsciousness/OMNICOMMERCE-Engine';
  verifyLaunchpad(reg,read(ccc,'academy.html'));
  verifyAtlas(reg,read(hq,'atlas/index.html'),read(hq,'index.html'));
  for(const [repo,path] of [[ccc,'index.html'],[ccc,'board-is-hell/index.html'],[ccc,'vital-plane/index.html'],[ccc,'astral-plane/index.html'],[ccc,'young-masters/index.html'],[ccc,'philosophers-stone/index.html'],[ccc,'philosophers-stone.html'],[ccc,'young-masters/cosmic-jukebox/index.html'],[ccc,'acoustic-praxis.html'],[hq,'cosmic-jukebox/index.html'],[hq,'cosmic-poetry-slam/index.html'],[yoda,'index.html'],[commerce,'index.html']]) {
    assert.ok(read(repo,path).includes(reg.atlas.url),'Missing reciprocal Atlas entry: '+repo+'/'+path);
  }
  for(const path of ['anton/index.html','young-masters/opus/index.html','young-masters/koanicals/index.html'])assert.ok(read(ccc,path).includes('#discernment-workshop'),'Missing youth workshop link: '+path);
  assert.ok(read(ccc,'young-masters/index.html').includes('id="discernment-workshop"'));
  assert.ok(read(ccc,'academy.js').includes('emailVerified'),'Expected CCC email verification UI check missing');
  console.log('Cross-repository contract validated: '+content.size+' source files across 4 repositories; not a live deployment or backend authorization test');
}

const root = new URL('../',import.meta.url);
export function verifyLocal() {
  const reg=JSON.parse(readFileSync(new URL('gro-core/apps.json',root),'utf8'));
  verifyAtlas(reg,readFileSync(new URL('atlas/index.html',root),'utf8'),readFileSync(new URL('index.html',root),'utf8'));
  console.log('Multiverse Atlas validated: '+reg.applications.length+' experiences, '+reg.applications.filter(a=>a.atlas.access==='member').length+' member routes');
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]){
  const reg=JSON.parse(readFileSync(new URL('gro-core/apps.json',root),'utf8'));
  if(process.argv.includes('--write')){const file=fileURLToPath(new URL('atlas/index.html',root));mkdirSync(dirname(file),{recursive:true});writeFileSync(file,renderAtlas(reg));}
  else if(process.argv.includes('--launchpad'))process.stdout.write(renderLaunchpad(reg));
  else if(process.argv.includes('--cross-repo')){const base=process.argv[process.argv.indexOf('--cross-repo')+1];assert.ok(base,'Missing checkout root');verifyCrossRepository(reg,(repo,path)=>readFileSync(base+'/'+repo.split('/')[1]+'/'+path,'utf8'));}
  else verifyLocal();
}
