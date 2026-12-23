import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
const filenames=await readdir('public');
const assets=Object.fromEntries(await Promise.all(filenames.map(async name=>[name,await readFile('public/'+name,'utf8')])));
await mkdir('dist/server',{recursive:true});
const shared=assets['ledger.js'].replace(/^export /gm,'');
const worker=await readFile('worker.js','utf8');
await writeFile('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+shared+'\n'+worker);
