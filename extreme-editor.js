'use strict';
const names={26:'Zombie Construction Site',28:'Wind Case',31:'Dust 2',37:'Tàn tích thành phố cổ',42:'Construction Site 2',49:'Italy',65:'Ga vận tải',66:'Dust 1',71:'Park',72:'Old Ruins 2',90:'Trại huấn luyện (Khó)',97:'Water Park 2',101:'Training Camp (N)',108:'Shrine (N)',111:'Christmas Carnival',129:'Kid House',580:'Titan Core Base',620:'Industrial Zone',640:'Hell City',791:'Water Park',919:'Assault 2024',920:'New Christmas Carnival',5003:'Frozen Ruin 1',5004:'Frozen Ruin 2',100026:'Mayaz - 03',102006:'Valley of Despair'};
const scene=r=>+r.map===1?31:+r.map;
const legacy='dust2-green-01';
const mapName=id=>catalog.find(s=>s.map===id)?.mapname||names[id]||'Map '+id;
const route=s=>'#'+(s.mode==='LJ'?'long-jump':'sbj')+'/'+(s.map===31?'dust-2':s.map)+'/'+s.sid;
let catalog=[],generation=0,selected=null;
function link(label,href,active){
 const a=document.createElement('a');a.textContent=label;a.href=href;a.classList.toggle('current',active);return a;
}
function diagram(s){
 const d=Math.hypot(s.bx-s.ax,s.by-s.ay),scale=Math.min(340/(d+2*Math.max(s.ra,s.rb)),60/Math.max(s.ra,s.rb));
 const a=200-d*scale/2,b=400-a;
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160"><path d="M'+a+' 80H'+b+'" stroke="#8daac5" stroke-dasharray="4 4"/><path d="M194 73L204 80L194 87" stroke="#fff" fill="none" stroke-width="2"/>'+
 [[a,s.ra,'#38d9ff','A'],[b,s.rb,'#38f294','B']].map(([x,r,c,l])=>'<circle cx="'+x+'" cy="80" r="'+r*scale+'" stroke="'+c+'" fill="'+c+'" fill-opacity=".17"/><text x="'+x+'" y="16" font-family="sans-serif" font-size="14" text-anchor="middle" fill="'+c+'">'+l+'</text>').join('')+
 '<text x="200" y="152" text-anchor="middle" font-family="sans-serif" fill="#edf5ff">XY '+d.toFixed(1)+' u · ΔZ '+(s.bz-s.az).toFixed(1)+' u</text></svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function render(){
 urlsLive.forEach(u=>URL.revokeObjectURL(u));urlsLive=[];
 const root=el('records');root.replaceChildren();
 if(!selected)return;
 const s=selected,box=document.createElement('div');box.className='spot';
 box.innerHTML='<div><small></small><h2></h2><p></p></div><a target="_blank" rel="noopener"><img alt="Vị trí nhảy từ A đến B"></a>';
 box.querySelector('small').textContent=s.mapname+' / '+(s.mode==='LJ'?'LONG JUMP':'SBJ');
 box.querySelector('h2').textContent=s.title;
 box.querySelector('p').textContent=s.sid===legacy?'Từ mặt thùng thấp, nhảy lên chồng thùng cao sát tường, cạnh cửa sổ vòm.':'Chiều cao '+(s.bz-s.az).toFixed(1)+' u · Hướng A → B';
 box.querySelector('img').src=s.photo;if(!s.photo.startsWith('data:'))box.lastChild.href=s.photo;
 const runs=document.createElement('div');runs.className='runs';runs.append(...records.map(run));
 root.append(box,runs);el('count').textContent=records.length+' lượt đã đăng';
}
async function reload(){
 const gen=++generation;
 el('feedback').textContent='Đang tải kết quả…';
 if(location.hash==='#editor'){el('owner').open=true;el('owner').scrollIntoView()}
 try{
  const list=await rpc('ej_catalog',{},session);
  if(gen!==generation)return;
  catalog=list;manage();selected=null;records=[];render();el('count').textContent='';
  const [,map,id]=location.hash.split('/'),lj=location.hash.split('/')[0]!=='#sbj';
  el('lj').classList.toggle('current',lj);el('sbj').classList.toggle('current',!lj);
  const sites=list.filter(s=>s.active&&s.mode===(lj?'LJ':'SBJ'));
  const m=sites.find(s=>s.map===(map==='dust-2'?31:+map))?.map??sites[0]?.map;
  const options=sites.filter(s=>s.map===m),s=options.find(s=>s.sid===id)||options.find(s=>s.sid===legacy)||options[0];
  el('maps').replaceChildren(...Array.from(new Map(sites.map(x=>[x.map,x])).values(),x=>link(x.mapname,route(x),m===x.map)));
  el('locations').replaceChildren(...options.map(x=>link(x.title,route(x),x===s)));
  if(!s){el('feedback').textContent='Chưa có vị trí cho kỹ thuật này.';return}
  const [data,pic]=await Promise.all([rpc('ej_ranks',{sid:s.sid}),s.picture?rpc('ej_photo',{sid:s.sid}).catch(()=>null):null]);
  if(gen!==generation)return;
  s.photo=s.sid===legacy?dust2.photo:pic?'data:image/jpeg;base64,'+pic:diagram(s);
  selected=s;records=data.filter(validRank).map(r=>({...r,photo:s.photo}));
  el('feedback').textContent=records.length?'':'Chưa có thành tích tại vị trí này.';render();
 }catch{if(gen===generation)el('feedback').textContent='Không tải được BXH. Kiểm tra kết nối hoặc đăng nhập lại.'}
}
function manage(){
 if(session && el('local').parentElement!==el('source'))el('source').prepend(el('local'));
 if(!session && el('local').parentElement===el('source'))el('owner').after(el('local'));
 if(session)el('local').open=true;
 el('studio').hidden=!session;el('manage').replaceChildren();
 if(!session)return;
 for(const s of catalog.filter(x=>x.sid!==legacy)){
  const row=document.createElement('div');row.className='row';
  const a=link(s.mapname+' · '+s.title+' · '+s.mode,route(s),false);
  if(!s.active)a.removeAttribute('href');
  const b=document.createElement('button');b.textContent=s.active?'Ẩn vị trí':'Khôi phục';
  b.onclick=async()=>{
   if(!confirm(b.textContent+' “'+s.title+'”? Thành tích được giữ lại.'))return;
   b.disabled=true;
   try{await rpc('ej_put',{cfg:{sid:s.sid,active:!s.active},pic:null},session);await reload()}
   catch{b.disabled=false;el('authmsg').textContent='Không cập nhật được. Kiểm tra phiên đăng nhập và vị trí trùng.'}
  };
  row.append(a,b);el('manage').append(row);
 }
 showConfig(false);
}
function config(){
 const r=rows[el('jump').value];if(!r)return;
 const s={map:scene(r),mapname:el('mapname').value.trim(),title:el('title').value.trim(),mode:el('tech').value,ra:+el('ra').value,rb:+el('rb').value,ms:+r.duration_ms};
 for(const k of ['ax','ay','az','bx','by','bz'])if(!r[k]?.trim()||!Number.isFinite(s[k]=+r[k]))return;
 if(!Number.isInteger(s.map)||s.map<2||!(s.ms>=120&&s.ms<=2500)||+r.boost!==0||!(+r.ratio>0)||!(r.cap>=500&&r.cap<=825)||r.max_speed>r.cap+3||!(r.path_xy<=r.xy*1.15&&r.path_xy<=r.cap*s.ms/1000+6))return;
 return s;
}
function overlaps(t,s){
 return t.active&&t.map===s.map&&Math.abs(t.az-s.az)<=6&&Math.abs(t.bz-s.bz)<=6&&Math.hypot(t.ax-s.ax,t.ay-s.ay)<=t.ra+s.ra&&Math.hypot(t.bx-s.bx,t.by-s.by)<=t.rb+s.rb;
}
function showConfig(reset=true){
 const r=rows[el('jump').value];
 el('create').hidden=!r;el('save').disabled=true;
 if(!r)return;
 if(reset||!el('mapname').value){
  el('mapname').value=mapName(scene(r));el('mapname').readOnly=catalog.some(s=>s.map===scene(r));
  el('title').value='Vị trí '+(1+catalog.filter(s=>s.map===scene(r)).length);
  el('tech').value=['LJ','SBJ'].includes(r.selected_mode)?r.selected_mode:r.v0<r.cap-8?'LJ':'SBJ';
 }
 const s=config();el('plot').hidden=!s;el('radii').textContent='';
 const msg=el('check');
 if(!s){msg.textContent='Nhịp thiếu dữ liệu, có tăng tốc ngoài giới hạn hoặc quỹ đạo quá cong. Chọn nhịp khác.';return}
 el('plot').src=diagram(s);el('radii').textContent='A ±'+s.ra+' u · B ±'+s.rb+' u · Chiều cao mỗi đầu ±3 u';
 const dup=catalog.find(t=>overlaps(t,s));
 if(dup){msg.textContent='Trùng vùng nhận diện với “'+dup.title+'”.';return}
 if(r.xy<=s.ra+s.rb){msg.textContent='Hai vùng chạm nhau. Hãy giảm bán kính.';return}
 const n=rows.filter(t=>scene(t)===s.map&&Math.abs(t.az-s.az)<=3&&Math.abs(t.bz-s.bz)<=3&&Math.hypot(t.ax-s.ax,t.ay-s.ay)<=s.ra&&Math.hypot(t.bx-s.bx,t.by-s.by)<=s.rb&&Math.abs(t.duration_ms-s.ms)<=60).length;
 msg.textContent=n+' / '+rows.length+' nhịp khớp vùng và thời gian '+s.ms+' ±60 ms. Kiểm tra kỹ thuật và chiều nhảy trước khi đăng.';
 el('save').disabled=false;
}
el('jump').onchange=()=>{showConfig();if(el('clip').files.length)el('draft').requestSubmit()};
el('csv').addEventListener('change',()=>{el('photo').value='';el('clip').value='';clearPreview()});
el('create').oninput=()=>showConfig(false);
el('create').onsubmit=async e=>{
 e.preventDefault();const s=config();if(!s||!session||el('save').disabled)return;
 const f=el('photo').files[0];
 if(!confirm('Công khai '+s.title+' · '+s.mapname+' · '+s.mode+(f?' và ảnh đã chọn':'')+'? Vùng nhận diện sẽ được khóa để giữ công bằng.'))return;
 el('save').disabled=true;
 try{
  let pic=null;
  if(f){
   if(f.size>15000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
   const img=await createImageBitmap(f),canvas=document.createElement('canvas'),k=Math.min(1,768/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*k));canvas.height=Math.max(1,Math.round(img.height*k));
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
   pic=canvas.toDataURL('image/jpeg',.76).split(',')[1];
  }
  const sid=await rpc('ej_put',{cfg:s,pic},session);
  el('photo').value='';el('authmsg').textContent='Đã công bố vị trí. Tiện ích cập nhật trong vòng một phút.';
  location.hash=route({...s,sid});el('maps').scrollIntoView();
 }catch{el('save').disabled=false;el('check').textContent='Không đăng được. Kiểm tra ảnh, quyền Owner và vị trí trùng rồi thử lại.'}
};
window.addEventListener('hashchange',reload);reload();
