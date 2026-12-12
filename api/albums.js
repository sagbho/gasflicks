import {json,readAlbums} from './_shared.js';
export default async function handler(req,res) {
  if (req.method !== 'GET') return json(res,405,{error:'Method not allowed'});
  try { return json(res,200,{albums:await readAlbums()}); }
  catch { return json(res,503,{error:'Albums temporarily unavailable'}); }
}
