import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {handler} from './journal-handler.mjs';

test('Google verification returns exact token without authentication or redirect',async()=>{
 const server=createServer(handler);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const response=await fetch(`http://127.0.0.1:${server.address().port}/google62d8d9555bee26af.html`,{redirect:'manual'});
 assert.equal(response.status,200);
 assert.match(response.headers.get('content-type'),/^text\/html/);
 assert.equal((await response.text()).trim(),'google-site-verification: google62d8d9555bee26af.html');
 }finally{await new Promise(resolve=>server.close(resolve));}
});
