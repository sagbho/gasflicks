import { createCipheriv, createDecipheriv, createHmac, createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { list, put } from '@vercel/blob';

export const seed = [
  {slug:'detroit-grand-prix',title:'Detroit Grand Prix',category:'Motorsport',cover:'',gallery:[]},
  {slug:'elite-tennis-academy',title:'Elite Tennis Academy',category:'Sports & portraits',cover:'',gallery:[]},
  {slug:'grads-at-umich',title:'Grads @ UMich',category:'Portraits',cover:'',gallery:[]},
  {slug:'imsa-board',title:'IMSA Board',category:'Events',cover:'',gallery:[]},
  {slug:'mcws',title:'MCWS / Basketball',category:'Sports',cover:'',gallery:[]},
  {slug:'mcws-volleyball',title:'MCWS / Volleyball',category:'Sports',cover:'',gallery:[]},
  {slug:'msa-picnic',title:'MSA Picnic',category:'Events',cover:'',gallery:[]},
  {slug:'psa-mock-mehndi',title:'PSA Mock Mehndi',category:'Events',cover:'',gallery:[]}
];
export const json = (res,status,body) => { res.setHeader('Cache-Control','no-store'); return res.status(status).json(body); };
export function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  try { return new URL(origin).host === req.headers.host && new URL(origin).protocol === 'https:'; } catch { return false; }
}
export function authenticated(req) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return false;
  const token = (req.headers.cookie || '').split('; ').find(item => item.startsWith('gf_admin='))?.slice(9);
  if (!token) return false;
  const [expiry,nonce,signature] = token.split('.');
  if (!/^\d+$/.test(expiry) || !/^[a-f0-9]{32}$/.test(nonce) || Number(expiry) < Date.now() || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const expected = createHmac('sha256',secret).update(expiry+'.'+nonce).digest('hex');
  return timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(expected,'hex'));
}
export function makeSession() {
  const expiry = String(Date.now()+8*60*60*1000);
  const nonce = randomBytes(16).toString('hex');
  return expiry+'.'+nonce+'.'+createHmac('sha256',process.env.ADMIN_SESSION_SECRET).update(expiry+'.'+nonce).digest('hex');
}
export function checkPassword(password) {
  const [salt,hash] = (process.env.ADMIN_PASSWORD_HASH || '').split(':');
  if (!salt || !/^[a-f0-9]{128}$/.test(hash || '')) return false;
  const calculated = scryptSync(password,salt,64);
  return timingSafeEqual(calculated,Buffer.from(hash,'hex'));
}
function credentialKey() { return createHash('sha256').update(process.env.ADMIN_SESSION_SECRET).digest(); }
function encryptCredential(value) { const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',credentialKey(),iv); const data=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]); return JSON.stringify({iv:iv.toString('base64url'),tag:cipher.getAuthTag().toString('base64url'),data:data.toString('base64url')}); }
function decryptCredential(value) { try { const item=JSON.parse(value),decipher=createDecipheriv('aes-256-gcm',credentialKey(),Buffer.from(item.iv,'base64url')); decipher.setAuthTag(Buffer.from(item.tag,'base64url')); return Buffer.concat([decipher.update(Buffer.from(item.data,'base64url')),decipher.final()]).toString('utf8'); } catch { return null; } }
function checkHash(password,stored) { const [salt,hash]=stored.split(':'); if(!salt || !/^[a-f0-9]{128}$/.test(hash||'')) return false; return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(hash,'hex')); }
export async function checkStoredPassword(password) { try { const {blobs}=await list({prefix:'albums/admin-credentials.enc',limit:1}); if(blobs.length) { const response=await fetch(blobs[0].url+'?t='+Date.now(),{cache:'no-store'}); const hash=decryptCredential(await response.text()); if(hash) return checkHash(password,hash); } } catch {} return checkPassword(password); }
export async function changeStoredPassword(password) { const salt=randomBytes(16).toString('hex'),hash=salt+':'+scryptSync(password,salt,64).toString('hex'); await put('albums/admin-credentials.enc',encryptCredential(hash),{access:'public',allowOverwrite:true,cacheControlMaxAge:0,contentType:'text/plain'}); }
export async function readAlbums() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('Blob storage is not connected');
  const {blobs} = await list({prefix:'albums/catalog.json',limit:1});
  if (!blobs.length) return seed;
  const response = await fetch(blobs[0].url+'?t='+Date.now(),{cache:'no-store'});
  if (!response.ok) throw new Error('Unable to read albums');
  return (await response.json()).albums;
}
export async function writeAlbums(albums) {
  await put('albums/catalog.json',JSON.stringify({albums}),{access:'public',allowOverwrite:true,cacheControlMaxAge:0,contentType:'application/json'});
}
export function validateAlbums(value) {
  if (!Array.isArray(value) || value.length > 100) return false;
  const slugs = new Set();
  for (const item of value) {
    if (!item || typeof item.title !== 'string' || item.title.length > 100 || !item.title.trim() || typeof item.category !== 'string' || item.category.length > 100 || typeof item.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) || slugs.has(item.slug) || !Array.isArray(item.gallery) || item.gallery.length > 100) return false;
    slugs.add(item.slug);
    for (const url of [item.cover,...item.gallery]) {
      if (typeof url !== 'string' || url.length > 500 || (url && !url.startsWith('https://') && !url.startsWith('/images/'))) return false;
    }
  }
  return true;
}
