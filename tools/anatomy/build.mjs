import {build} from 'esbuild';
import {copyFile} from 'node:fs/promises';
await build({entryPoints:['anatomy-final.js'],outfile:'../../public/assets/anatomy-final.js',bundle:true,format:'esm',external:['./index-pylL1wjB.js'],minify:true,legalComments:'eof'});
await copyFile('anatomy-final.css','../../public/assets/anatomy-final.css');
