import {json,allowedOrigin,authenticated,makeSession,checkStoredPassword,changeStoredPassword,readAlbums,writeAlbums,validateAlbums} from '../../lib/shared.js';
export default async function handler(req,res) {
  const action = req.query.action;
  if (req.method === 'GET' && action === 'session') return json(res,200,{authenticated:authenticated(req)});
  if (req.method === 'GET' && action === 'albums') return authenticated(req) ? json(res,200,{albums:await readAlbums()}) : json(res,401,{error:'Sign in required'});
  if (req.method !== 'POST' || !allowedOrigin(req)) return json(res,403,{error:'Forbidden'});
  if (action === 'login') {
    if (typeof req.body?.username !== 'string' || req.body.username !== process.env.ADMIN_USERNAME || typeof req.body?.password !== 'string' || req.body.password.length > 256 || !await checkStoredPassword(req.body.password)) return json(res,401,{error:'Incorrect username or password'});
    res.setHeader('Set-Cookie',`gf_admin=${makeSession()}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800`);
    return json(res,200,{ok:true});
  }
  if (!authenticated(req)) return json(res,401,{error:'Sign in required'});
  if (action === 'logout') {
    res.setHeader('Set-Cookie','gf_admin=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0');
    return json(res,200,{ok:true});
  }
  if (action === 'change-password') {
    const current=req.body?.currentPassword,next=req.body?.newPassword;
    if (typeof current!=='string'||typeof next!=='string'||next.length<14||next.length>256||!await checkStoredPassword(current)) return json(res,400,{error:'Current password is incorrect or new password is too short'});
    try { await changeStoredPassword(next); return json(res,200,{ok:true}); } catch { return json(res,503,{error:'Could not save the new password'}); }
  }
  if (action === 'albums') {
    if (!validateAlbums(req.body?.albums)) return json(res,400,{error:'Invalid album data'});
    try { await writeAlbums(req.body.albums); return json(res,200,{ok:true}); }
    catch { return json(res,503,{error:'Could not save albums'}); }
  }
  return json(res,404,{error:'Not found'});
}
