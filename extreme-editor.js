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
const make=(tag,cls,text)=>{
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
};
const fmt=n=>Number.isFinite(n)?n.toLocaleString('vi-VN',{maximumFractionDigits:2}):'—';
const modeName=s=>s.mode==='LJ'?'Long Jump':'SBJ';
const mapRoute=s=>'#map/'+s.map;
function heading(name,info){
 const head=make('div','boardHead');head.append(make('h2','',name),make('small','',info));return head;
}
function listRow(name,href,sub,tag){
 const a=link('',href,false);a.className='listRow';
 const label=make('div');label.append(make('b','',name),make('small','',sub));
 a.append(label,make('span','tag',tag),make('span','arrow','→'));return a;
}
function ranking(){
 const board=make('div','board');
 board.append(heading('Bảng xếp hạng',records.length+' người chơi'));
 const table=make('table'),head=table.createTHead().insertRow(),body=table.createTBody();
 const dated=records.some(r=>r.updated&&Number.isFinite(Date.parse(r.updated)));
 const columns=['Hạng','Người chơi','Vũ khí','Tốc độ','Quãng đường',...(dated?['Ngày lập']:[]),'Chi tiết'];
 columns.forEach((name,i)=>{
  const th=make('th','',name);th.scope='col';if(i===3)th.append(make('small','','Vmax – Vavg · u/s'));head.append(th);
 });
 let open;
 records.forEach((r,i)=>{
  const tr=body.insertRow();tr.className='entry';
  const cell=(cls,value)=>{const td=tr.insertCell();td.className=cls;td.dataset.label=columns[td.cellIndex];if(value!=null)td.textContent=value;return td};
  cell('place').append(make('span','medal r'+(i+1),'#'+(i+1)));
  cell('player',r.player||'Chưa ghi tên');cell('weapon',r.weapon||'Chưa rõ');
  cell('speed').append(make('span','tag',fmt(r.max_speed)+' – '+fmt(r.vavg_xy)));
  cell('distance',fmt(r.path)+' u');
  if(dated)cell('date',r.updated&&Number.isFinite(Date.parse(r.updated))?new Date(r.updated).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—');
  const btn=make('button','btn','Xem chi tiết →');cell('more').append(btn);
  const detail=body.insertRow();detail.className='expanded';detail.hidden=true;detail.id='jump-'+i;
  const area=detail.insertCell();area.colSpan=columns.length;area.className='runs';
  btn.setAttribute('aria-controls',detail.id);btn.setAttribute('aria-expanded','false');
  const close=()=>{
   area.querySelector('video')?.pause();detail.hidden=true;btn.textContent='Xem chi tiết →';btn.setAttribute('aria-expanded','false');open=null;
  };
  tr.onclick=()=>{
   if(!detail.hidden){close();return}
   open?.();if(!area.childElementCount)area.append(run(r,i));
   detail.hidden=false;btn.textContent='Thu gọn ↑';btn.setAttribute('aria-expanded','true');open=close;
  };
 });
 board.append(table);
 if(!records.length)board.append(make('p','hint','Chưa có thành tích tại vị trí này.'));
 board.append(make('p','hint','Mỗi người giữ một lượt tốt nhất. Vũ khí nặng hơn xếp trên. Nếu cùng tốc độ cơ bản, người rời đất chậm hơn xếp trên.'));
 return board;
}
function render(){
 urlsLive.forEach(u=>URL.revokeObjectURL(u));urlsLive=[];
 const root=el('records'),nav=el('maps');root.replaceChildren();nav.replaceChildren();
 const [kind,key,id]=location.hash.slice(1).split('/');
 const sites=catalog.filter(s=>s.active);
 const groups=new Map();
 for(const s of sites){if(!groups.has(s.map))groups.set(s.map,[]);groups.get(s.map).push(s)}
 const map=key==='dust-2'?31:+key,options=groups.get(map);
 const list=make('div','board');
 if(!options){
  list.append(heading('Bản đồ',groups.size+' map · '+sites.length+' vị trí'));
  for(const group of groups.values()){
   const s=group[0];list.append(listRow(s.mapname,mapRoute(s),[...new Set(group.map(modeName))].join(' · '),group.length+' vị trí'));
  }
  if(!sites.length)list.append(make('p','hint','Chưa có vị trí được công bố.'));
  root.append(list);return;
 }
 nav.append(link('← Bản đồ','#maps',false),make('span','','/'));
 const s=options.find(x=>id===x.sid);
 if(!s){
  nav.append(make('b','',options[0].mapname));
  list.append(heading('Vị trí nhảy',options.length+' vị trí'));
  for(const t of options)list.append(listRow(t.title,route(t),'Chiều cao '+fmt(t.bz-t.az)+' u · XY mẫu '+fmt(Math.hypot(t.ax-t.bx,t.ay-t.by))+' u',modeName(t)));
  root.append(list);return;
 }
 nav.append(link(s.mapname,mapRoute(s),false),make('span','','/'),make('b','',s.title));
 if(!selected)return s;
 const spot=make('div','spot'),info=make('div'),img=make('img');
 info.append(make('small','',modeName(s)),make('h2','',s.title),make('p','',s.sid===legacy?'Từ mặt thùng thấp lên chồng thùng cao cạnh cửa sổ vòm.':'Chiều cao '+fmt(s.bz-s.az)+' u · Hướng A → B'));
 img.src=s.photo;img.alt='Vị trí nhảy '+s.title;
 const zoom=make('button','thumb');zoom.append(img);
 zoom.onclick=()=>{
  const modal=make('dialog'),close=make('button','btn','Đóng ×');
  modal.append(close,img.cloneNode());close.onclick=()=>modal.close();modal.onclose=()=>modal.remove();document.body.append(modal);modal.showModal();
 };
 spot.append(info,zoom);root.append(spot,ranking());
}
async function reload(){
 const gen=++generation;
 el('feedback').textContent='Đang tải kết quả…';
 try{
  const [list,rights]=await Promise.all([rpc('ej_catalog',{},session),session?rpc('ej_access',{},session):null]);
  if(gen!==generation)return;
  if(rights){owner=rights.owner===true;mine=rights.mine}
  catalog=list;manage();selected=null;records=[];
  const s=render();
  if(location.hash==='#editor'){el('owner').open=true;el('owner').scrollIntoView()}
  if(!s){el('feedback').textContent='';return}
  const [data,pic]=await Promise.all([rpc('ej_ranks',{sid:s.sid}),s.picture?rpc('ej_photo',{sid:s.sid}).catch(()=>null):null]);
  if(gen!==generation)return;
  s.photo=s.sid===legacy?dust2.photo:pic?'data:image/jpeg;base64,'+pic:diagram(s);
  selected=s;records=data.filter(validRank).map(r=>({...r,photo:s.photo}));
  el('feedback').textContent='';render();
 }catch{if(gen===generation)el('feedback').textContent='Không tải được BXH. Kiểm tra kết nối hoặc đăng nhập lại.'}
}
el('editLink').onclick=()=>{el('owner').open=true;el('owner').scrollIntoView()};
function manage(){
 if(session && el('local').parentElement!==el('source'))el('source').prepend(el('local'));
 if(!session && el('local').parentElement===el('source'))el('owner').after(el('local'));
 if(session)el('local').open=true;
 el('studio').hidden=!session;el('manage').replaceChildren();
 if(!session)return;
 el('myTitle').textContent=owner?'Quản lý vị trí · Owner':'Vị trí của tôi';
 for(const s of catalog.filter(x=>x.sid!==legacy&&(owner||mine.includes(x.sid)))){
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
  const actions=make('section'),rename=make('button','','Chỉnh sửa'),measure=make('button','','Đo lại');
  rename.type='button';if(s.active)actions.append(rename,measure);if(owner)actions.append(b);
  measure.onclick=()=>{
   editing=s;el('cancelEdit').hidden=false;el('newTitle').textContent='Đo lại · '+s.title;
   el('local').open=true;el('draft').reset();rows=[];clearPreview();el('jump').replaceChildren();showConfig();el('newTitle').scrollIntoView();
  };
  rename.onclick=()=>{
   const form=make('form'),label=make('label','',s.mapname+' · Tên vị trí');
   const tech=make('select'),photo=make('input'),removePic=make('input');
   tech.add(new Option('Long Jump','LJ'));tech.add(new Option('SBJ','SBJ'));tech.value=s.mode;
   photo.type='file';photo.accept='image/jpeg,image/png,image/webp';removePic.type='checkbox';
   const field=(title,input)=>{const l=make('label','',title);l.append(input);form.append(l);return input};
   form.append(label);field('Kỹ thuật',tech);
   const radii=['ra','rb'].map((k,i)=>{const n=make('input');n.type='number';n.min=5;n.max=80;n.required=true;n.value=s[k];return field('Bán kính '+(i?'B':'A')+' (u)',n)});
   field('Thay ảnh (tùy chọn)',photo);if(s.picture)field('Gỡ ảnh minh họa',removePic);
   const input=make('input'),save=make('button','','Lưu tên'),cancel=make('button','','Hủy');
   input.value=s.title;input.required=true;input.maxLength=70;cancel.type='button';
   input.oninput=()=>input.setCustomValidity('');
   cancel.onclick=()=>{row.replaceChildren(a,actions);rename.focus()};
   form.onkeydown=e=>{if(e.key==='Escape')cancel.click()};
   form.onsubmit=async e=>{
    e.preventDefault();
    const title=input.value.trim();
    if(!title){input.setCustomValidity('Nhập tên vị trí.');input.reportValidity();return}
    const cfg={sid:s.sid,title,mode:tech.value,ra:+radii[0].value,rb:+radii[1].value};
    if((cfg.mode!==s.mode||cfg.ra!==s.ra||cfg.rb!==s.rb)&&!confirm('Thay đổi điều kiện cho lượt mới? Các thành tích đã đăng vẫn được giữ.'))return;
    save.disabled=cancel.disabled=input.disabled=true;
    try{
     const pic=photo.files[0]?await jpeg(photo.files[0]):removePic.checked?'':null;
     await rpc('ej_edit',{cfg,pic},session);
     el('authmsg').textContent='Đã lưu “'+title+'”.';
     await reload();
    }catch{
     save.disabled=cancel.disabled=input.disabled=false;
     el('authmsg').textContent='Chưa lưu được. Kiểm tra vùng trùng, ảnh hoặc phiên đăng nhập.';
    }
   };
   label.append(input);form.append(save,cancel);form.style.width='100%';
   row.replaceChildren(form);input.select();
  };
  row.append(a,actions);el('manage').append(row);
 }
 showConfig(false);
}
function sampleLabel(r){return 'Tệp '+r.source+' · '+r.start_s+' s · XY '+r.xy+' u · ΔZ '+r.dz+' u'}
function heightError(t,s,p){
 return Math.abs(t[p+'z']-s[p+'z']-(s['k'+p+'x']||0)*(t[p+'x']-s[p+'x'])-(s['k'+p+'y']||0)*(t[p+'y']-s[p+'y']));
}
function fitSlope(s,points,p){
 let xx=0,xy=0,yy=0,xz=0,yz=0;
 for(const t of points){
  const x=t[p+'x']-s[p+'x'],y=t[p+'y']-s[p+'y'],z=t[p+'z']-s[p+'z'];
  xx+=x*x;xy+=x*y;yy+=y*y;xz+=x*z;yz+=y*z;
 }
 const det=xx*yy-xy*xy;
 if(!(det>25*(xx+yy)))return false;
 const kx=(yy*xz-xy*yz)/det,ky=(xx*yz-xy*xz)/det;
 if(!(Math.max(Math.abs(kx),Math.abs(ky))<=2))return false;
 s['k'+p+'x']=+kx.toFixed(6);s['k'+p+'y']=+ky.toFixed(6);
 return true;
}
const inZone=(t,s,p)=>Math.hypot(t[p+'x']-s[p+'x'],t[p+'y']-s[p+'y'])<=s['r'+p]&&heightError(t,s,p)<=3;
const span=(s,p)=>s['r'+p]*Math.hypot(s['k'+p+'x']||0,s['k'+p+'y']||0);
function config(){
 const r=rows[el('jump').value];if(!r)return;
 const s={map:scene(r),mapname:el('mapname').value.trim(),title:el('title').value.trim(),mode:el('tech').value,ra:+el('ra').value,rb:+el('rb').value,ms:+r.duration_ms};
 for(const k of ['ax','ay','az','bx','by','bz'])if(!r[k]?.trim()||!Number.isFinite(s[k]=+r[k]))return;
 if(!Number.isInteger(s.map)||s.map<2||!(s.ms>=120&&s.ms<=2500)||+r.boost!==0||!(+r.ratio>0)||!(r.cap>=500&&r.cap<=825)||r.max_speed>r.cap+3||!(r.path_xy<=r.xy*1.15&&r.path_xy<=r.cap*s.ms/1000+6))return;
 const terrain=el('terrain').value;
 if(terrain){
  const points=Array.from(el('samples').querySelectorAll('input:checked'),c=>rows[c.value]);
  if(!catalog.some(t=>'kax' in t)){el('fit').textContent='Máy chủ chưa sẵn sàng. Hãy cập nhật BXH trước khi lưu mặt dốc.';return}
  if(points.length<2){el('fit').textContent='Cần thêm '+(2-points.length)+' nhịp mẫu.';return}
  for(const p of terrain)if(!fitSlope(s,points,p)){el('fit').textContent='Mẫu tại '+p.toUpperCase()+' chưa đủ phân tán hoặc khác mặt. Thử thêm một điểm lệch sang bên.';return}
  if(points.some(t=>!inZone(t,s,'a')||!inZone(t,s,'b'))){el('fit').textContent='Có mẫu ngoài bán kính hoặc lệch mặt quá 3 u. Kiểm tra lại vùng A, B và các nhịp đã chọn.';return}
  el('fit').textContent=Array.from(terrain,p=>'Dốc '+p.toUpperCase()+' · X '+s['k'+p+'x']+' · Y '+s['k'+p+'y']).join(' / ');
 }
 return s;
}
function overlaps(t,s){
 return (!editing||t.sid!==editing.sid)&&t.active&&t.map===s.map&&['a','b'].every(p=>Math.abs(t[p+'z']-s[p+'z'])<=6+span(t,p)+span(s,p))&&Math.hypot(t.ax-s.ax,t.ay-s.ay)<=t.ra+s.ra&&Math.hypot(t.bx-s.bx,t.by-s.by)<=t.rb+s.rb;
}
function showConfig(reset=true){
 const r=rows[el('jump').value];
 el('create').hidden=!r;el('save').disabled=true;
 if(!r)return;
 if(reset||!el('mapname').value){
  el('terrain').value='';el('samples').replaceChildren();
  rows.forEach((t,i)=>{
   if(t===r||scene(t)!==scene(r)||+t.boost!==0||!(+t.ratio>0)||Math.abs(t.duration_ms-r.duration_ms)>60||t.path_xy>t.xy*1.15||t.path_xy>t.cap*t.duration_ms/1000+6)return;
   const da=Math.hypot(t.ax-r.ax,t.ay-r.ay),db=Math.hypot(t.bx-r.bx,t.by-r.by);
   if(!(da<=80&&db<=80))return;
   const label=make('label','row'),box=make('input');box.type='checkbox';box.value=i;
   label.append(box,sampleLabel(t)+' · Lệch A '+Math.ceil(da)+' u, B '+Math.ceil(db)+' u');el('samples').append(label);
  });
  el('mapname').value=mapName(scene(r));el('mapname').readOnly=catalog.some(s=>s.map===scene(r));
  el('title').value='Vị trí '+(1+catalog.filter(s=>s.map===scene(r)).length);
  el('tech').value=['LJ','SBJ'].includes(r.selected_mode)?r.selected_mode:r.v0<r.cap-8?'LJ':'SBJ';
  if(editing){el('title').value=editing.title;el('tech').value=editing.mode;el('ra').value=editing.ra;el('rb').value=editing.rb;el('terrain').value=(editing.kax||editing.kay?'a':'')+(editing.kbx||editing.kby?'b':'')}
 }
 el('calibration').hidden=!el('terrain').value;el('fit').textContent='';
 const s=config();el('plot').hidden=!s;el('radii').textContent='';
 const msg=el('check');
 if(!s){msg.textContent=el('fit').textContent?'':'Nhịp thiếu dữ liệu, có tăng tốc ngoài giới hạn hoặc quỹ đạo quá cong. Chọn nhịp khác.';return}
 el('plot').src=diagram(s);el('radii').textContent='A ±'+s.ra+' u · B ±'+s.rb+' u · Chiều cao mỗi đầu ±3 u';
 const dup=catalog.find(t=>overlaps(t,s));
 if(dup){msg.textContent='Trùng vùng nhận diện với “'+dup.title+'”.';return}
 if(r.xy<=s.ra+s.rb){msg.textContent='Hai vùng chạm nhau. Hãy giảm bán kính.';return}
 const n=rows.filter(t=>scene(t)===s.map&&inZone(t,s,'a')&&inZone(t,s,'b')&&Math.abs(t.duration_ms-s.ms)<=60).length;
 msg.textContent=n+' / '+rows.length+' nhịp khớp vùng và thời gian '+s.ms+' ±60 ms. Kiểm tra kỹ thuật và chiều nhảy trước khi đăng.';
 el('save').disabled=false;
}
el('jump').onchange=()=>{showConfig();if(el('clip').files.length)el('draft').requestSubmit()};
el('csv').addEventListener('change',()=>{el('photo').value='';el('clip').value='';clearPreview()});
el('create').oninput=()=>showConfig(false);
async function jpeg(f){
   if(f.size>15000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error();
   const img=await createImageBitmap(f),canvas=document.createElement('canvas'),k=Math.min(1,768/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*k));canvas.height=Math.max(1,Math.round(img.height*k));
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
   return canvas.toDataURL('image/jpeg',.76).split(',')[1];
}
el('cancelEdit').onclick=()=>{
 editing=null;el('newTitle').textContent='Thêm vị trí từ nhịp mẫu';el('cancelEdit').hidden=true;
 el('create').reset();el('draft').reset();el('jump').replaceChildren();rows=[];clearPreview();showConfig();
};
el('create').onsubmit=async e=>{
 e.preventDefault();const s=config();if(!s||!session||el('save').disabled)return;
 const f=el('photo').files[0];
 if(!confirm((editing?'Đo lại “'+editing.title+'” và giữ nguyên các thành tích hiện có cho ':'Công khai ')+s.title+' · '+s.mapname+' · '+s.mode+(f?' và ảnh đã chọn':'')+'?'))return;
 if(editing)Object.assign(s,{sid:editing.sid,kax:s.kax||0,kay:s.kay||0,kbx:s.kbx||0,kby:s.kby||0});
 el('save').disabled=true;
 try{
  const sid=await rpc('ej_edit',{cfg:s,pic:f?await jpeg(f):null},session);
  el('cancelEdit').click();el('authmsg').textContent='Đã lưu vị trí. Tiện ích cập nhật trong vòng một phút.';
  const next=route({...s,sid});if(location.hash===next)await reload();else location.hash=next;el('maps').scrollIntoView();
 }catch{el('save').disabled=false;el('check').textContent='Không đăng được. Kiểm tra ảnh, quyền chỉnh sửa và vị trí trùng rồi thử lại.'}
};
window.addEventListener('hashchange',reload);reload();
try{const token=localStorage.getItem(refreshKey);if(token)renew(token,true,++authVersion)}catch{}
