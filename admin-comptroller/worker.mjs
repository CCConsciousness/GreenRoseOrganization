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
