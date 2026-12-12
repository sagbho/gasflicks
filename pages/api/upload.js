import {randomUUID} from 'node:crypto';
import {put} from '@vercel/blob';
import {json,allowedOrigin,authenticated} from '../../lib/shared.js';
export const config = {api:{bodyParser:false}};
const types = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif'};
export default async function handler(req,res) {
  if (req.method !== 'POST' || !allowedOrigin(req) || !authenticated(req)) return json(res,403,{error:'Forbidden'});
  const type = (req.headers['content-type'] || '').split(';')[0];
  const size = Number(req.headers['content-length'] || 0);
  if (!types[type] || size > 3_000_000) return json(res,413,{error:'Use a JPEG, PNG, WebP, or AVIF image under 3 MB'});
  try {
    const chunks=[]; let total=0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > 3_000_000) return json(res,413,{error:'Image exceeds 3 MB'});
      chunks.push(chunk);
    }
    if (!total) return json(res,400,{error:'Empty image upload'});
    const data=Buffer.concat(chunks);
    const signatures={
      'image/jpeg':data[0]===0xff && data[1]===0xd8,
      'image/png':data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),
      'image/webp':data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WEBP',
      'image/avif':data.toString('ascii',4,8)==='ftyp' && data.toString('ascii',8,12).startsWith('avif')
    };
    if (!signatures[type]) return json(res,400,{error:'Image format does not match file contents'});
    const blob=await put('albums/images/'+randomUUID()+'.'+types[type],data,{access:'public',contentType:type});
    return json(res,200,{url:blob.url});
  } catch { return json(res,503,{error:'Upload failed'}); }
}
