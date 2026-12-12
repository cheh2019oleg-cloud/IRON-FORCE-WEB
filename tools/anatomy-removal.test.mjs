import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../server/worker.mjs';
test('retired routes return 410 before auth, database or asset fallback',async()=>{
 for(const route of ['/anatomy','/anatomy.html','/anatomy-3d.html','/anatomy-review','/iron-anatomy','/api/v1/catalog/anatomy','/assets/anatomy-model-DvIdvPUT.js','/ecosystem/anatomy.webp'])for(const method of ['GET','HEAD','POST']){
 const response=await worker.fetch(new Request('https://local.invalid'+route,{method}),{},{});assert.equal(response.status,410,route);}
});
test('unrelated static routes retain the asset binding',async()=>{
 const response=await worker.fetch(new Request('https://local.invalid/dashboard'),{ASSETS:{fetch:()=>new Response('platform')}},{});assert.equal(await response.text(),'platform');
});
test('exercise and zero equipment catalogs survive in four locales',async()=>{
 for(const locale of ['uk','en','ru','zh-Hant'])for(const catalog of ['exercises','zero-equipment']){
 const response=await worker.fetch(new Request('https://local.invalid/api/v1/catalog/'+catalog+'?locale='+locale),{},{});assert.equal(response.status,200,catalog);const body=await response.text();assert(!/anatomy/i.test(body));assert(body.length>100);}
});
test('release includes no module assets or marketing in browser bundles',()=>{
 const root=new URL('../.release/public/',import.meta.url);const files=fs.readdirSync(root,{recursive:true});assert(!files.some(f=>/anatomy/i.test(f)));
  for(const name of files.filter(f=>/\.(js|html|css)$/.test(f)&&f!=='service-worker.js')){const file=new URL(name.replaceAll(path.sep,'/'),root);assert(!/\banatomy\b|[^а-яa-z]анатом/i.test(fs.readFileSync(file,'utf8')),name);}
});
