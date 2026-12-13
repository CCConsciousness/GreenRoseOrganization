// Deploy separately as a Cloudflare Worker with Access and private R2.
const categories = new Set(["application","source","image","sprite","audio","video","document","book","url","configuration","request"]);
const targets = new Set(["headquarters","yodabuntu","jukebox","church","board-is-hell","omnicommerce","library","new-application"]);
const reply = (data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const decode = s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function authorized(request,env){
  if(!env.ACCESS_ISSUER || !env.ACCESS_AUD || !env.ADMIN_SUB || !env.INTAKE) return false;
  const token=request.headers.get("Cf-Access-Jwt-Assertion");
  if(!token) return false;
  const parts=token.split(".");
  if(parts.length!==3) return false;
  const [h,p,s]=parts;
  const header=JSON.parse(new TextDecoder().decode(decode(h)));
  const claims=JSON.parse(new TextDecoder().decode(decode(p)));
  const now=Date.now()/1000;
  if(header.alg!=="RS256" || claims.iss!==env.ACCESS_ISSUER || !Array.isArray(claims.aud) || !claims.aud.includes(env.ACCESS_AUD) || claims.sub!==env.ADMIN_SUB || !(claims.exp>now) || (claims.nbf && claims.nbf>now)) return false;
  const res=await fetch(env.ACCESS_ISSUER+"/cdn-cgi/access/certs");
  if(!res.ok) return false;
  const jwk=(await res.json()).keys.find(k=>k.kid===header.kid);
  if(!jwk) return false;
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  return crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(s),new TextEncoder().encode(h+"."+p));
}
export default {async fetch(request,env){
  try {
    if(!await authorized(request,env)) return reply({error:"Unauthorized"},401);
    const url=new URL(request.url);
    if(request.method==="GET" && url.pathname==="/") return new Response("<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"referrer\" content=\"no-referrer\"><title>Green Rose Master Comptroller</title><style>\n*{box-sizing:border-box}body{margin:0;background:#091510;color:#e4f4e9;font:16px system-ui}main{max-width:680px;margin:auto;padding:24px}h1{font-size:1.7rem;margin:8px 0}small,p{color:#a9c6b4}form,section{background:#12251b;border:1px solid #355541;border-radius:16px;padding:18px;margin:18px 0}label{display:block;margin:16px 0 6px;font-weight:600}input,select,textarea,button{font:inherit;width:100%;padding:12px;border:1px solid #476854;border-radius:8px;background:#0b1911;color:inherit}button{background:#246b43;margin-top:18px;font-weight:bold}button:disabled{opacity:.5}textarea{min-height:100px}output{white-space:pre-wrap;overflow-wrap:anywhere;display:block}input[type=file]{padding:10px}a{color:#a9e8b9}</style></head>\n<body><main><header><small>GREEN ROSE ORGANIZATION / ADMINISTRATION</small><h1>Master Administration Comptroller</h1><p>Private intake · controlled distribution</p></header><section><output id=\"status\" aria-live=\"polite\">Checking authenticated intake service…</output></section>\n<form id=\"intake\"><label for=\"target\">Destination application</label><select id=\"target\" name=\"target\" required><option value=\"\">Choose destination</option><option value=\"headquarters\">Green Rose Headquarters</option><option value=\"yodabuntu\">Yodabuntu</option><option value=\"jukebox\">Cosmic Jukebox</option><option value=\"church\">Church of Cosmic Consciousness</option><option value=\"board-is-hell\">Board Is Hell</option><option value=\"omnicommerce\">OMNICOMMERCE</option><option value=\"library\">Digital Library</option><option value=\"new-application\">New application</option></select>\n<label for=\"category\">Content classification</label><select id=\"category\" name=\"category\" required><option value=\"\">Choose classification</option><option value=\"application\">Complete application / ZIP</option><option value=\"source\">Source code</option><option value=\"image\">Artwork / images</option><option value=\"sprite\">Sprites / atlases / maps</option><option value=\"audio\">Audio</option><option value=\"video\">Video</option><option value=\"document\">Documents</option><option value=\"book\">Books</option><option value=\"url\">Links / channels / playlists</option><option value=\"configuration\">Configuration</option><option value=\"request\">Development request</option></select>\n<label for=\"title\">Resource title</label><input id=\"title\" name=\"title\" maxlength=\"200\" required>\n<label for=\"file\">Select file</label><input id=\"file\" name=\"file\" type=\"file\" disabled><small>One file per submission; request limit 10 MiB. Files remain quarantined.</small>\n<label for=\"url\">External resource URL</label><input id=\"url\" name=\"url\" type=\"url\" maxlength=\"2000\" placeholder=\"https://…\">\n<label for=\"notes\">Instructions, destination path, version, license or tags</label><textarea id=\"notes\" name=\"notes\" maxlength=\"4000\"></textarea>\n<button id=\"submit\" disabled>Submit to private intake</button></form><section><h2>Submission receipt</h2><output id=\"receipt\" aria-live=\"polite\">No submission in this session.</output></section><p>House of Ra is excluded. No direct publishing from this interface.</p></main>\n<script type=\"module\">\nconst form=document.querySelector('#intake'),status=document.querySelector('#status'),receipt=document.querySelector('#receipt'),button=document.querySelector('#submit'),file=document.querySelector('#file');\nlet ready=false;\ntry{const r=await fetch('/api/status',{credentials:'same-origin',cache:'no-store',redirect:'error'});const d=await r.json();ready=r.ok&&d.authenticated===true&&d.mode==='private-staging-only';}catch{}\nstatus.textContent=ready?'Authenticated · private staging available':'Offline / not authenticated. Uploads disabled. This page must be served by the configured private intake service.';\nbutton.disabled=file.disabled=!ready;\nform.addEventListener('submit',async e=>{e.preventDefault();if(!ready)return;const data=new FormData(form);if(file.files[0]?.size>9*1024*1024){receipt.textContent='File exceeds the dashboard limit of 9 MiB.';return;}if(!file.files.length&&!data.get('url')&&!String(data.get('notes')).trim()){receipt.textContent='Add a file, URL or instructions.';return;}button.disabled=true;receipt.textContent='Submitting…';try{const r=await fetch('/api/intake',{method:'POST',body:data,credentials:'same-origin',redirect:'error'});const d=await r.json();if(!r.ok||d.status!=='quarantined'||!d.id)throw Error(d.error||'Submission rejected');receipt.textContent='Receipt: '+d.id+'\\nStatus: quarantined\\nPublished: no';form.reset();}catch(e){receipt.textContent='Submission not confirmed: '+e.message;}finally{button.disabled=!ready;}});\n</script></body></html>",{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer"}});
    if(request.method==="GET" && url.pathname==="/api/status") return reply({authenticated:true,mode:"private-staging-only"});
    if(request.method!=="POST" || url.pathname!=="/api/intake") return reply({error:"Not found"},404);
    if(request.headers.get("Origin")!==url.origin) return reply({error:"Origin rejected"},403);
    const length=Number(request.headers.get("Content-Length"));
    if(!Number.isSafeInteger(length)||length<=0||length>10*1024*1024) return reply({error:"Request size invalid; limit 10 MiB"},413);
    const reader=request.body.getReader(); let total=0; const chunks=[];
    while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>10*1024*1024){await reader.cancel();return reply({error:"Too large"},413);}chunks.push(value);}
    const form=await new Response(new Blob(chunks),{headers:{"Content-Type":request.headers.get("Content-Type")||""}}).formData();
    const target=form.get("target"),category=form.get("category"),title=form.get("title"),notes=form.get("notes")||"",link=form.get("url")||"";
    if(!targets.has(target)||!categories.has(category)||typeof title!=="string"||!title.trim()||title.length>200||typeof notes!=="string"||notes.length>4000||typeof link!=="string"||link.length>2000) return reply({error:"Invalid metadata"},400);
    if(link && new URL(link).protocol!=="https:") return reply({error:"HTTPS links only"},400);
    const files=form.getAll("file").filter(f=>f instanceof File && f.size>0);
    if(files.length>1) return reply({error:"One file per request in this version"},400);
    if(!files.length&&!link&&!notes) return reply({error:"Empty submission"},400);
    const id=crypto.randomUUID();
    const file=files[0];
    let checksum=null;
    if(file){const bytes=await file.arrayBuffer();checksum=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");await env.INTAKE.put(id+"/payload",bytes);}
    await env.INTAKE.put(id+"/metadata.json",JSON.stringify({id,target,category,title,notes,link,filename:file?.name||null,checksum,status:"quarantined",created:new Date().toISOString()}));
    return reply({id,status:"quarantined",published:false},201);
  }catch{return reply({error:"Request rejected"},400);}
}};
