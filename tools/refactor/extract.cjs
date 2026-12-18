// Move ranges of top-level statements of startEngine() into modules that receive the engine context E.
// usage: node extract.cjs legacy.js name:l1:l2[:Title] ...
const fs=require('fs'), path=require('path'), acorn=require('acorn'), es=require('eslint-scope');
const file=process.argv[2]; let src=fs.readFileSync(file,'utf8'); const dir=path.dirname(file);
const jobs=process.argv.slice(3).map(a=>{const [name,l1,l2]=a.split(':'); return {name,l1:+l1,l2:+l2};});
const ast=acorn.parse(src,{ecmaVersion:2023,sourceType:'module',locations:true,ranges:true});
const sm=es.analyze(ast,{ecmaVersion:2023,sourceType:'module'});
const fn=ast.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.id?.name==='startEngine').declaration;
const fscope=sm.acquire(fn);
// parents, for shorthand properties
const parent=new Map(); (function w(n,p){ if(!n||typeof n.type!=='string') return; parent.set(n,p); for(const k in n){ const v=n[k]; if(Array.isArray(v)) v.forEach(c=>w(c,n)); else if(v&&typeof v.type==='string') w(v,n);} })(ast,null);
const lineStart=[0]; for(let i=0;i<src.length;i++) if(src[i]==='\n') lineStart.push(i+1);
const allRefs=[]; (function walk(s){ s.references.forEach(r=>allRefs.push(r)); s.childScopes.forEach(walk); })(fscope);
const mutable=new Set(); allRefs.forEach(r=>{ if(r.resolved&&r.resolved.scope===fscope&&r.isWrite()&&!r.init) mutable.add(r.resolved.name); });
const need=new Map(); // name -> {write:boolean}
const edits=[]; const outputs=[];
for(const j of jobs){
  const a=lineStart[j.l1-1], b=lineStart[j.l2]??src.length;
  const inR=n=>n.range[0]>=a&&n.range[1]<=b;
  const reps=[], mods=new Set(), safe=new Set();
  for(const r of allRefs){ const v=r.resolved, id=r.identifier; if(!v||!inR(id)) continue;
    if(v.scope.type==='module'){ mods.add(v.name); continue; }
    if(v.scope!==fscope) continue;
    const defIn=v.defs.length&&v.defs.every(d=>inR(d.name)); if(defIn) continue;
    const declaredBefore=v.defs.every(d=>d.name.range[1]<a);
    const w=r.isWrite()&&!r.init; const e=need.get(v.name)||{write:false}; e.write=e.write||w; need.set(v.name,e);
    if(!mutable.has(v.name)&&declaredBefore){ safe.add(v.name); continue; }
    const p=parent.get(id); const sh=p&&p.type==='Property'&&p.shorthand&&p.value===id;
    reps.push([id.range[0],id.range[1], sh? v.name+': E.'+v.name : 'E.'+v.name]);
  }
  // nothing declared here may be used outside
  for(const r of allRefs){ const v=r.resolved; if(v&&v.scope===fscope&&v.defs.length&&v.defs.every(d=>inR(d.name))&&!inR(r.identifier)) throw new Error(j.name+': '+v.name+' is used outside the range'); }
  let body=src.slice(a,b); reps.sort((x,y)=>y[0]-x[0]).forEach(([s,e,t])=>{ body=body.slice(0,s-a)+t+body.slice(e-a); });
  const head=body.match(/^\/\*[\s\S]*?\*\/\n/); const comment=head?head[0]:''; if(head) body=body.slice(head[0].length);
  const fnName='install'+j.name[0].toUpperCase()+j.name.slice(1);
  const imports=[...mods].sort().map(m=>{ const imp=ast.body.find(n=>n.type==='ImportDeclaration'&&n.specifiers.some(s=>s.local.name===m)); if(imp) return {m,from:imp.source.value}; return {m,from:m==='THREE'?'./three.js':null}; });
  const byFrom={}; imports.forEach(i=>{ if(!i.from) throw new Error('no import for '+i.m); (byFrom[i.from]=byFrom[i.from]||[]).push(i.m); });
  const impText=Object.entries(byFrom).map(([f,ms])=>`import { ${ms.join(', ')} } from '${f}';`).join('\n');
  const out=`${comment}${impText}\n\n/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */\nexport function ${fnName}(E) {\n const { ${[...safe].sort().join(', ')} } = E;\n${body.replace(/\n$/,'')}\n}\n`;
  fs.writeFileSync(path.join(dir,j.name+'.js'),out); outputs.push(`${j.name}: ${out.split('\n').length} lines, safe ${safe.size}, via E ${new Set(reps.map(r=>r[2])).size}`);
  edits.push([a,b,`${fnName}(E);\n`,j.name,fnName]);
}
edits.sort((x,y)=>y[0]-x[0]).forEach(([a,b,t])=>{ src=src.slice(0,a)+t+src.slice(b); });
const names=[...need.keys()].sort();
fs.writeFileSync('/tmp/ast/need.json',JSON.stringify({names:names.map(n=>({n,write:need.get(n).write||mutable.has(n)})), installs:edits.map(e=>[e[3],e[4]])}));
fs.writeFileSync(file,src); console.log(outputs.join('\n')); console.log('context:',names.join(' '));
