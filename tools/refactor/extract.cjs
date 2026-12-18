// Move one range of top-level statements of startEngine() into a module `installX(E)`.
// usage: node extract2.cjs legacy.js name l1 l2
// - what the section reads from the engine comes through the context E (getters are added to E as needed)
// - what the section declares and the rest of the engine uses is returned as an object of accessors,
//   and those uses are rewritten to `<name>.<x>`
const fs=require('fs'), path=require('path'), acorn=require('acorn'), es=require('eslint-scope');
const [file,name,L1,L2]=process.argv.slice(2); const l1=+L1,l2=+L2; const dir=path.dirname(file);
function load(){ const src=fs.readFileSync(file,'utf8'); const ast=acorn.parse(src,{ecmaVersion:2023,sourceType:'module',locations:true,ranges:true});
  const sm=es.analyze(ast,{ecmaVersion:2023,sourceType:'module'}); const fn=ast.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration?.id?.name==='startEngine').declaration; const fscope=sm.acquire(fn);
  const parent=new Map(); (function w(n,p){ if(!n||typeof n.type!=='string') return; parent.set(n,p); for(const k in n){ const v=n[k]; if(Array.isArray(v)) v.forEach(c=>w(c,n)); else if(v&&typeof v.type==='string') w(v,n);} })(ast,null);
  const refs=[]; (function walk(s){ s.references.forEach(r=>refs.push(r)); s.childScopes.forEach(walk); })(fscope);
  const mutable=new Set(); refs.forEach(r=>{ if(r.resolved&&r.resolved.scope===fscope&&r.isWrite()&&!r.init) mutable.add(r.resolved.name); });
  const ls=[0]; for(let i=0;i<src.length;i++) if(src[i]==='\n') ls.push(i+1);
  return {src,ast,fn,fscope,parent,refs,mutable,ls}; }
// ---- pass 1: make sure E has every name the section needs
{ let {src,fscope,refs,mutable,ls}=load(); const a=ls[l1-1], b=ls[l2]??src.length; const inR=n=>n.range[0]>=a&&n.range[1]<=b; const need=new Map();
  for(const r of refs){ const v=r.resolved,id=r.identifier; if(!v||v.scope!==fscope||!inR(id)) continue; if(v.defs.length&&v.defs.every(d=>inR(d.name))) continue; need.set(v.name, mutable.has(v.name)); }
  const m=src.match(/\nconst E = \{\n/); if(!m) throw new Error('const E not found'); const at=m.index+m[0].length; const end=src.indexOf('\n};\n',at); const have=new Set([...src.slice(at,end).matchAll(/ get ([A-Za-z_$][\w$]*)\(\)/g)].map(x=>x[1]));
  let add=''; [...need.keys()].sort().forEach(n=>{ if(n==='E'||have.has(n)) return; add+=` get ${n}() { return ${n}; }`+(need.get(n)?`, set ${n}(v) { ${n} = v; }`:'')+',\n'; });
  if(add){ src=src.slice(0,at)+add+src.slice(at); fs.writeFileSync(file,src); } var shift=add.split('\n').length-1; var eLine=src.slice(0,at).split('\n').length; }
// ---- pass 2: extract
let {src,ast,fn,fscope,parent,refs,mutable,ls}=load(); const s1=l1+(eLine<=l1?shift:0), s2=l2+(eLine<=l1?shift:0);
const a=ls[s1-1], b=ls[s2]??src.length; const inR=n=>n.range[0]>=a&&n.range[1]<=b;
const inside=[], outside=[], mods=new Set(), safe=new Set(), exported=new Map();
for(const r of refs){ const v=r.resolved,id=r.identifier; if(!v) continue; const refIn=inR(id);
  if(v.scope.type==='module'){ if(refIn) mods.add(v.name); continue; } if(v.scope!==fscope) continue;
  const defIn=v.defs.length&&v.defs.every(d=>inR(d.name)); const p=parent.get(id); const sh=p&&p.type==='Property'&&p.shorthand&&p.value===id;
  if(refIn&&!defIn){ const before=v.defs.every(d=>d.name.range[1]<a); if(v.name!=='E'&&!mutable.has(v.name)&&before){ safe.add(v.name); continue; } if(v.name==='E') continue; inside.push([id.range[0],id.range[1],sh?`${v.name}: E.${v.name}`:`E.${v.name}`]); }
  if(!refIn&&defIn){ exported.set(v.name, mutable.has(v.name)); outside.push([id.range[0],id.range[1],sh?`${v.name}: ${name}.${v.name}`:`${name}.${v.name}`]); } }
// a declaration inside the range that another declaration list shares (const a = .., b = ..) is fine; nothing else to check
let body=src.slice(a,b); inside.sort((x,y)=>y[0]-x[0]).forEach(([s,e,t])=>{ body=body.slice(0,s-a)+t+body.slice(e-a); });
const head=body.match(/^\/\*[\s\S]*?\*\/\n/); const comment=head?head[0]:''; if(head) body=body.slice(head[0].length);
const isAsync=fn.body.body.some(st=>inR(st)&&/\bawait\b/.test(src.slice(st.range[0],st.range[1]))&&(function has(n,top){ if(!n||typeof n.type!=='string') return false; if(n.type==='AwaitExpression') return true; if(/Function/.test(n.type)) return false; for(const k in n){ const v=n[k]; if(Array.isArray(v)){ if(v.some(c=>has(c))) return true;} else if(v&&typeof v.type==='string'&&has(v)) return true;} return false; })(st));
const fnName='install'+name[0].toUpperCase()+name.slice(1);
const byFrom={}; [...mods].sort().forEach(m=>{ const imp=ast.body.find(n=>n.type==='ImportDeclaration'&&n.specifiers.some(s=>s.local.name===m)); if(!imp) throw new Error('no import for '+m); (byFrom[imp.source.value]=byFrom[imp.source.value]||[]).push(m); });
const impText=Object.entries(byFrom).map(([f,ms])=>`import { ${ms.join(', ')} } from '${f}';`).join('\n');
const ex=[...exported.keys()].sort(); const ret=ex.length?`\n return {\n${ex.map(n=>`  get ${n}() { return ${n}; }`+(exported.get(n)?`, set ${n}(v) { ${n} = v; }`:'')).join(',\n')},\n };`:'';
fs.writeFileSync(path.join(dir,name+'.js'),`${comment}${impText}\n\n/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */\nexport ${isAsync?'async ':''}function ${fnName}(E) {\n const { ${[...safe].sort().join(', ')} } = E;\n${body.replace(/\n$/,'')}${ret}\n}\n`);
const call=(ex.length?`const ${name} = `:'')+(isAsync?'await ':'')+`${fnName}(E);\n`;
const edits=outside.concat([[a,b,call]]).sort((x,y)=>y[0]-x[0]); edits.forEach(([s,e,t])=>{ src=src.slice(0,s)+t+src.slice(e); });
src=src.replace("import { THREE } from './three.js';\n",`import { THREE } from './three.js';\nimport { ${fnName} } from './${name}.js';\n`);
fs.writeFileSync(file,src); console.log(`${name}: lines ${s1}-${s2}, exports [${ex.join(', ')}]${isAsync?' async':''}, context reads ${safe.size}+${new Set(inside.map(r=>r[2])).size}, outside rewrites ${outside.length}`);
