/* Hair History · js/app.js · v5
   Conexión a Supabase: URL y clave PÚBLICA (publishable). Los datos los protegen
   las reglas RLS de sql/03_politicas.sql. Nunca pongas aquí la clave secret / service_role. */
const APP_V='6';
const SUPABASE_URL='https://xcvligitjxbwhustcerh.supabase.co';
const SUPABASE_KEY='sb_publishable_j20njjuw30VPtOLPZBim3w_UojtqR4x';
const BUCKET='hairhistory-fotos';
const SB=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
// Fechas en hora LOCAL (no UTC): así una visita de las 8 pm no cae en el día siguiente.
const ld=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const d=n=>{const t=new Date();t.setDate(t.getDate()-n);return ld(t)},today=()=>d(0);
const fmt=s=>s?new Date(s+'T12:00').toLocaleDateString('es-MX',{month:'short',day:'numeric',year:'numeric'}):'—';
const ago=dt=>{const n=Math.round((new Date(today()+'T12:00')-new Date(dt+'T12:00'))/864e5);return n<1?'Hoy':n<14?'Hace '+n+' días':n<70?'Hace '+Math.round(n/7)+' semanas':'Hace '+Math.round(n/30)+' meses'};

const MK=(c='')=>`<span class="mk ${c}"><svg viewBox="0 0 64 64"><rect width="64" height="64" rx="18" style="fill:var(--ro)"/><path d="M21 15v34M43 15v34" style="stroke:var(--on)" stroke-width="5.5" stroke-linecap="round"/><path d="M21 33c7-9 15 9 22 0" style="stroke:var(--on)" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="49" cy="14" r="3" style="fill:var(--on)" opacity=".8"/></svg></span>`;
$('#ld').innerHTML=MK('big')+'<div class="logo" style="margin-top:14px;font-size:26px">Hair History</div><div class="spin"></div><small>Cargando…</small>';
const busy=(on,m)=>{const l=$('#ld');if(m)l.querySelector('small').textContent=m;l.classList.toggle('on',!!on)};
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',3200)}
function zoom(s,c){$('#lbi').src=s;$('#lbc').textContent=c||'';$('#lb').style.display='flex'}

/* ---------- Datos de ejemplo (solo para la zona de pruebas de la administradora) ---------- */
function seed2(){const L=seed();L.forEach((c,i)=>{vs(c)[0].ret=[8,2,4,4,6,6,12,8][i]});return L}
const skins=['#f1d5bd','#e8c3a3','#d9a982','#c58f69'];
function ph(st,col,i=0){const sk=skins[i%4],bg=['#efe4da','#e9e0d8','#f3e9e4','#e4dad2'][i%4];
const back={long:'M56 104Q52 36 100 34Q148 36 144 104L156 218H44Z',wavy:'M54 104Q50 36 100 34Q150 36 146 104Q160 150 148 170Q158 196 150 218H50Q42 196 52 170Q40 150 54 104Z',bob:'M54 108Q50 36 100 34Q150 36 146 108L150 158Q100 172 50 158Z',pixie:'M62 96Q60 40 100 38Q140 40 138 96Q130 70 100 68Q70 70 62 96Z',curly:'M48 100Q40 30 100 28Q160 30 152 100Q168 140 150 160Q140 130 100 128Q60 130 50 160Q32 140 48 100Z'}[st]||'';
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240"><rect width="200" height="240" fill="${bg}"/><ellipse cx="100" cy="252" rx="72" ry="54" fill="#fff" opacity=".85"/><rect x="88" y="140" width="24" height="40" fill="${sk}"/><path d="${back}" fill="${col}"/><ellipse cx="100" cy="108" rx="36" ry="46" fill="${sk}"/><path d="M64 96Q76 58 100 60Q126 58 136 96Q118 76 100 76Q80 76 64 96Z" fill="${col}"/><circle cx="87" cy="108" r="2.5" fill="#3a2a25"/><circle cx="113" cy="108" r="2.5" fill="#3a2a25"/><path d="M92 128Q100 134 108 128" stroke="#b5675f" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
return 'data:image/svg+xml,'+encodeURIComponent(svg)}
const V=(n,svc,o,a,b,i)=>({id:uid(),dt:d(n),svc,...o,before:ph(a[0],a[1],i),after:ph(b[0],b[1],i),extra:[]});
const H=(type,natural,current,length,texture,condition,scalp,considerations)=>({type,natural,current,length,texture,condition,scalp,considerations});
const P=(styles,colors,likes,dislikes,allergies,instructions)=>({styles,colors,likes,dislikes,allergies,instructions});
function seed(){const mk=(id,name,phone,reg,i,st,col,hair,pref,notes,visits)=>({id,name,phone,email:'',bday:'',reg:d(reg),notes,hair,pref,avatar:ph(st,col,i),visits});
return[
mk('c1','Mariana López','+52 442 123 4567',400,0,'wavy','#9b6a45',H('Ondulado','Castaño oscuro','Castaño oscuro con balayage caramelo','Medio','Fino, densidad media','Algo reseco','Sensible','Evitar plancha arriba de 180°C'),P('Capas largas suaves que enmarquen el rostro','Tonos naturales y cálidos','Olaplex No.3, aceite Kérastase','Sulfatos, perfumes fuertes','Cuero cabelludo sensible: prueba de alergia antes de teñir','Nada de capas cortas. Dejar el largo debajo del hombro.'),'Trae fotos de referencia. Le gusta un ambiente tranquilo.',[
V(150,'Corte + hidratación',{cut:'Capas largas',len:'Medio',cutNote:'Las capas empiezan a la barbilla, nada más corto',treat:'Hidratación profunda',tBrand:'Kérastase',tProd:'Nutritive Masque Intense',prods:'Shampoo Bain Satin, aceite Elixir Ultime',next:'Platicar de añadir calidez'},['wavy','#3b2a22'],['wavy','#3b2a22'],0),
V(75,'Balayage',{color:'Balayage',brand:'Wella',formula:'Blondor 7% + Illumina 6/35',dev:'20 vol',proc:'35 min',treat:'Reparación de enlaces',tProd:'Olaplex No.1 + No.2',next:'Refrescar con matiz en 8 semanas'},['wavy','#3b2a22'],['wavy','#8a5a3c'],0),
V(9,'Matiz + despuntado',{cut:'Despuntado',len:'Medio',color:'Matiz / gloss',brand:'Redken',formula:'Shades EQ 07NB + 07GB 1:1',dev:'Sin oxidante',proc:'20 min',next:'Retoque de balayage en 10 semanas'},['wavy','#8a5a3c'],['wavy','#9b6a45'],0)]),
mk('c2','Sofía Ramírez','+52 442 555 0142',300,1,'bob','#b4562e',H('Lacio','Negro','Cobrizo','Corto','Grueso','Sano','Normal','Decolorar antes para lograr el cobrizo'),P('Bob recto a la barbilla','Cobrizo, caoba','Redken Acidic Bonding','Ceras pesadas','Ninguna','Línea siempre recta, sin capas.'),'Trabaja cerca, prefiere citas temprano.',[
V(120,'Corte + tinte',{cut:'Bob recto',len:'Corto',color:'Color completo',brand:'Schwarzkopf',formula:'Igora 7-77 + 8-77',dev:'30 vol',proc:'40 min'},['straight','#1d1714'],['bob','#b4562e'],1),
V(60,'Retoque de raíz',{color:'Raíz',brand:'Schwarzkopf',formula:'Igora 7-77',dev:'20 vol',proc:'35 min'},['bob','#b4562e'],['bob','#b4562e'],1),
V(14,'Corte + matiz',{cut:'Bob recto refrescado',len:'Corto',color:'Matiz / gloss',brand:'Redken',formula:'Shades EQ 07CC',dev:'Sin oxidante',proc:'15 min',next:'¿Probar cobrizo rojizo para otoño?'},['bob','#a4502c'],['bob','#b4562e'],1)]),
mk('c3','Camila Herrera','+52 442 889 3321',220,2,'curly','#4a3027',H('Rizado (3B)','Castaño oscuro','Castaño oscuro','Medio','Denso, rizo cerrado','Reseco','Descamación leve','Cortar en seco, rizo por rizo'),P('Rizos definidos, forma redondeada','Natural','Gel Cantu, Ouidad','Silicones, cepillos','Ninguna','No cepillar después de peinar. Difusor con calor bajo.'),'',[
V(100,'Corte para rizos',{cut:'Forma redondeada',len:'Medio',cutNote:'Corte en seco',treat:'Mascarilla de proteína',tBrand:'Ouidad',tProd:'Advanced Climate Control'},['curly','#4a3027'],['curly','#4a3027'],2),
V(21,'Tratamiento profundo',{treat:'Hidratación',tBrand:'Redken',tProd:'Extreme Mask',prods:'Mascarilla semanal en casa',next:'Revisar resequedad'},['curly','#4a3027'],['curly','#4a3027'],2)]),
mk('c4','Valeria Soto','+52 442 301 7788',180,3,'long','#e4cfa3',H('Lacio','Castaño claro','Rubio frío','Largo','Fino, poca densidad','Frágil','Normal','Reparar enlaces en cada visita'),P('Largo, un solo largo, suave','Rubios fríos, cenizas','Olaplex, shampoo violeta','Tonos amarillos','Ninguna','Matizar cada 6 semanas.'),'Tiene una boda en marzo.',[
V(110,'Luces completas',{color:'Luces / mechas',brand:'Wella',formula:'Blondor + Color Charm T14 1:2',dev:'20 vol',proc:'45 min',treat:'Reparación de enlaces',tProd:'Olaplex No.1'},['long','#7a5c43'],['long','#e4cfa3'],3),
V(30,'Matiz + despuntado',{cut:'Despuntado 2 cm',len:'Largo',color:'Matiz / gloss',brand:'Wella',formula:'T18 + T14 1:1',dev:'Sin oxidante',proc:'20 min',next:'Planear el color para la boda'},['long','#d8c196'],['long','#e4cfa3'],3)]),
mk('c5','Daniela Cruz','+52 442 410 9090',80,0,'long','#7b4b33',H('Ondulado','Castaño','Castaño con luces naturales','Largo','Medio','Sano','Normal',''),P('Capas largas, fleco cortina','Castaño, miel','Moroccanoil','—','Látex','Retocar el fleco en cada visita.'),'',[
V(70,'Corte + luces',{cut:'Capas largas',len:'Largo',cutNote:'Fleco cortina',color:'Luces / mechas',brand:'Redken',formula:'Flash Lift + 9GB',dev:'20 vol',proc:'30 min'},['long','#5a3a2a'],['long','#7b4b33'],0),
V(2,'Fleco + secado',{cut:'Retoque de fleco',len:'Largo',prods:'Spray de brillo'},['long','#7b4b33'],['long','#7b4b33'],0)]),
mk('c6','Renata Aguilar','+52 442 677 2210',45,1,'pixie','#2b2220',H('Lacio','Negro','Negro','Corto','Fino','Sano','Grasoso','Corte práctico'),P('Pixie con textura arriba','Negro natural','Pasta texturizante Davines','—','Ninguna','Máquina del 2 a los lados.'),'',[
V(40,'Corte pixie',{cut:'Pixie texturizado',len:'Corto',cutNote:'Máquina del 2 a los lados, tijera arriba'},['bob','#2b2220'],['pixie','#2b2220'],1),
V(5,'Mantenimiento pixie',{cut:'Pixie refrescado',len:'Corto'},['pixie','#2b2220'],['pixie','#2b2220'],1)]),
mk('c7','Lucía Navarro','+52 442 118 6603',20,2,'long','#6b4a38',H('Ondulado con frizz','Castaño','Castaño','Largo','Grueso, con frizz','Con frizz','Normal','La keratina dura unos 4 meses'),P('Liso y suave','Castaño natural','Brazilian Blowout','—','Sensible al formol','Ventilar el área. Solo alaciados sin formol.'),'',[
V(18,'Alaciado de keratina',{treat:'Keratina',tBrand:'Cadiveu',tProd:'Brasil Cacau',prods:'Shampoo sin sal, mascarilla',next:'No lavar durante 72 horas'},['wavy','#6b4a38'],['long','#6b4a38'],2)]),
mk('c8','Paola Mendoza','+52 442 902 4471',8,3,'bob','#8d8a88',H('Lacio','Castaño oscuro','Canas mezcladas con castaño','Medio','Medio','Sano','Normal','Mezclar las canas, no cubrir del todo'),P('Bob suave a la barbilla','Natural, plateado','Davines Alchemic Silver','Amoniaco fuerte','Ninguna','Dejar el plateado natural; no cubrir al 100%.'),'',[
V(7,'Cobertura de canas + corte',{cut:'Bob suave',len:'A la barbilla',color:'Cobertura de canas',brand:'Schwarzkopf',formula:'Igora Vibrance 5-0 + 6-1',dev:'Demi 1.9%',proc:'25 min'},['bob','#4a3b33'],['bob','#8d8a88'],3)])]}

/* ---------- Estado ---------- */
const PK='hairhistory_prefs';
const prefs=(()=>{try{return {showPrice:true,tip:true,...JSON.parse(localStorage.getItem(PK))}}catch(e){return {showPrice:true,tip:true}}})();
const savePrefs=()=>{try{localStorage.setItem(PK,JSON.stringify(prefs))}catch(e){}};
let S={me:null,salon:{id:'',nombre:'Hair History'},team:[],equipo:[],clients:[]};
let tab='profile',q='',sortBy='az',flt='all',dp=null,draft={},dAv='',lastLoad=0;

/* ---------- Equipo y permisos (la base de datos es la que manda; esto solo ajusta la pantalla) ---------- */
const isAdmin=()=>!!S.me&&S.me.rol==='admin';
const tm=id=>S.team.find(x=>x.user_id===id);
const vName=v=>(tm(v.stylistId)||{}).nombre||v.stylist||'Estilista';
const cBy=c=>(tm(c.creadoPor)||{}).nombre||c.creadoPorNombre||'';
const canEditVisit=v=>isAdmin()||v.stylistId===S.me.id;
const canDelClient=c=>isAdmin()||(c.creadoPor===S.me.id&&c.visits.every(v=>v.stylistId===S.me.id));

/* ---------- Utilidades de pantalla ---------- */
const vs=c=>[...c.visits].sort((a,b)=>b.dt.localeCompare(a.dt)),last=c=>vs(c)[0],lastOf=(c,k)=>vs(c).find(v=>v[k]);
const ini=n=>String(n||'?').trim().split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();
const av=(c,s=48)=>c.avatar?`<img class="av" style="width:${s}px;height:${s}px" src="${c.avatar}" alt="">`:`<div class="av" style="width:${s}px;height:${s}px">${esc(ini(c.name))}</div>`;
const rows=o=>Object.entries(o).filter(([k,v])=>v).map(([k,v])=>`<div class="row"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
const tags=s=>String(s||'').split(/[,;]/).map(x=>x.trim()).filter(Boolean).map(x=>`<span class="tag">${esc(x)}</span>`).join('');
const dueDate=c=>{const l=last(c);if(!l||!l.ret)return '';const t=new Date(l.dt+'T12:00');t.setDate(t.getDate()+l.ret*7);return ld(t)};
const dueTxt=c=>{const x=dueDate(c);return x?`<small style="display:block;margin-top:6px;color:${x<today()?'var(--dg)':'var(--gr)'}">${x<today()?'Atrasado desde ':'Volver cerca del '}${fmt(x)}</small>`:''};
const dueList=()=>{const L=S.clients.map(c=>[c,dueDate(c)]).filter(x=>x[1]&&x[1]<=d(-14)).sort((a,b)=>a[1].localeCompare(b[1])).slice(0,4);return L.length?'<h2>Por regresar</h2>'+L.map(([c,x])=>`<a class="li" href="#/client/${c.id}">${av(c)}<div><b>${esc(c.name)}</b><small>${x<today()?'Atrasado desde ':'Toca el '}${fmt(x)}</small></div><span class="mu">›</span></a>`).join(''):''};

/* ---------- Fotos (Supabase Storage, bucket privado) ---------- */
const phs=v=>[v.before,v.after,...(v.extra||[])].filter(x=>x&&x.startsWith('sb:'));
async function rmPhotos(l){const p=[...new Set(l)].flatMap(x=>[x.slice(3)+'.jpg',x.slice(3)+'_t.jpg']);
  for(let i=0;i<p.length;i+=100){const {error}=await SB.storage.from(BUCKET).remove(p.slice(i,i+100));if(error)throw error}}
const urls={};let urlT=Date.now();
const PU=s=>s&&s.startsWith('sb:')?(urls[s.slice(3)+'_t.jpg']||''):s;
async function sign(list){if(Date.now()-urlT>3e6){for(const k in urls)delete urls[k];urlT=Date.now()}
  const need=[...new Set(list)].filter(x=>x&&x.startsWith('sb:')).map(x=>x.slice(3)+'_t.jpg').filter(k=>!urls[k]);if(!need.length)return;
  const {data}=await SB.storage.from(BUCKET).createSignedUrls(need,3600);(data||[]).forEach(x=>{if(x.signedUrl)urls[x.path]=x.signedUrl})}
async function zp(el){const s=el.dataset.s;if(!s||!s.startsWith('sb:'))return zoom(el.src,el.alt);const {data}=await SB.storage.from(BUCKET).createSignedUrl(s.slice(3)+'.jpg',600);zoom(data?data.signedUrl:el.src,el.alt)}
async function up(du){const id=S.me.salonId+'/'+uid();
  const full=await (await fetch(du)).blob(),th=await (await fetch(await rs(du,480,.7))).blob();
  for(const [k,b] of [['.jpg',full],['_t.jpg',th]]){const {error}=await SB.storage.from(BUCKET).upload(id+k,b,{contentType:'image/jpeg'});if(error)throw error}
  return 'sb:'+id}
const upd=s=>s&&s.startsWith('data:image/jpeg')?up(s):s;

/* ---------- Datos (Supabase) ---------- */
async function fetchAll(table,cols){let out=[],from=0;const size=1000;
  for(;;){const {data,error}=await SB.from(table).select(cols).order('id').range(from,from+size-1);if(error)throw error;out=out.concat(data||[]);if(!data||data.length<size)break;from+=size}return out}
async function loadTeam(){const {data,error}=await SB.from('hairhistory_staff').select('user_id,nombre,rol,activo').order('creado_en');if(error)throw error;S.team=data||[]}
async function loadEquipo(){const {data,error}=await SB.rpc('hairhistory_equipo');if(error)throw error;S.equipo=data||[]}
async function loadData(){
  const [cl,vi]=await Promise.all([fetchAll('hairhistory_clientes','id,datos,creado_por,creado_por_nombre,creado_en'),fetchAll('hairhistory_visitas','id,cliente_id,estilista_id,estilista_nombre,fecha,datos')]);
  const by={};
  cl.forEach(r=>{by[r.id]={...r.datos,id:r.id,creadoPor:r.creado_por,creadoPorNombre:r.creado_por_nombre,reg:(r.datos&&r.datos.reg)||String(r.creado_en).slice(0,10),visits:[]}});
  vi.forEach(r=>{const c=by[r.cliente_id];if(c)c.visits.push({...r.datos,id:r.id,dt:r.fecha,stylistId:r.estilista_id,stylist:r.estilista_nombre})});
  S.clients=Object.values(by);lastLoad=Date.now()}
const cData=c=>{const {id,visits,creadoPor,creadoPorNombre,...rest}=c;return rest};
const vData=v=>{const {id,dt,stylist,stylistId,...rest}=v;return rest};
async function saveClient(c,isNew){
  if(isNew){const {error}=await SB.from('hairhistory_clientes').insert({id:c.id,datos:cData(c)});if(error)throw error;c.creadoPor=S.me.id;c.creadoPorNombre=S.me.nombre}
  else{const {data,error}=await SB.from('hairhistory_clientes').update({datos:cData(c)}).eq('id',c.id).select('id');if(error)throw error;if(!data||!data.length)throw new Error('No tienes permiso para editar a este cliente')}}
async function saveVisit(c,v,isNew){
  if(isNew){const {error}=await SB.from('hairhistory_visitas').insert({id:v.id,cliente_id:c.id,fecha:v.dt,datos:vData(v)});if(error)throw error}
  else{const {data,error}=await SB.from('hairhistory_visitas').update({fecha:v.dt,datos:vData(v)}).eq('id',v.id).select('id');if(error)throw error;if(!data||!data.length)throw new Error('Solo quien atendió esta visita, o la administradora, puede editarla')}}

async function delClient(id){const c=S.clients.find(x=>x.id===id),n=c.visits.flatMap(phs).length;
  if(!canDelClient(c)){toast('Para eliminar a este cliente, pídeselo a la administradora');return}
  if(!confirm(`¿Eliminar a ${c.name}? Se borrarán para siempre ${c.visits.length} visita(s) y ${n} foto(s). No se puede deshacer.`))return;
  busy(1,'Eliminando cliente…');
  try{const {data,error}=await SB.from('hairhistory_clientes').delete().eq('id',id).select('id');if(error)throw error;
    if(!data||!data.length)throw new Error('No tienes permiso para eliminar a este cliente');
    S.clients=S.clients.filter(x=>x.id!==id);let warn='';
    try{await rmPhotos(c.visits.flatMap(phs))}catch(e){warn=' (algunas fotos no se pudieron borrar del almacenamiento)'}
    busy(0);toast('Cliente eliminado'+warn);location.hash='#/clients'}
  catch(e){busy(0);toast('No se pudo eliminar: '+e.message)}}
async function delVisit(cid,vid){const c=S.clients.find(x=>x.id===cid),v=c.visits.find(x=>x.id===vid);
  if(!canEditVisit(v)){toast('Solo quien atendió esta visita, o la administradora, puede eliminarla');return}
  if(!confirm('¿Eliminar esta visita y sus fotos? No se puede deshacer.'))return;
  busy(1,'Eliminando visita…');
  try{const {data,error}=await SB.from('hairhistory_visitas').delete().eq('id',vid).select('id');if(error)throw error;
    if(!data||!data.length)throw new Error('No tienes permiso para eliminar esta visita');
    c.visits=c.visits.filter(x=>x.id!==vid);let warn='';
    try{await rmPhotos(phs(v))}catch(e){warn=' (algunas fotos no se pudieron borrar del almacenamiento)'}
    busy(0);toast('Visita eliminada'+warn);tab='history';location.hash='#/client/'+cid}
  catch(e){busy(0);toast('No se pudo eliminar: '+e.message)}}

/* ---------- Pantallas ---------- */
let CUR='',lastC='';
const isDesk=()=>matchMedia('(min-width:1024px)').matches;
const hd=(h,c='')=>`<header class="sticky ${c}">${h}</header>`;
const algTxt=p=>{const a=String((p&&p.allergies)||'').trim();return /^(none|ninguna( conocida)?|—|-)?$/i.test(a)?'':a};

/* ---------- Borradores (IndexedDB): lo que escribes no se pierde si sales de la app ---------- */
const IDB=(()=>{let p;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('hairhistory',1);r.onupgradeneeded=()=>r.result.createObjectStore('drafts');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=(m,f)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('drafts',m),q2=f(t.objectStore('drafts'));t.oncomplete=()=>res(q2&&q2.result);t.onerror=()=>rej(t.error)}));
  return {get:k=>tx('readonly',s=>s.get(k)),set:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k)),clear:()=>tx('readwrite',s=>s.clear())}})();
const snapForm=f=>{const fd=new FormData(f),o={};for(const k of new Set([...fd.keys()]))o[k]=fd.getAll(k);return o};
function applySnap(f,o){for(const [k,vals] of Object.entries(o)){const els=f.querySelectorAll(`[name="${CSS.escape(k)}"]`);els.forEach(el=>{if(el.type==='checkbox'){el.checked=vals.includes(el.value);el.dispatchEvent(new Event('change',{bubbles:true}))}else{el.value=vals[0]??'';if(el.tagName==='SELECT')el.dispatchEvent(new Event('change',{bubbles:true}))}})}}
let _dt=null;
function scheduleDraft(){clearTimeout(_dt);_dt=setTimeout(saveDraft,500)}
async function saveDraft(){const fk=window._fk,f=document.querySelector('#v form');if(!fk||!f||!S.me)return;
  try{await IDB.set(fk.key,{u:S.me.id,t:Date.now(),f:snapForm(f),ph:fk.kind==='visit'?draft:null,av:fk.kind==='client'?dAv:''})}catch(e){}}
function clearDraft(){const k=window._fk&&window._fk.key;window._fk=null;clearTimeout(_dt);if(k)IDB.del(k).catch(()=>{})}
function discardDraft(){const k=window._fk&&window._fk.key;(k?IDB.del(k):Promise.resolve()).catch(()=>{}).then(()=>go(true))}
async function afterForm(){const fk=window._fk,f=document.querySelector('#v form');if(!fk||!f)return;
  if(isDesk())document.querySelectorAll('#v details.sec').forEach(x=>x.open=true);
  if(fk.kind==='visit')prev();
  try{const r=await IDB.get(fk.key);
    if(r&&r.u===S.me.id&&Date.now()-r.t<3*864e5&&window._fk===fk){window._rest=1;applySnap(f,r.f);
      if(fk.kind==='visit'&&r.ph){draft={before:r.ph.before||'',after:r.ph.after||'',extra:r.ph.extra||[]};prev()}
      if(fk.kind==='client'&&r.av){dAv=r.av;const im=$('#avp');if(im)im.src=dAv}
      window._rest=0;const b=$('#dbn');if(b)b.hidden=false}
    else if(r&&!(Date.now()-r.t<3*864e5))IDB.del(fk.key)}catch(e){window._rest=0}}
const banner=()=>`<div class="card tip" id="dbn" hidden><small>Recuperamos lo que estabas escribiendo.</small><b onclick="discardDraft()" style="cursor:pointer;padding:6px;font-size:13.5px">Descartar</b></div>`;

/* ---------- Campos de formulario: opciones exactas (con “Otro”) ---------- */
const OPT={
  svc:['Corte','Tinte (color completo)','Retoque de raíz','Cobertura de canas','Balayage','Luces / mechas','Matiz / gloss','Decoloración','Corte + tinte','Tratamiento','Alaciado de keratina','Peinado / secado','Otro'],
  ret:[['2','2 semanas'],['3','3 semanas'],['4','4 semanas'],['5','5 semanas'],['6','6 semanas'],['8','8 semanas'],['10','10 semanas'],['12','12 semanas']],
  cut:['Corte recto (base)','Capas','Degrafilado','Bob','Lob (bob largo)','Pixie','Shaggy','Corte en U','Corte en V','Despuntado','Fleco / flequillo','Degradado','Otro'],
  len:['Corto','A la barbilla','A los hombros','Medio','Largo','Muy largo'],
  color:['Raíz','Color completo','Medios y puntas','Balayage','Luces / mechas','Babylights','Matiz / gloss','Cobertura de canas','Decoloración','Otro'],
  brand:['Wella','Schwarzkopf','L\'Oréal Professionnel','Redken','Matrix','Davines','Alfaparf','Revlon Professional','Tec Italy','Otro'],
  dev:['Sin oxidante','10 vol (3%)','20 vol (6%)','30 vol (9%)','40 vol (12%)','Otro'],
  proc:['10 min','15 min','20 min','25 min','30 min','35 min','40 min','45 min','60 min','Más de 60 min'],
  treat:['Keratina / alaciado','Botox capilar','Hidratación','Nutrición','Reconstrucción (proteína)','Bond builder (Olaplex u otro)','Cauterización','Tratamiento de cuero cabelludo','Ampolleta','Mascarilla','Otro'],
  ht:['Lacio','Ondulado','Rizado','Muy rizado (chino)'],
  nat:['Negro','Castaño oscuro','Castaño medio','Castaño claro','Rubio oscuro','Rubio medio','Rubio claro','Pelirrojo','Canoso / blanco','Mezcla con canas'],
  alg:['Ninguna conocida','Tintes (PPD)','Amoníaco','Decolorante / peróxido','Látex','Fragancias','Keratina / formol','Cuero cabelludo sensible','Otro']};
const ov=x=>Array.isArray(x)?x[0]:x,ol=x=>Array.isArray(x)?x[1]:x;
const inp=(l,n,v='',o={})=>`<label class="f${o.full?' full':''}"><span>${l}</span><input name="${n}" type="${o.type||'text'}" value="${esc(v)}"${o.ph?` placeholder="${esc(o.ph)}"`:''}${o.im?` inputmode="${o.im}"`:''}${o.ac?` autocomplete="${o.ac}"`:''}${o.cap?` autocapitalize="${o.cap}"`:''}></label>`;
const ta=(l,n,v='',o={})=>`<label class="f full"><span>${l}</span><textarea name="${n}" rows="3"${o.ph?` placeholder="${esc(o.ph)}"`:''}>${esc(v)}</textarea></label>`;
const sel=(l,n,v='',opts,o={})=>{v=v==null?'':String(v);let vals=opts.map(ov);const hasO=vals.includes('Otro');if(v&&!hasO&&!vals.includes(v))opts=[...opts,[v,v]];vals=opts.map(ov);const isO=hasO&&v&&!vals.includes(v);
  return `<div class="f${o.full?' full':''}"><span>${l}</span><select name="${n}" aria-label="${esc(l)}" onchange="otroT(this)"><option value="">Elige una opción…</option>${opts.map(x=>`<option value="${esc(ov(x))}"${(String(ov(x))===v||(isO&&ov(x)==='Otro'))?' selected':''}>${esc(ol(x))}</option>`).join('')}</select>${hasO?`<input class="otro" name="${n}__o" placeholder="Escribe cuál" value="${isO?esc(v):''}"${isO?'':' hidden'}>`:''}</div>`};
const multi=(l,n,v='',opts)=>{const toks=String(v||'').split(/,\s*/).map(x=>x.trim()).filter(Boolean).map(x=>/^(none|ninguna)/i.test(x)?'Ninguna conocida':x),known=toks.filter(t=>opts.includes(t)),rest=toks.filter(t=>!opts.includes(t)).join(', ');
  return `<div class="f full"><span>${l}</span><div class="mchips">${opts.map(o=>`<label class="mc"><input type="checkbox" name="${n}" value="${esc(o)}" onchange="mcT(this)"${(known.includes(o)||(o==='Otro'&&rest))?' checked':''}><i>${esc(o)}</i></label>`).join('')}</div><input class="otro" name="${n}__o" placeholder="Escribe cuál" value="${esc(rest)}"${rest?'':' hidden'}></div>`};
function otroT(el){const i=el.parentNode.querySelector('.otro');if(i){const on=el.value==='Otro';i.hidden=!on;if(on&&!window._rest)i.focus()}}
function mcT(el){const box=el.closest('.f'),all=[...box.querySelectorAll('input[type=checkbox]')];
  if(el.value==='Ninguna conocida'&&el.checked)all.forEach(x=>{if(x!==el)x.checked=false});else if(el.checked)all.forEach(x=>{if(x.value==='Ninguna conocida')x.checked=false});
  const o=all.find(x=>x.value==='Otro'),i=box.querySelector('.otro');if(i){i.hidden=!(o&&o.checked);if(o&&o.checked&&el===o&&!window._rest)i.focus()}}
// Lee el formulario: si eligió “Otro”, usa lo que escribió. Devuelve null y avisa si falta ese texto.
function fdata(form){const fd=new FormData(form),o={};
  for(const k of new Set([...fd.keys()])){if(k.endsWith('__o'))continue;const all=fd.getAll(k),otro=(fd.get(k+'__o')||'').toString().trim();
    if(form.querySelector(`input[type=checkbox][name="${CSS.escape(k)}"]`)){if(all.includes('Otro')&&!otro){toast('Escribe cuál en “Otro”');return null}o[k]=all.map(x=>x==='Otro'?otro:x).filter(Boolean).join(', ')}
    else{let v=String(all[0]||'');if(v==='Otro'){if(!otro){toast('Escribe cuál en “Otro”');return null}v=otro}o[k]=v.trim()}}
  return o}
const phoneOk=p=>{const n=String(p||'').replace(/\D/g,'');return !p||(n.length>=10&&n.length<=13)};

/* ---------- Inicio ---------- */
function home(){const A=S.clients,ym=today().slice(0,7),all=A.flatMap(c=>c.visits.map(v=>({c,v}))).sort((a,b)=>b.v.dt.localeCompare(a.v.dt));
  const month=all.filter(z=>z.v.dt.startsWith(ym)),mine=month.filter(z=>z.v.stylistId===S.me.id).length;
  const h=new Date().getHours(),g=h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches',r=[...A].sort((a,b)=>((last(b)||{dt:b.reg}).dt).localeCompare((last(a)||{dt:a.reg}).dt)).slice(0,5),x=all[0];
  const standalone=matchMedia('(display-mode: standalone)').matches;
  return hd(`<div class="top"><div class="brand">${MK()}<div><div class="logo">${esc(S.salon.nombre)}</div><small>Hair History</small></div></div><a href="#/settings" aria-label="Ajustes"><div class="av" style="width:44px;height:44px">${esc(ini(S.me.nombre))}</div></a></div>`,'hhome')+
`<h1>${g}, ${esc(S.me.nombre.split(' ')[0])}</h1><p class="mu" style="margin:0 0 16px">Cada detalle, cada visita, cada vez.</p>
${prefs.tip&&!standalone?`<div class="card tip"><small>Tip: agrega Hair History a tu pantalla de inicio — mira <a href="#/settings" style="text-decoration:underline">cómo</a>.</small><b onclick="prefs.tip=false;savePrefs();go(true)" style="cursor:pointer;padding:6px">✕</b></div>`:''}
<div class="cols"><div><div class="grid"><div class="card stat"><b>${A.length}</b><small>Clientes registrados</small></div><div class="card stat"><b>${A.filter(c=>c.reg.startsWith(ym)).length}</b><small>Nuevos este mes</small></div><div class="card stat"><b>${mine}</b><small>Mis visitas este mes</small><small style="display:block;font-size:11.5px">${month.length} en todo el salón</small></div><div class="card stat"><small>Actividad reciente</small><div style="font-size:13.5px;margin-top:6px"><b style="font-family:inherit;font-size:14px">${x?esc(x.c.name):'—'}</b>${x?esc(x.v.svc)+' · '+fmt(x.v.dt)+'<br><small>Atendió '+esc(vName(x.v))+'</small>':''}</div></div></div>
<h2>Accesos rápidos</h2><div class="qa"><a href="#/new-client"><span>＋</span>Nuevo cliente</a><a href="#/new"><span>✂</span>Nueva visita</a><a href="#/clients" onclick="setTimeout(()=>$('#q')&&$('#q').focus(),80)"><span>⌕</span>Buscar</a></div></div>
<div>${A.length?'':`<div class="card" style="text-align:center"><b>Aún no hay clientes</b><p class="mu" style="margin:6px 0 12px">Toca “Nuevo cliente” para registrar a la primera.${isAdmin()?' También puedes cargar clientes de ejemplo desde Ajustes.':''}</p></div>`}
${dueList()}${r.length?'<h2>Clientes recientes</h2>':''}${r.map(c=>{const l=last(c);return `<a class="li" href="#/client/${c.id}">${av(c,54)}<div><b>${esc(c.name)}</b><small>Última visita ${l?fmt(l.dt):'—'}</small><small>${l?esc(l.svc)+' · '+esc(vName(l)):''}</small></div><span class="mu">›</span></a>`}).join('')}</div></div>`}

/* ---------- Clientes ---------- */
const cli=c=>{const l=last(c);return `<a class="li${c.id===CUR?' sel':''}" href="#/client/${c.id}">${av(c)}<div><b>${esc(c.name)}</b><small>${l?ago(l.dt)+' · '+esc(l.svc):'Sin visitas'}</small></div><span class="mu">›</span></a>`};
function listHTML(){const dg=s=>String(s||'').replace(/\D/g,''),k=q.trim().toLowerCase();
  let L=S.clients.filter(c=>!k||c.name.toLowerCase().includes(k)||(dg(k)&&dg(c.phone).includes(dg(k))));
  if(flt==='mine')L=L.filter(c=>c.visits.some(v=>v.stylistId===S.me.id));else if(flt!=='all')L=L.filter(c=>{const l=last(c);return l&&l[flt]});
  L.sort((a,b)=>sortBy==='az'?a.name.localeCompare(b.name):((last(b)||{dt:''}).dt).localeCompare((last(a)||{dt:''}).dt));
  return L.length?L.map(cli).join(''):'<p class="mu" style="text-align:center;padding:30px">No hay clientes con esa búsqueda.</p>'}
function list(){$('#cl').innerHTML=listHTML()}
function clients(){const f=[['all','Todos'],['mine','Mis clientes'],['color','Color'],['cut','Corte'],['treat','Tratamiento']];
  return hd(`<div class="top"><h1 style="margin:0">Clientes</h1><a class="btn sm" href="#/new-client">＋ Nuevo</a></div>
<input id="q" type="search" placeholder="Buscar por nombre o teléfono" value="${esc(q)}" oninput="q=this.value;list()" style="margin-top:10px" autocomplete="off">
<div class="chips">${f.map(x=>`<span class="chip ${flt===x[0]?'on':''}" onclick="flt='${x[0]}';go(true)">${x[1]}</span>`).join('')}<span class="chip" onclick="sortBy=sortBy==='az'?'recent':'az';go(true)">Orden: ${sortBy==='az'?'A–Z':'Recientes'}</span></div>`,'hlist')+`<div id="cl">${listHTML()}</div>`}
const emptyDetail=()=>`<div class="card" style="text-align:center;padding:48px 20px;margin-top:6px">${MK('big')}<h2 style="margin:16px 0 6px">Elige un cliente</h2><p class="mu" style="margin:0 0 18px">Selecciónalo en la lista para ver su historial, fórmulas y fotos.</p><a class="btn" href="#/new-client">＋ Nuevo cliente</a></div>`;
const mdWrap=r=>`<div class="md"><aside class="md-l" id="mdl">${clients()}</aside><section class="md-r">${r}</section></div>`;

function profile(c){const l=last(c),lc=lastOf(c,'cut'),lf=lastOf(c,'formula'),lt=lastOf(c,'treat'),h=c.hair||{},p=c.pref||{};
  const al=algTxt(p);
  const recall=l?`<div class="hero"><div class="hp">${l.after?`<img src="${PU(l.after)}" data-s="${l.after}" onclick="zp(this)" alt="${esc(c.name)}">`:''}</div><div><small>ÚLTIMA VISITA</small><b class="serif">${ago(l.dt)}</b><small>${fmt(l.dt)} · ${esc(l.svc)}</small><small style="display:block">Atendió ${esc(vName(l))}</small>${dueTxt(c)}</div></div>
${al||p.instructions?`<div class="card warn"><b>Ojo con esto</b>${rows({Alergias:al,Preferencias:p.instructions})}</div>`:''}
<div class="card"><b>Cómo se hizo</b>${rows({Corte:lc?[lc.cut,lc.len].filter(Boolean).join(' · '):'','Notas del corte':lc&&lc.cutNote,'Fórmula de color':lf?[lf.formula,lf.brand,lf.dev,lf.proc].filter(Boolean).join(' · '):'',Tratamiento:lt?[lt.treat,lt.tProd].filter(Boolean).join(' — '):'',Productos:l.prods||l.style,'Para la próxima':l.next})}</div>`:`${al||p.instructions?`<div class="card warn"><b>Ojo con esto</b>${rows({Alergias:al,Preferencias:p.instructions})}</div>`:''}<div class="card mu">Aún no hay visitas — toca Nueva visita después de su primera cita.</div>`;
  let body='';
  if(tab==='profile')body=`<div class="pcols"><div>${recall}</div><div><div class="card"><b>Datos personales</b>${rows({Nombre:c.name,'Teléfono':c.phone,Correo:c.email,'Cumpleaños':c.bday&&fmt(c.bday),Registro:fmt(c.reg),'Registrado por':cBy(c),Notas:c.notes})}</div>
<div class="card"><b>Características del cabello</b>${rows({Tipo:h.type,'Color natural':h.natural,'Color actual':h.current,Largo:h.length,Textura:h.texture,Estado:h.condition,'Cuero cabelludo':h.scalp,Consideraciones:h.considerations})}</div>
<div class="card"><b>Preferencias</b>${rows({'Estilos favoritos':p.styles,'Colores favoritos':p.colors,'Le gusta':p.likes,'No le gusta':p.dislikes,'Alergias':p.allergies,Instrucciones:p.instructions})}</div></div></div>
${canDelClient(c)?`<button class="btn dng f" style="margin-top:6px" onclick="delClient('${c.id}')">Eliminar cliente</button>`:`<p class="mu" style="text-align:center;font-size:13px">Para eliminar a este cliente, pídeselo a la administradora.</p>`}`;
  if(tab==='history')body=vs(c).length?`<div class="tl">${vs(c).map(v=>`<a class="card" href="#/visit/${c.id}/${v.id}"><small>${fmt(v.dt)} · Atendió ${esc(vName(v))}</small><div style="display:flex;gap:10px;margin-top:6px">${v.after?`<img src="${PU(v.after)}" loading="lazy" style="width:54px;height:70px;object-fit:cover;border-radius:10px" alt="">`:''}<div><b>${esc(v.svc)}</b><br><small>${esc([v.cut,v.formula,v.treat].filter(Boolean).join(' · '))}</small></div></div></a>`).join('')}</div>`:'<p class="mu">Aún no hay visitas registradas.</p>';
  if(tab==='gallery')body=vs(c).map(v=>`<h2 style="font-size:17px;margin:14px 0 8px">${fmt(v.dt)} — ${esc(v.svc)}</h2><div class="ph">${[['Antes',v.before],['Después',v.after],...(v.extra||[]).map((e,i)=>['Ref. '+(i+1),e])].filter(x=>x[1]).map(x=>`<figure><img src="${PU(x[1])}" data-s="${x[1]}" loading="lazy" alt="${esc(c.name+' · '+x[0]+' · '+fmt(v.dt))}" onclick="zp(this)"><figcaption>${x[0]}</figcaption></figure>`).join('')}</div>`).join('')||'<p class="mu">Aún no hay fotos.</p>';
  return hd(`<a href="#/clients" class="mu back only-m">‹ Clientes</a><div class="mini">${av(c,34)}<b>${esc(c.name)}</b></div><a class="btn sm" href="#/new/${c.id}">＋ Visita</a>`,'hprof')+
`<div class="card" style="text-align:center;margin-top:6px">${av(c,88)}<h1 style="margin:8px 0 2px">${esc(c.name)}</h1><a class="mu" href="tel:${esc(c.phone)}">${esc(c.phone)}</a><div style="display:flex;gap:10px;margin-top:14px"><a class="btn f" href="#/new/${c.id}">＋ Nueva visita</a><a class="btn o" href="#/client/${c.id}/edit">Editar</a></div></div>
<div class="tabs">${[['profile','Perfil'],['history','Historial'],['gallery','Galería']].map(t=>`<a class="${tab===t[0]?'on':''}" href="javascript:void 0" onclick="tab='${t[0]}';go(true)">${t[1]}</a>`).join('')}</div>${body}`}

/* ---------- Visita ---------- */
const cmp=(a,al,b,bl)=>`<div class="cmp">${[[a,al],[b,bl]].map(x=>x[0]?`<figure style="margin:0"><img src="${PU(x[0])}" data-s="${x[0]}" alt="${esc(x[1])}" onclick="zp(this)"><figcaption>${esc(x[1])}</figcaption></figure>`:'').join('')}</div>`;
function visit(c,v){const L=vs(c),prev=L[L.findIndex(x=>x.id===v.id)+1],mine=canEditVisit(v);
  return hd(`<a href="#/client/${c.id}" class="mu back" onclick="tab='history'">‹ ${esc(c.name)}</a>${mine?`<a class="btn sm o" href="#/visit/${c.id}/${v.id}/edit">Editar</a>`:''}`,'hprof')+
`<h1>${esc(v.svc)}</h1><p class="mu" style="margin:0 0 14px">${fmt(v.dt)} · Atendió ${esc(vName(v))}</p>
<h2 style="font-size:18px;margin-top:6px">Antes y después</h2>${cmp(v.before,'Antes · '+fmt(v.dt),v.after,'Después · '+fmt(v.dt))}
${prev&&prev.after?`<h2 style="font-size:18px">Antes vs. ahora</h2>${cmp(prev.after,'Resultado anterior · '+fmt(prev.dt)+' · '+prev.svc,v.after,'Esta visita · '+fmt(v.dt)+' · '+v.svc)}`:''}
<div class="card">${rows({Atendió:vName(v),'Volver en':v.ret&&v.ret+' semanas',Duración:v.dur,Corte:[v.cut,v.len,v.layers&&'Capas '+v.layers,v.bangs&&'Fleco: '+v.bangs].filter(Boolean).join(' · '),'Notas del corte':v.cutNote,Color:v.color,Marca:v.brand,'Fórmula':v.formula,Oxidante:v.dev,Exposición:v.proc,'Notas de color':v.cNote,Tratamiento:[v.treat,v.tBrand].filter(Boolean).join(' · '),Producto:v.tProd,Aplicación:v.tHow,Shampoo:v.shampoo,Acondicionador:v.cond,Mascarilla:v.mask,Peinado:v.style,Otros:v.other,Productos:v.prods,'Estado del cabello':v.cond2,'Opinión de la cliente':v.feedback,Recomendaciones:v.rec,'Para la próxima':v.next,Precio:prefs.showPrice?v.price:''})}</div>
${(v.extra||[]).length?`<div class="ph">${v.extra.map(e=>`<img src="${PU(e)}" data-s="${e}" loading="lazy" onclick="zp(this)" alt="">`).join('')}</div>`:''}
${mine?`<button class="btn dng f" style="margin-top:14px" onclick="delVisit('${c.id}','${v.id}')">Eliminar visita</button>`:`<p class="mu" style="text-align:center;margin-top:14px;font-size:13px">Esta visita la registró ${esc(vName(v))}. Solo ella o la administradora pueden editarla.</p>`}`}

/* ---------- Fotos del formulario ---------- */
const sec=(n,t,b,open)=>`<details class="sec"${open?' open':''}><summary><i>${n}</i>${t}</summary><div class="body"><div class="fg2">${b}</div></div></details>`;
function prev(){const el=$('#pv');if(!el)return;const sl=(k,l,s)=>s?`<div style="position:relative"><img src="${PU(s)||s}" alt=""></div>`:`<label><b style="font-size:24px">＋</b>${l}<input type="file" accept="image/*" hidden onchange="pick('${k}',this)"></label>`;
  el.innerHTML=`<div class="up">${sl('before','Antes',draft.before)}${sl('after','Después',draft.after)}</div><small>Fotos de referencia</small><div class="up" style="margin-top:6px">${draft.extra.map(s=>`<img src="${PU(s)||s}" alt="">`).join('')}<label><b style="font-size:24px">＋</b>Agregar fotos<input type="file" accept="image/*" multiple hidden onchange="pick('extra',this)"></label></div>${draft.before||draft.after||draft.extra.length?'<a class="mu" style="text-decoration:underline;cursor:pointer" onclick="draft={before:\'\',after:\'\',extra:[]};prev();scheduleDraft()">Quitar fotos</a>':''}`}
const rs=(src,m,q2)=>new Promise(r=>{const i=new Image();i.onload=()=>{const k=Math.min(1,m/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);r(c.toDataURL('image/jpeg',q2))};i.src=src});
const rimg=(f,m=1280,q2=.75)=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(rs(fr.result,m,q2));fr.readAsDataURL(f)});
async function pick(k,el){for(const f of el.files){const s=await rimg(f,k==='avatar'?200:1280,k==='avatar'?.8:.75);if(k==='extra')draft.extra.push(s);else if(k==='avatar')dAv=s;else draft[k]=s}if(k==='avatar')$('#avp').src=dAv;else prev();scheduleDraft()}

/* ---------- Nueva / editar visita ---------- */
function filtC(t){const s=$('#cid');if(!s)return;const cur=s.value,k=t.trim().toLowerCase(),dg=x=>String(x||'').replace(/\D/g,'');
  const L=[...S.clients].filter(c=>!k||c.name.toLowerCase().includes(k)||(dg(k)&&dg(c.phone).includes(dg(k)))||c.id===cur).sort((a,b)=>a.name.localeCompare(b.name));
  s.innerHTML=`<option value="">Elige un cliente…</option><option value="__new">＋ Nuevo cliente</option>`+L.map(x=>`<option value="${x.id}"${x.id===cur?' selected':''}>${esc(x.name)}</option>`).join('');if(cur==='__new')s.value='__new'}
function cidT(el){const q3=$('#qc');if(q3)q3.hidden=el.value!=='__new';if(el.value==='__new'&&!window._rest){const n=document.querySelector('[name=q_name]');if(n)n.focus()}}
function visitForm(c,v){const o=v||{dt:today()};draft={before:o.before||'',after:o.after||'',extra:[...(o.extra||[])]};window._vc=c?c.id:'';window._vid=v?v.id:'';
  window._fk={key:v?'v:edit:'+v.id:'v:new:'+(c?c.id:''),kind:'visit'};const al=c?algTxt(c.pref):'';
  const pick2=c?`<div class="li" style="margin-top:4px">${av(c)}<div><b>${esc(c.name)}</b><small>${esc((al?'⚠ '+al:(c.pref&&c.pref.instructions)||'')).slice(0,80)}</small></div></div>`
  :`<div class="card"><label class="f"><span>Cliente</span><input type="search" id="cq" placeholder="Buscar por nombre o teléfono" oninput="filtC(this.value)" autocomplete="off"></label><div class="f" style="margin-bottom:0"><select name="cid" id="cid" aria-label="Cliente" onchange="cidT(this)"><option value="">Elige un cliente…</option><option value="__new">＋ Nuevo cliente</option>${[...S.clients].sort((a,b)=>a.name.localeCompare(b.name)).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>
<div id="qc" hidden class="qc"><b class="serif" style="font-size:18px;display:block;margin:6px 0 8px">Datos del cliente nuevo</b>${inp('Nombre completo *','q_name','',{ac:'off',cap:'words'})}${inp('Teléfono / WhatsApp','q_phone','',{type:'tel',im:'tel',ac:'off'})}${multi('Alergias o sensibilidades','q_alg','',OPT.alg)}</div></div>`;
  return hd(`<a href="javascript:history.back()" class="mu back">‹ Atrás</a><b class="htitle">${v?'Editar visita':'Nueva visita'}</b><span style="width:56px"></span>`,'hform')+`<div class="fwrap">${banner()}<form id="vf" onsubmit="return saveV(event)" novalidate>
${pick2}
<p class="mu" style="margin:6px 2px 12px;font-size:13px">Atiende: <b style="color:var(--tx)">${esc(v?vName(v):S.me.nombre)}</b></p>
${sec(1,'Fotos','<div id="pv" class="full"></div>',1)}
${sec(2,'Servicio',inp('Fecha','dt',o.dt,{type:'date'})+sel('Servicio *','svc',o.svc,OPT.svc)+sel('Volver en','ret',o.ret,OPT.ret),1)}
${sec(3,'Corte',sel('Cómo se cortó','cut',o.cut,OPT.cut)+sel('Largo','len',o.len,OPT.len)+ta('Notas para la próxima','cutNote',o.cutNote))}
${sec(4,'Color',sel('Técnica / zona','color',o.color,OPT.color)+sel('Marca','brand',o.brand,OPT.brand)+inp('Fórmula (nivel / tono y proporción)','formula',o.formula,{ph:'Ej. 7.1 + 20 vol, 1:1'})+sel('Oxidante','dev',o.dev,OPT.dev)+sel('Tiempo de exposición','proc',o.proc,OPT.proc))}
${sec(5,'Tratamiento y productos',sel('Tratamiento','treat',o.treat,OPT.treat)+ta('Productos usados o recomendados','prods',o.prods))}
${sec(6,'Para la próxima cita',ta('Qué recordar para la próxima','next',o.next))}
<div class="bar"><button class="btn f" type="submit">Guardar visita</button></div></form></div>`}
async function saveV(e){e.preventDefault();const fd=fdata(e.target);if(!fd)return false;
  const cid=fd.cid||_vc;let c=S.clients.find(x=>x.id===cid),nc=null;
  if(!cid){toast('Elige un cliente o crea uno nuevo');return false}
  if(cid==='__new'){if(!fd.q_name){toast('Escribe el nombre del cliente nuevo');return false}if(!phoneOk(fd.q_phone)){toast('Revisa el teléfono: debe tener 10 dígitos');return false}}
  else if(!c){toast('Elige un cliente');return false}
  if(!fd.svc){toast('Elige el servicio realizado');return false}
  if(!fd.dt)fd.dt=today();
  const {cid:_x,q_name,q_phone,q_alg,...vf}=fd;
  const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='Guardando…';busy(1,'Guardando visita…');
  const old=c&&c.visits.find(x=>x.id===_vid),fresh=[];
  const U=async s=>{const r=await upd(s);if(r&&r!==s)fresh.push(r);return r};
  try{const B=await U(draft.before),A=await U(draft.after),X=[];for(const x of draft.extra)X.push(await U(x));
    if(cid==='__new'){nc={id:uid(),reg:today(),visits:[],email:'',name:q_name.trim(),phone:q_phone||'',bday:'',notes:'',avatar:'',hair:{},pref:{allergies:q_alg||'',instructions:''}};await saveClient(nc,true);S.clients.push(nc);c=nc}
    const r={...old,...vf,id:_vid||uid(),stylistId:old?old.stylistId:S.me.id,stylist:old?old.stylist:S.me.nombre,before:B,after:A,extra:X};
    await saveVisit(c,r,!old);
    if(old){try{await rmPhotos(phs(old).filter(x=>!phs(r).includes(x)))}catch(err){}}
    if(old)c.visits[c.visits.indexOf(old)]=r;else c.visits.push(r);
    clearDraft();busy(0);toast(nc?'Cliente y visita guardados ✓':'Visita guardada ✓');lastC=c.id;tab='history';location.hash='#/client/'+c.id}
  catch(err){try{await rmPhotos(fresh)}catch(x){}
    if(nc){try{await SB.from('hairhistory_clientes').delete().eq('id',nc.id)}catch(x){}S.clients=S.clients.filter(x=>x.id!==nc.id)}
    busy(0);btn.disabled=false;btn.textContent='Guardar visita';toast('No se pudo guardar: '+err.message)}
  return false}

/* ---------- Nuevo / editar cliente ---------- */
function clientForm(c){const h=c?c.hair||{}:{},p=c?c.pref||{}:{};dAv=c?c.avatar||'':'';window._cc=c?c.id:'';window._fk={key:c?'c:'+c.id:'c:new',kind:'client'};
  return hd(`<a href="javascript:history.back()" class="mu back">‹ Atrás</a><b class="htitle">${c?'Editar cliente':'Nuevo cliente'}</b><span style="width:56px"></span>`,'hform')+`<div class="fwrap">${banner()}<form id="cf" onsubmit="return saveC(event)" novalidate>
<div class="card" style="display:flex;gap:14px;align-items:center"><img id="avp" class="av" style="width:72px;height:72px" src="${dAv||'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'}" alt=""><label class="btn o">Agregar foto<input type="file" accept="image/*" hidden onchange="pick('avatar',this)"></label></div>
<div class="card"><div class="fg2">${inp('Nombre completo *','name',c&&c.name,{ac:'off',cap:'words'})+inp('Teléfono / WhatsApp','phone',c&&c.phone,{type:'tel',im:'tel',ac:'off'})+inp('Cumpleaños','bday',c&&c.bday,{type:'date'})}</div></div>
<div class="card"><b>Antes de empezar</b><div class="fg2" style="margin-top:8px">${multi('Alergias o sensibilidades','alg',p.allergies,OPT.alg)+sel('Tipo de cabello','ht',h.type,OPT.ht)+sel('Color natural','nat',h.natural,OPT.nat)}</div></div>
<div class="card"><b>Notas</b><div class="fg2" style="margin-top:8px">${ta('Qué le gusta y qué no quiere','ins',p.instructions)+ta('Notas privadas','notes',c&&c.notes)}</div></div>
<div class="bar"><button class="btn f" type="submit">Guardar cliente</button></div>
${c&&canDelClient(c)?`<button type="button" class="btn dng f" style="margin-top:12px" onclick="delClient('${c.id}')">Eliminar cliente</button>`:''}</form></div>`}
async function saveC(e){e.preventDefault();const f=fdata(e.target);if(!f)return false;
  if(!f.name){toast('El nombre es obligatorio');return false}if(!phoneOk(f.phone)){toast('Revisa el teléfono: debe tener 10 dígitos');return false}
  const c=S.clients.find(x=>x.id===_cc);
  const data={name:f.name,phone:f.phone,bday:f.bday,notes:f.notes,avatar:dAv,hair:{...(c?c.hair:{}),type:f.ht,natural:f.nat},pref:{...(c?c.pref:{}),allergies:f.alg,instructions:f.ins}};
  busy(1,'Guardando cliente…');
  try{if(c){const nc={...c,...data};await saveClient(nc,false);Object.assign(c,nc)}
    else{const nc={id:uid(),reg:today(),visits:[],email:'',...data};await saveClient(nc,true);S.clients.push(nc);_cc=nc.id}
    clearDraft();busy(0);toast('Cliente guardado ✓');lastC=_cc;tab='profile';location.hash='#/client/'+_cc}
  catch(err){busy(0);toast('No se pudo guardar: '+err.message)}
  return false}

/* ---------- Ajustes, cuenta y equipo ---------- */
function settings(){const me=S.me,adm=isAdmin();
  const equipo=adm?`<div class="card"><b>Equipo</b><small style="display:block;margin-bottom:6px">Todas ven los mismos clientes. Cada visita queda a nombre de quien la registra.</small>${S.equipo.map(m=>`<div class="li" style="box-shadow:none;margin:8px 0 0"><div class="av" style="width:40px;height:40px">${esc(ini(m.nombre))}</div><div><b>${esc(m.nombre)}${m.user_id===me.id?' (tú)':''}</b><small>${esc(m.email||'')} · ${m.rol==='admin'?'Administradora':'Estilista'}${m.activo?'':' · Desactivada'}</small></div>${m.user_id===me.id?'':`<button class="btn o sm" onclick="setActivo('${m.user_id}',${!m.activo})">${m.activo?'Desactivar':'Activar'}</button>`}</div>`).join('')}
<form onsubmit="return addStylist(event)" style="margin-top:16px"><b style="font-size:15px">Agregar estilista</b>${inp('Correo de su cuenta','email','',{type:'email',ac:'off'})}${inp('Nombre (como la verá el equipo)','nombre','',{ac:'off',cap:'words'})}<button class="btn f" type="submit">Agregar al equipo</button><p class="mu" style="font-size:12.5px;margin:8px 0 0">Primero crea su cuenta en Supabase: Authentication → Users → Add user (correo y contraseña, con “Auto Confirm User”).</p></form></div>
<div class="card"><b>Salón</b><form onsubmit="return saveSalon(event)" style="margin-top:8px">${inp('Nombre del salón','nombre',S.salon.nombre)}<button class="btn o f" type="submit">Guardar nombre del salón</button></form></div>`:'';
  return hd('<h1 style="margin:0">Ajustes</h1>')+`<div class="scols" style="margin-top:8px">
<div class="card"><b>Mi cuenta</b><div class="row"><span>Correo</span><b>${esc(me.email)}</b></div><div class="row"><span>Rol</span><b>${adm?'Administradora':'Estilista'}</b></div>
<form onsubmit="return saveMyName(event)" style="margin-top:10px">${inp('Mi nombre (así te verá el equipo)','nombre',me.nombre,{cap:'words'})}<button class="btn o f" type="submit">Guardar nombre</button></form>
<form onsubmit="return savePass(event)" style="margin-top:14px">${inp('Nueva contraseña (mínimo 8 caracteres)','pass','',{type:'password',ac:'new-password'})}<button class="btn o f" type="submit">Cambiar contraseña</button></form></div>
${equipo}
<div class="card"><label class="row" style="align-items:center;padding:0"><span>Mostrar precios en las visitas</span><input type="checkbox" style="width:24px;min-height:24px" ${prefs.showPrice?'checked':''} onchange="prefs.showPrice=this.checked;savePrefs()"></label></div>
<div class="card"><b>Instalar Hair History</b><p class="mu" style="margin:6px 0 10px">Agrégala a tu pantalla de inicio para abrirla como una app, en pantalla completa.</p>
<p><b>iPhone</b><br>1. Abre este sitio en Safari.<br>2. Toca el ícono de Compartir.<br>3. Elige “Agregar a pantalla de inicio”.<br>4. Confirma.</p><p><b>Android</b><br>1. Abre este sitio en Chrome.<br>2. Abre el menú del navegador.<br>3. Elige “Instalar app” o “Agregar a pantalla de inicio”.</p>
${dp?'<button class="btn f" onclick="dp.prompt()">Instalar app</button>':'<small>Tu navegador decide cuándo ofrecer la instalación.</small>'}</div>
<div class="card"><b>Ayuda</b><p class="mu" style="margin:6px 0 0">Busca a un cliente para ver al instante su último corte, fórmula y tratamiento. Toca <b>Nueva visita</b> después de cada cita y sube las fotos de antes y después: tu historial se arma solo. Lo que escribes en un formulario se guarda solo como borrador. La app cambia a modo oscuro o claro según la configuración de tu dispositivo.</p></div>
${adm?`<div class="card"><b>Zona de pruebas</b><p class="mu" style="margin:6px 0 10px;font-size:13px">Solo para la administradora.</p><button class="btn o f" onclick="loadDemo()">Cargar 8 clientes de ejemplo</button><button class="btn dng f" style="margin-top:10px" onclick="wipeAll()">Borrar TODOS los clientes del salón</button></div>`:''}</div>
<button class="btn o f" style="margin-top:12px" onclick="logout()">Cerrar sesión</button><p class="mu" style="text-align:center">Hair History v${APP_V} · tus datos se guardan de forma segura en tu cuenta</p>`}
async function saveMyName(e){e.preventDefault();const n=new FormData(e.target).get('nombre').trim();if(!n){toast('Escribe tu nombre');return false}
  const {error}=await SB.rpc('hairhistory_cambiar_mi_nombre',{p_nombre:n});if(error){toast(error.message);return false}
  S.me.nombre=n;const t=tm(S.me.id);if(t)t.nombre=n;fillNav();toast('Nombre guardado ✓');go(true);return false}
async function savePass(e){e.preventDefault();const p=new FormData(e.target).get('pass');if(!p||p.length<8){toast('La contraseña debe tener al menos 8 caracteres');return false}
  const {error}=await SB.auth.updateUser({password:p});if(error){toast(error.message);return false}e.target.reset();toast('Contraseña actualizada ✓');return false}
async function saveSalon(e){e.preventDefault();const n=new FormData(e.target).get('nombre').trim();if(!n){toast('Escribe el nombre del salón');return false}
  const {data,error}=await SB.from('hairhistory_salones').update({nombre:n}).eq('id',S.salon.id).select('id');if(error||!data||!data.length){toast(error?error.message:'No se pudo guardar');return false}
  S.salon.nombre=n;fillNav();toast('Nombre del salón guardado ✓');go(true);return false}
async function addStylist(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.email||!f.nombre.trim()){toast('Escribe el correo y el nombre');return false}
  busy(1,'Agregando…');const {error}=await SB.rpc('hairhistory_agregar_estilista',{p_email:f.email.trim(),p_nombre:f.nombre.trim()});
  if(error){busy(0);toast(error.message);return false}
  try{await loadTeam();await loadEquipo()}catch(x){}busy(0);toast('Estilista agregada ✓');go(true);return false}
async function setActivo(id,on){busy(1,'Guardando…');const {error}=await SB.rpc('hairhistory_estado_estilista',{p_user:id,p_activo:on});
  if(error){busy(0);toast(error.message);return}try{await loadTeam();await loadEquipo()}catch(x){}busy(0);toast(on?'Estilista activada':'Estilista desactivada');go(true)}

/* ---------- Zona de pruebas (solo administradora) ---------- */
function demoRows(){const cl=[],vi=[];seed2().forEach(c=>{const nid=uid(),{visits,id,...rest}=c;cl.push({id:nid,datos:rest});visits.forEach(v=>{const {id:vid,dt,...vr}=v;vi.push({id:uid(),cliente_id:nid,fecha:dt,datos:vr})})});return {cl,vi}}
async function loadDemo(){if(!confirm('¿Agregar 8 clientes de ejemplo? Quedarán registrados a tu nombre.'))return;busy(1,'Cargando ejemplos…');
  try{const {cl,vi}=demoRows();let r=await SB.from('hairhistory_clientes').insert(cl);if(r.error)throw r.error;r=await SB.from('hairhistory_visitas').insert(vi);if(r.error)throw r.error;await loadData();busy(0);toast('Clientes de ejemplo agregados');go(true)}
  catch(e){busy(0);toast('No se pudo cargar: '+e.message)}}
async function wipeAll(){const t=prompt('Esto borra TODOS los clientes, visitas y fotos del salón y no se puede deshacer.\n\nEscribe BORRAR para confirmar:');if((t||'').trim().toUpperCase()!=='BORRAR')return;
  busy(1,'Borrando…');
  try{const photos=S.clients.flatMap(c=>c.visits.flatMap(phs));const {error}=await SB.from('hairhistory_clientes').delete().neq('id','').select('id');if(error)throw error;
    S.clients=[];let warn='';try{await rmPhotos(photos)}catch(e){warn=' (algunas fotos no se pudieron borrar del almacenamiento)'}
    busy(0);toast('Clientes eliminados'+warn);go(true)}
  catch(e){busy(0);toast('No se pudo borrar: '+e.message)}}

/* ---------- Navegación ---------- */
const nf=()=>hd('<a href="#/home" class="mu back">‹ Inicio</a>')+`<h1>No encontrado</h1><p class="mu">Esa página ya no existe.</p><a class="btn" href="#/home">Volver al inicio</a>`;
async function go(keep){if(!window._in)return;const [p,a,b,c]=location.hash.slice(2).split('/'),C=id=>S.clients.find(x=>x.id===id);
  window._fk=null;clearTimeout(_dt);$('#toast').style.display='none';$('#lb').style.display='none';
  const desk=isDesk(),isForm=p==='new'||p==='new-client'||(p==='client'&&b==='edit')||(p==='visit'&&c==='edit');
  if(!['clients','client','visit'].includes(p)){q='';flt='all'}
  const cc=(p==='client'||p==='visit'||p==='new')?a:'';if(cc&&cc!==lastC){tab='profile';lastC=cc}
  CUR=(p==='client'||p==='visit')?a:'';
  if(C(a)&&['client','visit','new'].includes(p))await sign(C(a).visits.flatMap(v=>[v.before,v.after,...(v.extra||[])]));
  if(p==='settings'&&isAdmin())try{await loadEquipo()}catch(e){toast(e.message)}
  const m0=$('#mdl'),sc=m0?m0.scrollTop:0;let h;
  if(p==='clients')h=desk?mdWrap(emptyDetail()):clients();
  else if(p==='client'){const c0=C(a),d0=c0?(b==='edit'?clientForm(c0):profile(c0)):nf();h=desk?mdWrap(d0):d0}
  else if(p==='new-client')h=clientForm();
  else if(p==='new')h=visitForm(C(a));
  else if(p==='visit'){const c0=C(a),v=c0&&c0.visits.find(x=>x.id===b);h=v?(c==='edit'&&canEditVisit(v)?visitForm(c0,v):(desk?mdWrap(visit(c0,v)):visit(c0,v))):nf()}
  else if(p==='settings')h=settings();else h=home();
  document.body.classList.toggle('formmode',isForm);
  $('#v').innerHTML=h;const m1=$('#mdl');if(m1&&(keep||m0))m1.scrollTop=sc;
  if(!keep)scrollTo(0,0);
  const n={clients:'clients','client':'clients','new-client':'clients',visit:'clients',new:'new',settings:'settings'}[p]||'home';document.querySelectorAll('nav a').forEach(x=>x.classList.toggle('on',x.id==='n-'+n));
  try{if(location.hash.length>2)localStorage.setItem('hh_last',location.hash)}catch(e){}
  afterForm()}
addEventListener('hashchange',()=>go());addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
matchMedia('(min-width:1024px)').addEventListener('change',()=>{if(window._in)go(true)});
$('#v').addEventListener('input',e=>{if(e.target.closest('form'))scheduleDraft()});
$('#v').addEventListener('change',e=>{if(e.target.closest('form'))scheduleDraft()});
addEventListener('pagehide',()=>{clearTimeout(_dt);saveDraft()});
addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').style.display='none'});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js?v='+APP_V).catch(()=>{});
// Al volver a la app: guarda el borrador y, si no estás escribiendo, trae lo que registraron las demás estilistas.
document.addEventListener('visibilitychange',async()=>{
  if(document.visibilityState==='hidden'){clearTimeout(_dt);saveDraft();return}
  if(!window._in||Date.now()-lastLoad<60000)return;
  const h=location.hash,p=h.slice(2).split('/')[0],ae=document.activeElement;
  if(!['','home','clients','client','visit'].includes(p)||/\/edit$/.test(h)||(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))return;
  try{await loadTeam();await loadData();go(true)}catch(e){}});

/* ---------- Inicio de sesión y arranque ---------- */
const navOn=on=>document.body.classList.toggle('noav',!on);
function fillNav(){const b=$('#sbb'),u=$('#sbu');if(!S.me||!b)return;
  b.innerHTML=MK()+`<div><div class="logo" style="font-size:19px">${esc(S.salon.nombre)}</div><small>Hair History</small></div>`;
  u.innerHTML=`<div class="av" style="width:38px;height:38px;font-size:14px">${esc(ini(S.me.nombre))}</div><div><b>${esc(S.me.nombre)}</b><small>${S.me.rol==='admin'?'Administradora':'Estilista'}</small></div>`}
function logout(){IDB.clear().catch(()=>{});try{localStorage.removeItem('hh_last')}catch(e){}SB.auth.signOut().then(()=>location.reload())}
function loginView(){navOn(false);document.body.classList.remove('formmode');$('#v').innerHTML=`<div class="auth"><div style="padding-top:56px;text-align:center">${MK('big')}<div class="logo" style="font-size:34px;margin-top:12px">Hair History</div><p class="mu">Inicia sesión en tu salón</p></div><form onsubmit="return signIn(event)" style="margin-top:20px">${inp('Correo','email','',{type:'email',ac:'username'})}${inp('Contraseña','password','',{type:'password',ac:'current-password'})}<button class="btn f" type="submit">Entrar</button></form></div>`}
function stopView(titulo,msg,retry){navOn(false);document.body.classList.remove('formmode');$('#v').innerHTML=`<div class="auth" style="padding-top:56px;text-align:center">${MK('big')}<h1 style="margin-top:14px">${titulo}</h1><p class="mu" style="margin:8px 8px 22px">${msg}</p>${retry?'<button class="btn f" onclick="location.reload()">Reintentar</button>':''}<button class="btn o f" style="margin-top:10px" onclick="logout()">Cerrar sesión</button></div>`}
async function signIn(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));busy(1,'Entrando…');const {error}=await SB.auth.signInWithPassword({email:f.email,password:f.password});if(error){busy(0);toast('Correo o contraseña incorrectos');return false}boot();return false}
async function boot(){busy(1,'Abriendo tu salón…');
  try{const {data:{session}}=await SB.auth.getSession();if(!session){busy(0);return loginView()}
    const {data:st,error:e1}=await SB.from('hairhistory_staff').select('user_id,salon_id,nombre,rol,activo').eq('user_id',session.user.id).maybeSingle();if(e1)throw e1;
    if(!st){busy(0);return stopView('Aún no tienes acceso','Tu cuenta todavía no está dada de alta en ningún salón. Pídele a la administradora que te agregue con este correo: <b>'+esc(session.user.email)+'</b>.')}
    if(!st.activo){busy(0);return stopView('Cuenta desactivada','La administradora desactivó tu acceso. Si crees que es un error, habla con ella.')}
    S.me={id:st.user_id,nombre:st.nombre,rol:st.rol,salonId:st.salon_id,email:session.user.email};
    const [sr]=await Promise.all([SB.from('hairhistory_salones').select('id,nombre').eq('id',st.salon_id).maybeSingle(),loadTeam(),loadData()]);if(sr.error)throw sr.error;
    S.salon=sr.data||{id:st.salon_id,nombre:'Mi estética'};
    fillNav();navOn(true);
    try{const l=localStorage.getItem('hh_last');if((!location.hash||location.hash==='#/')&&l&&l!=='#/home')location.hash=l}catch(e){}
    window._in=true;await go();busy(0)}
  catch(e){busy(0);stopView('No pudimos abrir la app','Revisa tu conexión a internet e inténtalo de nuevo.<br><small>'+esc(e.message||e)+'</small>',true)}}
boot();
