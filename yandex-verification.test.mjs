import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {handler} from './journal-handler.mjs';
test('Yandex verification is served unchanged without login or redirect',async()=>{
 const server=createServer(handler);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const response=await fetch(`http://127.0.0.1:${server.address().port}/yandex_337d354cbe367a53.html`,{redirect:'manual'});
 assert.equal(response.status,200);
 assert.match(response.headers.get('content-type'),/^text\/html/);
 const body=await response.text();
 assert.match(body,/<body>Verification: 337d354cbe367a53<\/body>/);
 assert.equal(body,await readFile(new URL('./dist/yandex_337d354cbe367a53.html',import.meta.url),'utf8'));
 }finally{await new Promise(resolve=>server.close(resolve));}
});
