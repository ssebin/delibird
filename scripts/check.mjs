import {readdir,readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const base=process.cwd();
async function visit(folder){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const full=path.join(folder,entry.name);
    if(entry.isDirectory()){if(!['.git','vendor','node_modules'].includes(entry.name))await visit(full);}
    else if(/\.(m?js)$/.test(entry.name))execFileSync(process.execPath,['--check',full],{stdio:'pipe'});
  }
}
await visit(path.join(base,'dist'));await visit(path.join(base,'scripts'));
const html=await readFile(path.join(base,'dist/index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g))await stat(path.join(base,'dist',match[1]));
console.log('JavaScript syntax and referenced local assets passed.');
