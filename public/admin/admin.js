let albums=[];
const $=selector=>document.querySelector(selector);
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function status(message,error=false){$('#status').textContent=message;$('#status').classList.toggle('error',error)}
async function api(url,options={}) {
  const response=await fetch(url,{credentials:'same-origin',...options});
  const body=await response.json();
  if(!response.ok) throw Error(body.error||'Request failed');
  return body;
}
function show(signedIn){$('#login').hidden=signedIn;$('#editor').hidden=!signedIn;$('#logout').hidden=!signedIn}
function render(){
  $('#albums').innerHTML=albums.map((album,index)=>`<article class="album" data-index="${index}">
    <div class="album-top"><h2>${escapeHtml(album.title||'New album')}</h2><div class="album-actions"><button data-action="up" aria-label="Move album up">↑</button><button data-action="down" aria-label="Move album down">↓</button><button data-action="delete">Delete album</button></div></div>
    <div class="fields"><label>Title<input data-field="title" value="${escapeHtml(album.title)}" maxlength="100"></label><label>URL slug<input data-field="slug" value="${escapeHtml(album.slug)}" maxlength="100"></label><label>Category<input data-field="category" value="${escapeHtml(album.category)}" maxlength="100"></label></div>
    <p class="muted">Cover image</p><div class="images">${image(album.cover,'cover',0)}</div>
    <label class="upload">Upload cover<input type="file" data-upload="cover" accept="image/jpeg,image/png,image/webp,image/avif"></label>
    <p class="muted">Gallery images (dragging is not needed; use arrows to reorder)</p><div class="images">${album.gallery.map((url,i)=>image(url,'gallery',i)).join('')}</div>
    <label class="upload">Add gallery images<input type="file" data-upload="gallery" accept="image/jpeg,image/png,image/webp,image/avif" multiple></label>
  </article>`).join('');
}
function image(url,kind,index){
  if(!url) return '<span class="muted">No image yet</span>';
  return `<div class="image-item" data-kind="${kind}" data-image-index="${index}"><img src="${escapeHtml(url)}" alt=""><button data-action="remove-image">Remove</button>${kind==='gallery'?'<button data-action="image-up">↑ Earlier</button><button data-action="image-down">↓ Later</button>':''}</div>`;
}
$('#login-form').addEventListener('submit',async event=>{
  event.preventDefault();status('Signing in…');
  try {await api('/api/admin?action=login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('#username').value,password:$('#password').value})});$('#password').value='';await load();show(true);status('Signed in')}
  catch(error){status(error.message,true)}
});
async function load(){albums=(await api('/api/admin?action=albums')).albums;render()}
$('#logout').addEventListener('click',async()=>{await api('/api/admin?action=logout',{method:'POST'});show(false);status('Signed out')});
$('#password-form').addEventListener('submit',async event=>{event.preventDefault();if($('#new-password').value!==$('#confirm-password').value){status('New passwords do not match',true);return}try{await api('/api/admin?action=change-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({currentPassword:$('#current-password').value,newPassword:$('#new-password').value})});event.target.reset();status('Password updated')}catch(error){status(error.message,true)}});
$('#add').addEventListener('click',()=>{albums.push({title:'New album',slug:'new-album-'+Date.now(),category:'Photography',cover:'',gallery:[]});render()});
$('#save').addEventListener('click',async()=>{
  status('Saving…');
  try {await api('/api/admin?action=albums',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({albums})});status('Saved. The public site now uses these albums.')}
  catch(error){status(error.message,true)}
});
$('#albums').addEventListener('input',event=>{
  const input=event.target.closest('[data-field]');if(!input)return;
  const album=albums[Number(input.closest('.album').dataset.index)];
  album[input.dataset.field]=input.value;
  if(input.dataset.field==='title')input.closest('.album').querySelector('h2').textContent=input.value||'New album';
});
$('#albums').addEventListener('click',event=>{
  const button=event.target.closest('[data-action]');if(!button)return;
  const index=Number(button.closest('.album').dataset.index),album=albums[index],action=button.dataset.action;
  if(action==='delete'){if(!confirm('Delete this album from the public catalog? Uploaded images remain in storage.'))return;albums.splice(index,1)}
  if(action==='up'&&index>0)[albums[index-1],albums[index]]=[albums[index],albums[index-1]];
  if(action==='down'&&index<albums.length-1)[albums[index+1],albums[index]]=[albums[index],albums[index+1]];
  const item=button.closest('.image-item');
  if(item){const kind=item.dataset.kind,i=Number(item.dataset.imageIndex);
    if(action==='remove-image'){if(kind==='cover')album.cover='';else album.gallery.splice(i,1)}
    if(action==='image-up'&&i>0)[album.gallery[i-1],album.gallery[i]]=[album.gallery[i],album.gallery[i-1]];
    if(action==='image-down'&&i<album.gallery.length-1)[album.gallery[i+1],album.gallery[i]]=[album.gallery[i],album.gallery[i+1]];
  }render();
});
$('#albums').addEventListener('change',async event=>{
  const input=event.target.closest('[data-upload]');if(!input||!input.files[0])return;
  const files=[...input.files],index=Number(input.closest('.album').dataset.index);
  if(files.some(file=>file.size>3_000_000)){status('Every image must be under 3 MB',true);return}
  status('Uploading '+files.length+' image'+(files.length===1?'':'s')+'…');
  try {
    const urls=[];
    for(const file of files){const {url}=await api('/api/upload',{method:'POST',headers:{'Content-Type':file.type},body:file});urls.push(url)}
    if(input.dataset.upload==='cover') albums[index].cover=urls[0]; else albums[index].gallery.push(...urls);
    input.value='';render();status('Saving album…');
    await api('/api/admin?action=albums',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({albums})});
    const published=await api('/api/albums?check='+Date.now());
    if(published.albums?.[index]?.cover!==albums[index].cover) throw Error('Upload saved, but public album has not updated. Please try Save changes again.');
    status('Images published. Refresh the public page to see them.')
  }
  catch(error){status(error.message,true)}
});
api('/api/admin?action=session').then(async state=>{if(state.authenticated){await load();show(true)}}).catch(()=>status('Editor unavailable',true));
