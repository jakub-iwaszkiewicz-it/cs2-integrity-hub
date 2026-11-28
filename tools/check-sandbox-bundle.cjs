// Fail-closed static export checks. This is a heuristic scan, not a secret-scanner replacement.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../apps/portfolio-demo/out');
const forbidden=[
  /(?:STEAM|FACEIT|LEETIFY|CSREP|STEAMSETS)_API_KEY/,
  /\/api\/v1\//,
  /api\.steampowered\.com|open\.faceit\.com|api-public\.cs-prod\.leetify\.com/,
  /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/,
  /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/,
];
let count=0;
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,entry.name),relative=path.relative(root,full);
    if(entry.isSymbolicLink()||entry.name==='api'||entry.name.startsWith('.env')||/\.(?:pem|key|map)$/i.test(entry.name))throw Error('Forbidden export path: '+relative);
    if(entry.isDirectory()){walk(full);continue;}
    if(/\.(?:js|html|json|css|txt|svg)$/i.test(entry.name)){
      count++;const body=fs.readFileSync(full,'utf8');
      if(forbidden.some(re=>re.test(body)))throw Error('Forbidden bundle marker in '+relative);
    }
  }
}
if(!fs.existsSync(path.join(root,'index.html')))throw Error('Static export missing');
walk(root);
if(!count)throw Error('No export files scanned');
console.log('Static bundle scan passed: '+count+' text files');
