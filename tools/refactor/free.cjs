// For a range of top-level statements of startEngine(): which outer bindings it reads, writes, and which of its own declarations are used outside.
const fs=require('fs'), acorn=require('acorn'), es=require('eslint-scope');
const src=fs.readFileSync(process.argv[2],'utf8'); const ast=acorn.parse(src,{ecmaVersion:2023,sourceType:'module',locations:true,ranges:true});
const sm=es.analyze(ast,{ecmaVersion:2023,sourceType:'module'});
const fn=ast.body.find(n=>n.type==='ExportNamedDeclaration'&&n.declaration&&n.declaration.id&&n.declaration.id.name==='startEngine').declaration;
const fscope=sm.acquire(fn); const [l1,l2]=[+process.argv[3],+process.argv[4]];
const inR=n=>n.loc.start.line>=l1&&n.loc.end.line<=l2;
const reads=new Set(), writes=new Set(), exported=new Set(), modImports=new Set();
const modScope=sm.acquire(ast)||sm.globalScope.childScopes[0];
function walk(scope){ scope.references.forEach(ref=>{ const v=ref.resolved; if(!v) return; const defScope=v.scope; const id=ref.identifier; const refIn=id.loc.start.line>=l1&&id.loc.end.line<=l2; const defs=v.defs.map(d=>d.name); const defIn=defs.length&&defs.every(d=>d.loc.start.line>=l1&&d.loc.end.line<=l2);
  if(defScope===fscope){ if(refIn&&!defIn){ (ref.isWrite()&&!ref.init?writes:reads).add(v.name);} if(!refIn&&defIn) exported.add(v.name);} else if(defScope.type==='module'&&refIn) modImports.add(v.name); }); scope.childScopes.forEach(walk); }
walk(fscope);
const r=[...reads].filter(x=>!writes.has(x)).sort();
console.log(JSON.stringify({reads:r, writes:[...writes].sort(), usedOutside:[...exported].sort(), module:[...modImports].sort()}));
