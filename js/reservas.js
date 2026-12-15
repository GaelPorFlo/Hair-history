/* Hair History · js/reservas.js · v9
   Reservas en línea.
   · Lado de la CLIENTA: crear cuenta, entrar, pedir cita, ver sus citas. No ve nada más.
   · Lado de la ESTÉTICA: solicitudes que llegan, aceptarlas (se vuelven cita) o rechazarlas,
     y los ajustes de horario.
   Usa las funciones de sql/08_clientes_y_reservas.sql (sb.rpc). Se carga antes de app.js
   y usa sus ayudas ($, esc, sel, SB, S…) cuando ya existen. */

const NAV_STAFF=document.getElementById('nav').innerHTML;
const SVC_MIN={'Corte':45,'Tinte (color completo)':120,'Retoque de raíz':90,'Cobertura de canas':90,'Balayage':180,'Luces / mechas':150,'Matiz / gloss':60,'Decoloración':180,'Corte + tinte':150,'Tratamiento':60,'Alaciado de keratina':180,'Peinado / secado':45};
const svcMin=s=>SVC_MIN[s]||60;
const DIAS_N=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'],DIAS_C=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const ESTC={pendiente:'Por confirmar',confirmada:'Confirmada',rechazada:'No aceptada',cancelada:'Cancelada',atendida:'Atendida',no_asistio:'No asististe'};
const QS_SALON=(()=>{try{return new URLSearchParams(location.search).get('s')||''}catch(e){return ''}})();
const RECOVERY=/type=recovery/.test(location.hash);
const CL={cta:null,est:[],citas:[],ocupado:[],ok:''};
const NC={svc:'',otro:'',est:'',date:'',time:'',notas:''};
const mxErr=m=>{m=String(m||'');
  if(/Invalid login/i.test(m))return 'Correo o contraseña incorrectos';
  if(/not confirmed/i.test(m))return 'Primero confirma tu correo: te enviamos un enlace';
  if(/already registered/i.test(m))return 'Ese correo ya tiene cuenta. Inicia sesión.';
  if(/at least (\d+)/i.test(m))return 'La contraseña debe tener al menos 8 caracteres';
  if(/rate limit|too many/i.test(m))return 'Demasiados intentos. Espera unos minutos.';
  return m};

/* ---------- Zona horaria de la estética (las citas se muestran en SU hora) ---------- */
function zOff(zone,ms){const p=new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(new Date(ms)).reduce((o,x)=>(o[x.type]=x.value,o),{});
  return Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second)-ms}
function zt(day,h,m,zone){const [Y,M,D]=day.split('-').map(Number),g=Date.UTC(Y,M-1,D,h,m);let o=zOff(zone,g),r=g-o;const o2=zOff(zone,r);if(o2!==o)r=g-o2;return new Date(r)}
const zDay=(t,zone)=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
const zHm=(t,zone)=>t.toLocaleTimeString('es-MX',{timeZone:zone,hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s?([ap])\.\s?m\./i,' $1m').replace(/ /g,' ');
const zLong=(t,zone)=>{const s=t.toLocaleDateString('es-MX',{timeZone:zone,weekday:'long',day:'numeric',month:'long'});return s.charAt(0).toUpperCase()+s.slice(1)};
const zShort=(t,zone)=>t.toLocaleDateString('es-MX',{timeZone:zone,weekday:'short',day:'numeric',month:'short'}).replace('.','');
const addDay=(day,n)=>{const t=new Date(day+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const isoDow=day=>new Date(day+'T12:00:00Z').getUTCDay()||7;
const CZ=()=>(CL.cta&&CL.cta.zona)||'America/Mexico_City';
const sinAcento=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();

/* =====================================================================
   PANTALLA DE INICIO: cliente / estética / demo
   ===================================================================== */
function landingView(){navOn(false);document.body.classList.remove('formmode','cliente');
  $('#v').innerHTML=`<div class="auth"><div style="padding-top:48px;text-align:center">${MK('big')}<div class="logo" style="font-size:34px;margin-top:12px">Hair History</div><p class="mu">Elige cómo quieres entrar</p></div>
<div class="who"><button id="b-cliente" class="who-c" onclick="clienteAuth('nuevo')"><span class="who-i"><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4"/></svg></span><span><b>Soy cliente</b><small>Agenda tu cita desde casa</small></span><i class="mu">›</i></button>
<button id="b-login" class="who-c" onclick="loginView(true)"><span class="who-i"><svg viewBox="0 0 24 24"><path d="M6 3l12 12M18 3L6 15"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="19" r="2.5"/></svg></span><span><b>Soy de la estética</b><small>Entra a tu salón y tus clientes</small></span><i class="mu">›</i></button></div>
<div class="demo-row"><span class="mu">¿Quieres conocerla primero?</span><div class="two"><button class="btn o" id="b-demo" onclick="enterDemo('staff')">Demo estética</button><button class="btn o" id="b-demo-c" onclick="enterDemo('cliente')">Demo cliente</button></div>
<p class="mu" style="text-align:center;font-size:12.5px;margin:10px 8px 0">Los demos traen datos de ejemplo. Lo que hagas ahí no se guarda y no toca datos reales.</p></div></div>`}

function forgot(form){const e=(form.querySelector('[name=email]')||{}).value;if(!e||!/.+@.+\..+/.test(e)){toast('Escribe tu correo arriba y vuelve a tocar “Olvidé mi contraseña”');return}
  busy(1,'Enviando…');SB.auth.resetPasswordForEmail(e.trim(),{redirectTo:location.origin+location.pathname}).then(({error})=>{busy(0);toast(error?mxErr(error.message):'Si ese correo tiene cuenta, te enviamos un enlace para cambiar la contraseña')})}
function recoveryView(){navOn(false);$('#v').innerHTML=`<div class="auth"><div style="padding-top:56px;text-align:center">${MK('big')}<h1 style="margin-top:14px">Nueva contraseña</h1><p class="mu">Escribe la contraseña que usarás de ahora en adelante.</p></div>
<form onsubmit="return saveRecovery(event)" style="margin-top:14px">${inp('Nueva contraseña (mínimo 8 caracteres)','pass','',{type:'password',ac:'new-password'})}<button class="btn f" type="submit">Guardar y entrar</button></form></div>`}
async function saveRecovery(e){e.preventDefault();const p=new FormData(e.target).get('pass')||'';if(p.length<8){toast('La contraseña debe tener al menos 8 caracteres');return false}
  busy(1,'Guardando…');const {error}=await SB.auth.updateUser({password:p});busy(0);if(error){toast(mxErr(error.message));return false}
  toast('Contraseña actualizada ✓');location.hash='';setTimeout(()=>location.reload(),600);return false}

/* ---------- Cuenta de cliente: crear / entrar ---------- */
async function clienteAuth(mode,note){navOn(false);document.body.classList.remove('formmode','cliente');
  const head=`<div style="padding-top:40px;text-align:center">${MK('big')}<div class="logo" style="font-size:30px;margin-top:10px">${mode==='nuevo'?'Crea tu cuenta':'Bienvenida de nuevo'}</div><p class="mu" style="margin:4px 0 0">${mode==='nuevo'?'Para agendar tus citas desde casa':'Entra para ver y agendar tus citas'}</p></div>
<div class="seg"><button class="${mode==='nuevo'?'on':''}" onclick="clienteAuth('nuevo')">Crear cuenta</button><button class="${mode==='nuevo'?'':'on'}" onclick="clienteAuth('login')">Ya tengo cuenta</button></div>`;
  if(mode==='login'){$('#v').innerHTML=`<div class="auth">${head}${note?`<div class="card tip" style="margin-bottom:12px"><small>${note}</small></div>`:''}<form onsubmit="return clienteLogin(event)">${inp('Correo','email','',{type:'email',ac:'username'})}${inp('Contraseña','password','',{type:'password',ac:'current-password'})}<button class="btn f" type="submit">Entrar</button><button type="button" class="lnk" onclick="forgot(this.form)">Olvidé mi contraseña</button></form><button class="btn o f" style="margin-top:6px" onclick="loginView()">← Volver</button></div>`;return}
  $('#v').innerHTML=`<div class="auth">${head}<div style="text-align:center;padding:24px"><div class="spin" style="margin:auto"></div></div></div>`;
  let salons=[];try{const {data,error}=await SB.rpc('hairhistory_salones_reservas');if(error)throw error;salons=data||[]}catch(e){salons=null}
  if(salons===null||!salons.length){$('#v').innerHTML=`<div class="auth">${head}<div class="card" style="text-align:center"><b>${salons===null?'No pudimos cargar las estéticas':'Ninguna estética está recibiendo reservas por ahora'}</b><p class="mu" style="margin:6px 0 0">${salons===null?'Revisa tu conexión e inténtalo de nuevo.':'Pídele a tu estética que las active.'}</p></div><button class="btn o f" style="margin-top:12px" onclick="loginView()">← Volver</button></div>`;return}
  const pre=salons.find(s=>s.id===QS_SALON)||(salons.length===1?salons[0]:null);
  const salonF=pre?`<input type="hidden" name="salon" value="${esc(pre.id)}"><div class="card" style="margin:0 0 12px;padding:12px 14px"><small>Tu estética</small><div><b>${esc(pre.nombre)}</b></div></div>`
    :`<div class="f full"><span>Tu estética</span><select name="salon" aria-label="Tu estética"><option value="">Elige tu estética…</option>${salons.map(s=>`<option value="${esc(s.id)}">${esc(s.nombre)}</option>`).join('')}</select></div>`;
  $('#v').innerHTML=`<div class="auth">${head}<form onsubmit="return clienteSignup(event)">${salonF}${inp('Tu nombre','nombre','',{ac:'name',cap:'words'})}${inp('Teléfono (10 dígitos)','tel','',{type:'tel',im:'tel',ac:'tel'})}${inp('Correo','email','',{type:'email',ac:'username'})}${inp('Contraseña (mínimo 8 caracteres)','password','',{type:'password',ac:'new-password'})}
<label class="chk"><input type="checkbox" name="ok"><span>Acepto que la estética guarde mi nombre, teléfono y citas para atenderme.</span></label>
<button class="btn f" type="submit">Crear mi cuenta</button></form><button class="btn o f" style="margin-top:10px" onclick="loginView()">← Volver</button></div>`}
async function clienteLogin(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));busy(1,'Entrando…');
  const {error}=await SB.auth.signInWithPassword({email:(f.email||'').trim(),password:f.password});if(error){busy(0);toast(mxErr(error.message));return false}boot();return false}
async function clienteSignup(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  if(!f.salon){toast('Elige tu estética');return false}if(!(f.nombre||'').trim()){toast('Escribe tu nombre');return false}
  const dg=String(f.tel||'').replace(/\D/g,'');if(dg.length<10||dg.length>13){toast('Revisa tu teléfono: debe tener 10 dígitos');return false}
  if(!/.+@.+\..+/.test(f.email||'')){toast('Revisa tu correo');return false}if((f.password||'').length<8){toast('La contraseña debe tener al menos 8 caracteres');return false}
  if(!f.ok){toast('Marca la casilla para continuar');return false}
  busy(1,'Creando tu cuenta…');
  const {data,error}=await SB.auth.signUp({email:f.email.trim(),password:f.password,options:{data:{hh_reg:{salon:f.salon,nombre:f.nombre.trim(),telefono:f.tel.trim()}},emailRedirectTo:location.origin+location.pathname}});
  if(error){busy(0);toast(mxErr(error.message));return false}
  if(data&&data.session){return boot().then(()=>false)}
  busy(0);navOn(false);
  $('#v').innerHTML=`<div class="auth" style="text-align:center"><div style="padding-top:56px">${MK('big')}<h1 style="margin-top:14px">Revisa tu correo</h1><p class="mu" style="margin:8px 8px 18px">Te enviamos un enlace a <b>${esc(f.email.trim())}</b> para confirmar tu cuenta. Ábrelo y luego inicia sesión aquí.</p></div>
<button class="btn f" onclick="clienteAuth('login')">Ya confirmé, iniciar sesión</button><p class="mu" style="font-size:13px;margin:14px 8px 0">¿No llega? Revisa spam. Si ya tenías cuenta con ese correo, entra con “Ya tengo cuenta”.</p></div>`;return false}
// Cuenta creada pero sin estética: completar datos
async function clienteRegView(session){navOn(false);let salons=[];try{const r=await SB.rpc('hairhistory_salones_reservas');salons=r.data||[]}catch(e){}
  const pre=salons.find(s=>s.id===QS_SALON)||(salons.length===1?salons[0]:null);
  $('#v').innerHTML=`<div class="auth"><div style="padding-top:40px;text-align:center">${MK('big')}<h1 style="margin-top:12px">Un paso más</h1><p class="mu">Tu cuenta <b>${esc(session.user.email)}</b> aún no está en ninguna estética.</p></div>
<form onsubmit="return clienteComplete(event)" style="margin-top:10px">${pre?`<input type="hidden" name="salon" value="${esc(pre.id)}"><div class="card" style="margin:0 0 12px;padding:12px 14px"><small>Tu estética</small><div><b>${esc(pre.nombre)}</b></div></div>`:`<div class="f full"><span>Tu estética</span><select name="salon"><option value="">Elige tu estética…</option>${salons.map(s=>`<option value="${esc(s.id)}">${esc(s.nombre)}</option>`).join('')}</select></div>`}
${inp('Tu nombre','nombre','',{ac:'name',cap:'words'})}${inp('Teléfono (10 dígitos)','tel','',{type:'tel',im:'tel',ac:'tel'})}<button class="btn f" type="submit">Continuar</button></form>
<button class="btn o f" style="margin-top:10px" onclick="logout()">Cerrar sesión</button><p class="mu" style="text-align:center;font-size:12.5px;margin-top:12px">Si eres parte del equipo de una estética, pídele a la administradora que te agregue con este correo.</p></div>`}
async function clienteComplete(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(!f.salon){toast('Elige tu estética');return false}
  const dg=String(f.tel||'').replace(/\D/g,'');if(!(f.nombre||'').trim()||dg.length<10){toast('Escribe tu nombre y un teléfono de 10 dígitos');return false}
  busy(1,'Guardando…');const {error}=await SB.rpc('hairhistory_registrar_cuenta',{p_salon:f.salon,p_nombre:f.nombre.trim(),p_telefono:f.tel.trim()});if(error){busy(0);toast(error.message);return false}boot();return false}

/* =====================================================================
   MODO CLIENTA
   ===================================================================== */
async function clienteBoot(session){
  let {data,error}=await SB.rpc('hairhistory_mi_cuenta');if(error)throw error;let c=data&&data[0];
  const reg=(session.user.user_metadata||{}).hh_reg;
  if(!c&&reg&&reg.salon){const r=await SB.rpc('hairhistory_registrar_cuenta',{p_salon:reg.salon,p_nombre:reg.nombre,p_telefono:reg.telefono});
    if(r.error)toast(r.error.message);else{const r2=await SB.rpc('hairhistory_mi_cuenta');c=r2.data&&r2.data[0]}}
  if(!c){busy(0);return clienteRegView(session)}
  CL.cta={nombre:c.nombre,tel:c.telefono,salonId:c.salon_id,salon:c.salon_nombre,activas:c.reservas_activas,abre:c.hora_abre,cierra:c.hora_cierra,dias:c.dias_abierto||[],zona:c.zona||'America/Mexico_City',email:session.user.email};
  S.mode='cliente';S.me={id:session.user.id,nombre:c.nombre,rol:'cliente',email:session.user.email};S.salon={id:c.salon_id,nombre:c.salon_nombre};
  await Promise.all([clLoad(),clLoadEst()]);
  clNav();navOn(true);document.body.classList.add('cliente');
  if(!/^#\/c(\/|$|\?)/.test(location.hash))location.hash='#/c';
  window._in=true;await go();busy(0)}
function clNav(){const n=document.getElementById('nav');
  n.innerHTML=`<div class="sb-brand" id="sbb"></div><a href="#/c" id="n-c"><i><svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg></i>Mis citas</a><a href="#/c/nueva" id="n-cn" class="add"><i><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></i>Agendar</a><a href="#/c/cuenta" id="n-cc"><i><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg></i>Mi cuenta</a><div class="sb-user" id="sbu"></div>`;
  document.getElementById('sbb').innerHTML=MK()+`<div><div class="logo" style="font-size:19px">${esc(CL.cta.salon)}</div><small>Hair History</small></div>`;
  document.getElementById('sbu').innerHTML=`<div class="av" style="width:38px;height:38px;font-size:14px">${esc(ini(CL.cta.nombre))}</div><div><b>${esc(CL.cta.nombre)}</b><small>${DEMO?'Demo cliente':'Cliente'}</small></div>`}
function clNavStaff(){document.getElementById('nav').innerHTML=NAV_STAFF;document.body.classList.remove('cliente')}
async function clLoad(){const {data,error}=await SB.rpc('hairhistory_cliente_mis_citas');if(error)throw error;
  CL.citas=(data||[]).map(r=>({id:r.id,estado:r.estado,t:new Date(r.inicio),dur:r.duracion_min,svc:r.servicio,est:r.estilista_nombre,notas:r.notas,resp:r.respuesta,creado:new Date(r.creado_en)}))}
async function clLoadEst(){const {data,error}=await SB.rpc('hairhistory_cliente_estilistas');if(error)throw error;CL.est=data||[]}
async function clLoadOcupado(){const d0=zDay(new Date(),CZ()),{data,error}=await SB.rpc('hairhistory_cliente_ocupado',{p_desde:d0,p_hasta:addDay(d0,28)});if(error)throw error;
  CL.ocupado=(data||[]).map(r=>({est:r.estilista_id,a:new Date(r.inicio),b:new Date(r.fin)}))}
async function goCliente(keep){
  const [path0]=location.hash.slice(2).split('?'),[p,a]=path0.split('/');
  if(p!=='c'){location.hash='#/c';return}
  $('#toast').style.display='none';$('#lb').style.display='none';let h;
  if(a==='nueva'){if(!CL.cta.activas)h=clClosed();else{try{await clLoadOcupado()}catch(e){toast(e.message)}h=clNueva()}}
  else if(a==='cuenta')h=clCuenta();else h=clHome();
  document.body.classList.toggle('formmode',a==='nueva');
  $('#v').innerHTML=h;if(!keep)scrollTo(0,0);
  const n=a==='nueva'?'cn':a==='cuenta'?'cc':'c';document.querySelectorAll('nav a').forEach(x=>x.classList.toggle('on',x.id==='n-'+n))}
const clTop=()=>hd(`<div class="top"><div class="brand">${MK()}<div><div class="logo">${esc(CL.cta.salon)}</div><small>Reservas</small></div></div><a href="#/c/cuenta" aria-label="Mi cuenta"><div class="av" style="width:44px;height:44px">${esc(ini(CL.cta.nombre))}</div></a></div>`,'hhome');
const demoSwitchBar=()=>DEMO?`<div class="card demo"><div><b>Estás en el demo</b><small style="display:block">Lo que pidas aquí le llega a la estética del demo.</small></div><div class="da"><button class="btn sm" onclick="demoSwitch()">Ver como estética</button><button class="btn sm o" onclick="logout()">Salir del demo</button></div></div>`:'';
function clCard(x,big){const z=CZ(),end=new Date(x.t.getTime()+x.dur*6e4),fut=end>new Date(),canCancel=(x.estado==='pendiente'&&fut)||(x.estado==='confirmada'&&x.t>new Date(Date.now()+2*36e5));
  return `<div class="ccard ${x.estado}${big?' big':''}"><div class="cc-d"><b>${new Date(zDay(x.t,z)+'T12:00:00Z').toLocaleDateString('es-MX',{timeZone:'UTC',day:'numeric'})}</b><small>${new Date(zDay(x.t,z)+'T12:00:00Z').toLocaleDateString('es-MX',{timeZone:'UTC',month:'short'}).replace('.','')}</small></div>
<div class="cc-b"><b>${esc(x.svc)}</b><small>${esc(zLong(x.t,z))} · ${esc(zHm(x.t,z))}</small><small>Con ${esc(x.est||'Sin preferencia')}</small>${x.estado==='rechazada'&&x.resp?`<div class="cc-m"><b>La estética respondió:</b> ${esc(x.resp)}</div>`:''}${x.estado==='confirmada'&&x.resp?`<div class="cc-m">${esc(x.resp)}</div>`:''}
${x.estado==='pendiente'?`<small class="cc-w">Esperando que la estética la confirme. Te avisamos aquí.</small>`:''}
<div class="cc-a">${canCancel?`<button class="btn sm o" onclick="clCancel('${esc(x.id)}')">Cancelar${x.estado==='pendiente'?' solicitud':' cita'}</button>`:''}${x.estado==='confirmada'&&fut?`<button class="btn sm o" onclick="clIcs('${esc(x.id)}')">Agregar al calendario</button>`:''}${x.estado==='rechazada'?`<a class="btn sm" href="#/c/nueva">Pedir otro horario</a>`:''}</div></div>
<span class="pill ${x.estado}">${ESTC[x.estado]||x.estado}</span></div>`}
function clHome(){const now=new Date(),L=CL.citas,live=x=>new Date(x.t.getTime()+x.dur*6e4)>now&&['pendiente','confirmada'].includes(x.estado),
  prox=L.filter(live).sort((a,b)=>a.t-b.t),pas=L.filter(x=>!live(x)).sort((a,b)=>b.t-a.t).slice(0,10),pend=prox.filter(x=>x.estado==='pendiente');
  const ok=CL.ok;CL.ok='';
  return clTop()+`<h1>Hola, ${esc(CL.cta.nombre.split(' ')[0])}</h1><p class="mu" style="margin:0 0 14px">Aquí ves tus citas con ${esc(CL.cta.salon)}.</p>${demoSwitchBar()}
${ok?`<div class="card okc"><b>¡Solicitud enviada!</b><small style="display:block">La estética la revisará. Cuando la acepte, aparecerá aquí como “Confirmada”.</small></div>`:''}
${!CL.cta.activas?`<div class="card tip"><small>Esta estética no está recibiendo reservas en línea por ahora. Puedes llamarle para agendar.</small></div>`:''}
${prox.length?`<h2>${prox[0].estado==='pendiente'?'Tu solicitud':'Tu próxima cita'}</h2>${clCard(prox[0],true)}`:`<div class="card" style="text-align:center;padding:24px 16px"><b>No tienes citas próximas</b><p class="mu" style="margin:6px 0 0">Agenda tu siguiente visita en menos de un minuto.</p></div>`}
<a class="btn f" href="#/c/nueva" style="margin:14px 0 6px">Agendar una cita</a>
${prox.length>1?`<h2>Más citas</h2>${prox.slice(1).map(x=>clCard(x)).join('')}`:''}
${pas.length?`<h2>Anteriores</h2>${pas.map(x=>clCard(x)).join('')}`:''}
<p class="mu" style="text-align:center;font-size:12.5px;margin:22px 8px 0">${pend.length?'Las solicitudes quedan “por confirmar” hasta que la estética las acepte. ':''}Tu historial y tus fórmulas los guarda tu estilista.</p>`}
async function clCancel(id){const x=CL.citas.find(c=>c.id===id);if(!x||!confirm(x.estado==='pendiente'?'¿Cancelar esta solicitud?':'¿Cancelar tu cita? Si cambias de opinión tendrás que pedirla otra vez.'))return;
  busy(1,'Cancelando…');try{const {error}=await SB.rpc('hairhistory_cliente_cancelar',{p_id:id});if(error)throw error;await clLoad();busy(0);toast('Cancelada');go(true)}catch(e){busy(0);toast(e.message)}}
function clIcs(id){const x=CL.citas.find(c=>c.id===id);if(!x)return;const f=t=>t.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hair History//ES','BEGIN:VEVENT','UID:'+id+'@hairhistory','DTSTAMP:'+f(new Date()),'DTSTART:'+f(x.t),'DTEND:'+f(new Date(x.t.getTime()+x.dur*6e4)),'SUMMARY:'+(x.svc+' · '+CL.cta.salon).replace(/[,;\n]/g,' '),'DESCRIPTION:Con '+String(x.est||'').replace(/[,;\n]/g,' '),'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='cita-hair-history.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const clClosed=()=>hd('<a href="#/c" class="mu back">‹ Mis citas</a>','hprof')+`<h1>Agendar cita</h1><div class="card" style="text-align:center"><b>Reservas en pausa</b><p class="mu" style="margin:6px 0 0">${esc(CL.cta.salon)} no está recibiendo reservas en línea por ahora. Llámales para agendar.</p></div>`;

/* ---------- Agendar ---------- */
function clFreeSlots(day){const c=CL.cta,z=CZ(),dur=svcMin(NC.svc==='Otro'?'':NC.svc),out=[];
  if(!(c.dias||[]).includes(isoDow(day)))return {closed:true,slots:[]};
  const min=Date.now()+2*36e5+6e4,ests=CL.est.map(e=>e.user_id);
  for(let m=c.abre*60;m+dur<=c.cierra*60;m+=30){const s=zt(day,Math.floor(m/60),m%60,z),e=new Date(s.getTime()+dur*6e4);if(s.getTime()<min)continue;
    const libre=u=>!CL.ocupado.some(o=>o.est===u&&o.a<e&&o.b>s);
    if(NC.est?libre(NC.est):ests.some(libre))out.push([zHm(s,z),s.toISOString(),m])}
  return {closed:false,slots:out}}
function clNueva(){const c=CL.cta,z=CZ(),d0=zDay(new Date(),z),days=[];for(let i=0;i<28;i++)days.push(addDay(d0,i));
  const info={};days.forEach(dy=>{info[dy]=clFreeSlots(dy)});
  if(NC.date&&(!info[NC.date]||!info[NC.date].slots.length)){NC.date='';NC.time=''}
  if(NC.time&&NC.date&&!info[NC.date].slots.some(s=>s[1]===NC.time))NC.time='';
  const svcs=OPT.svc.filter(x=>x!=='Otro'),dur=svcMin(NC.svc==='Otro'?'':NC.svc),durT=dur>=60?(Math.floor(dur/60)+' h'+(dur%60?' '+dur%60+' min':'')):dur+' min';
  const ready=NC.svc&&NC.date&&NC.time;
  const dayBtn=dy=>{const i=info[dy],t=new Date(dy+'T12:00:00Z'),dis=i.closed||!i.slots.length;
    return `<button type="button" class="dy${NC.date===dy?' on':''}" ${dis?'disabled':`onclick="NC.date='${dy}';NC.time='';clR()"`}><small>${t.toLocaleDateString('es-MX',{timeZone:'UTC',weekday:'short'}).replace('.','')}</small><b>${t.getUTCDate()}</b><small>${i.closed?'cerrado':dis?'lleno':t.toLocaleDateString('es-MX',{timeZone:'UTC',month:'short'}).replace('.','')}</small></button>`};
  return hd('<a href="#/c" class="mu back">‹ Mis citas</a>','hform')+`<h1>Agendar cita</h1><p class="mu" style="margin:0 0 6px">Elige lo que necesitas. La estética confirmará tu cita.</p>
<div class="cl-form">
<div class="card"><b class="st">1. ¿Qué te quieres hacer?</b><select class="bigsel" aria-label="Servicio" onchange="NC.svc=this.value;NC.time='';clR()"><option value="">Elige un servicio…</option>${svcs.map(s=>`<option${NC.svc===s?' selected':''}>${esc(s)}</option>`).join('')}<option value="Otro"${NC.svc==='Otro'?' selected':''}>Otro / no estoy segura</option></select>
${NC.svc==='Otro'?`<input class="bigsel" style="margin-top:8px" placeholder="Cuéntanos qué buscas" maxlength="60" value="${esc(NC.otro)}" oninput="NC.otro=this.value">`:''}
${NC.svc?`<small class="mu" style="display:block;margin-top:8px">Duración aproximada: ${durT}. Tu estilista puede ajustarla.</small>`:''}</div>
<div class="card"><b class="st">2. ¿Con quién?</b><div class="chips wrap"><button type="button" class="chip${NC.est?'':' on'}" onclick="NC.est='';NC.time='';clR()">Sin preferencia</button>${CL.est.map(e=>`<button type="button" class="chip${NC.est===e.user_id?' on':''}" onclick="NC.est='${esc(e.user_id)}';NC.time='';clR()">${esc(e.nombre)}</button>`).join('')}</div></div>
<div class="card"><b class="st">3. ¿Qué día?</b>${NC.svc?`<div class="dstrip">${days.map(dayBtn).join('')}</div>`:'<small class="mu">Primero elige el servicio.</small>'}
${NC.date?`<b class="st" style="margin-top:14px;display:block">4. ¿A qué hora?</b><small class="mu" style="display:block;margin:2px 0 8px">${esc(zLong(new Date(NC.date+'T12:00:00Z'),'UTC'))}</small><div class="slots">${info[NC.date].slots.map(s=>`<button type="button" class="slot${NC.time===s[1]?' on':''}" onclick="NC.time='${s[1]}';clR()">${esc(s[0])}</button>`).join('')}</div>`:''}</div>
<div class="card"><b class="st">¿Algo que debamos saber? <span class="mu" style="font-weight:400">(opcional)</span></b><textarea rows="3" maxlength="300" placeholder="Referencias, cómo traes el cabello, qué te gustaría…" oninput="NC.notas=this.value" style="margin-top:8px">${esc(NC.notas)}</textarea></div>
</div>
<div class="bar"><button class="btn f" ${ready?'':'disabled'} onclick="clEnviar(this)">${ready?`Pedir cita · ${esc(zShort(new Date(NC.time),z))} ${esc(zHm(new Date(NC.time),z))}`:'Elige servicio, día y hora'}</button></div>`}
function clR(){const y=scrollY;$('#v').innerHTML=clNueva();scrollTo(0,y)}
async function clEnviar(btn){const svc=NC.svc==='Otro'?((NC.otro||'').trim()||'Otro (lo platico en la estética)'):NC.svc;if(!NC.svc||!NC.time)return;btn.disabled=true;busy(1,'Enviando tu solicitud…');
  try{const {error}=await SB.rpc('hairhistory_cliente_solicitar',{p_estilista:NC.est||null,p_servicio:svc,p_inicio:NC.time,p_duracion:svcMin(NC.svc==='Otro'?'':NC.svc),p_notas:(NC.notas||'').trim()});
    if(error)throw error;Object.assign(NC,{svc:'',otro:'',est:'',date:'',time:'',notas:''});await clLoad();busy(0);CL.ok='1';if(location.hash==='#/c')go();else location.hash='#/c'}
  catch(e){busy(0);btn.disabled=false;toast(mxErr(e.message));if(/ocupó/.test(e.message)){try{await clLoadOcupado()}catch(x){}NC.time='';clR()}}}
/* ---------- Mi cuenta ---------- */
function clCuenta(){const c=CL.cta;return hd('<a href="#/c" class="mu back">‹ Mis citas</a>','hprof')+`<h1>Mi cuenta</h1>${demoSwitchBar()}
<div class="card"><b>Mis datos</b><div class="row"><span>Correo</span><b>${esc(c.email)}</b></div><div class="row"><span>Estética</span><b>${esc(c.salon)}</b></div>
<form onsubmit="return clGuardar(event)" style="margin-top:10px">${inp('Nombre','nombre',c.nombre,{cap:'words'})}${inp('Teléfono','tel',c.tel,{type:'tel',im:'tel'})}<button class="btn o f" type="submit">Guardar</button></form></div>
<div class="card"><b>Cambiar contraseña</b><form onsubmit="return savePass(event)" style="margin-top:8px">${inp('Nueva contraseña (mínimo 8 caracteres)','pass','',{type:'password',ac:'new-password'})}<button class="btn o f" type="submit">Cambiar contraseña</button></form></div>
<div class="card"><b>Tu privacidad</b><p class="mu" style="margin:6px 0 0;font-size:13.5px">Aquí solo ves tus citas. Tu historial, fórmulas y fotos los guarda tu estilista y no aparecen en esta cuenta. Si quieres que borren tu cuenta o tus datos, pídeselo a la estética.</p></div>
<button class="btn o f" style="margin-top:12px" onclick="logout()">${DEMO?'Salir del demo':'Cerrar sesión'}</button><p class="mu" style="text-align:center">Hair History v${APP_V}</p>`}
async function clGuardar(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),dg=String(f.tel||'').replace(/\D/g,'');
  if(!(f.nombre||'').trim()||dg.length<10){toast('Escribe tu nombre y un teléfono de 10 dígitos');return false}
  busy(1,'Guardando…');const {error}=await SB.rpc('hairhistory_cliente_actualizar',{p_nombre:f.nombre.trim(),p_telefono:f.tel.trim()});busy(0);if(error){toast(error.message);return false}
  CL.cta.nombre=f.nombre.trim();CL.cta.tel=f.tel.trim();S.me.nombre=CL.cta.nombre;clNav();toast('Datos guardados ✓');return false}
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||typeof S==='undefined'||S.mode!=='cliente'||!window._in)return;
  if(!/^#\/c\/?$/.test(location.hash))return;try{await clLoad();go(true)}catch(e){}});

/* =====================================================================
   LADO DE LA ESTÉTICA: solicitudes
   ===================================================================== */
async function loadSolic(){try{const {data,error}=await SB.from('hairhistory_solicitudes').select('*').order('inicio');if(error)throw error;
  S.sol=(data||[]).map(r=>({id:r.id,cuentaId:r.cuenta_id,nombre:r.nombre,tel:r.telefono,estId:r.estilista_id,estNom:r.estilista_nombre,svc:r.servicio,dur:r.duracion_min,t:new Date(r.inicio),notas:r.notas,estado:r.estado,resp:r.respuesta,citaId:r.cita_id,por:r.resuelta_por_nombre,creado:new Date(r.creado_en)}));S.noSol=false}
  catch(e){S.sol=[];S.noSol=true}fillBadge()}
const solVig=()=>(S.sol||[]).filter(x=>x.estado==='pendiente'&&x.t>=new Date()).sort((a,b)=>a.t-b.t);
function fillBadge(){const a=document.getElementById('n-agenda');if(!a||S.mode==='cliente')return;a.querySelectorAll('.nb').forEach(x=>x.remove());const n=solVig().length;if(n){const b=document.createElement('b');b.className='nb';b.textContent=n>9?'9+':n;a.appendChild(b)}}
const solCardTop=()=>{const n=solVig().length;return n?`<a class="card sol" href="#/requests"><b class="sol-n">${n}</b><div><b>${n===1?'1 solicitud de cita por confirmar':n+' solicitudes de cita por confirmar'}</b><small>Tus clientes las pidieron desde la app</small></div><span class="mu">›</span></a>`:''};
const phoneDigits=p=>String(p||'').replace(/\D/g,'').slice(-10);
const waLink=(tel,txt)=>{const d=String(tel||'').replace(/\D/g,'');return 'https://wa.me/'+(d.length===10?'52'+d:d)+(txt?'?text='+encodeURIComponent(txt):'')};
function solItem(x){const old=x.t<new Date()&&x.estado==='pendiente',st=old?'cancelada':x.estado==='aceptada'?'agendada':x.estado==='rechazada'?'no_asistio':x.estado==='cancelada'?'cancelada':'pendiente',
  tx=old?'Ya pasó':{pendiente:'Por confirmar',aceptada:'Aceptada',rechazada:'Rechazada',cancelada:'Canceló'}[x.estado];
  return `<a class="cita sr${old||x.estado==='cancelada'?' cancelada':''}" href="#/request/${x.id}" style="color:inherit"><div class="ct"><b>${hm(x.t)}</b><small>${x.t.toLocaleDateString('es-MX',{weekday:'short',day:'numeric',month:'short'}).replace('.','')}</small></div><div class="cb"><b>${esc(x.nombre)}</b><small>${esc(x.svc)} · ${x.estId?esc(x.estNom||'Estilista'):'Sin preferencia'}</small></div><span class="pill ${st}">${tx}</span></a>`}
function requests(){const now=new Date(),vig=solVig(),ven=S.sol.filter(x=>x.estado==='pendiente'&&x.t<now),hist=S.sol.filter(x=>x.estado!=='pendiente').sort((a,b)=>b.creado-a.creado).slice(0,15);
  return hd('<a href="#/agenda" class="mu back">‹ Agenda</a>','hprof')+`<h1>Solicitudes</h1><p class="mu" style="margin:0 0 12px">Citas que pidieron tus clientes desde la app. No son citas hasta que las aceptes.</p>
${S.noSol?`<div class="card tip"><small>Las reservas en línea aún no están activadas en la base de datos. Falta ejecutar <b>08_clientes_y_reservas.sql</b> en Supabase.</small></div>`:''}
${vig.length?vig.map(solItem).join(''):`<div class="card" style="text-align:center"><b>No hay solicitudes por confirmar</b><p class="mu" style="margin:6px 0 0">Cuando una clienta pida cita, aparecerá aquí.</p></div>`}
${ven.length?`<h2>Sin responder (ya pasó la hora)</h2>${ven.map(solItem).join('')}`:''}${hist.length?`<h2>Respondidas</h2>${hist.map(solItem).join('')}`:''}`}
function requestView(id){const x=S.sol.find(s=>s.id===id);if(!x)return nf();const old=x.t<new Date(),pend=x.estado==='pendiente';
  const linked=S.clients.find(c=>c.cuentaId===x.cuentaId),pd=phoneDigits(x.tel),nm=sinAcento(x.nombre);
  const guess=linked||S.clients.find(c=>!c.cuentaId&&((pd.length===10&&phoneDigits(c.phone)===pd)||sinAcento(c.name)===nm));
  const cl=[...S.clients].sort((a,b)=>a.name.localeCompare(b.name,'es'));
  const cliSel=linked?`<input type="hidden" name="cli" value="${linked.id}"><div class="f full"><span>Expediente</span><div class="card" style="margin:0;padding:12px 14px"><b>${esc(linked.name)}</b><small style="display:block">Esta cuenta ya está enlazada a su expediente.</small></div></div>`
    :`<div class="f full"><span>Expediente de la clienta</span><select name="cli" aria-label="Expediente"><option value="__new"${guess?'':' selected'}>Crear expediente nuevo con estos datos</option>${cl.map(c=>`<option value="${c.id}"${c.cuentaId?' disabled':''}${guess&&guess.id===c.id?' selected':''}>${esc(c.name)}${c.phone?' · '+esc(c.phone):''}${guess&&guess.id===c.id?' (parece ser ella)':''}${c.cuentaId?' (ya tiene cuenta)':''}</option>`).join('')}</select></div>`;
  const team=activeTeam().map(m=>[m.user_id,m.nombre]),defEst=x.estId&&tm(x.estId)&&tm(x.estId).activo?x.estId:(activeTeam().some(m=>m.user_id===S.me.id)?S.me.id:(team[0]||[''])[0]);
  const hr=pad(x.t.getHours())+':'+pad(x.t.getMinutes());
  return hd('<a href="#/requests" class="mu back">‹ Solicitudes</a>','hprof')+`<h1>${esc(x.nombre)}</h1><p class="mu" style="margin:0 0 10px">${fLong(ld(x.t))} · ${hm(x.t)}</p>
<span class="pill ${pend?(old?'cancelada':'pendiente'):x.estado==='aceptada'?'agendada':x.estado==='rechazada'?'no_asistio':'cancelada'}">${pend?(old?'Ya pasó la hora':'Por confirmar'):{aceptada:'Aceptada',rechazada:'Rechazada',cancelada:'La clienta canceló'}[x.estado]}</span>
<div class="card" style="margin-top:14px"><div class="row"><span>Teléfono</span><b><a href="tel:${esc(x.tel)}">${esc(x.tel)}</a></b></div><div class="row"><span>Servicio</span><b>${esc(x.svc)}</b></div><div class="row"><span>Duración aprox.</span><b>${x.dur} min</b></div><div class="row"><span>Pidió a</span><b>${x.estId?esc(x.estNom||'Estilista'):'Sin preferencia'}</b></div>${x.notas?`<div class="row"><span>Notas de ella</span><b style="text-align:right;max-width:62%">${esc(x.notas)}</b></div>`:''}<div class="row"><span>Enviada</span><b>${x.creado.toLocaleDateString('es-MX',{day:'numeric',month:'short'})} ${hm(x.creado)}</b></div></div>
<a class="btn o f" href="${waLink(x.tel,'Hola '+x.nombre.split(' ')[0]+', te escribimos de '+S.salon.nombre)}" target="_blank" rel="noopener" style="margin-bottom:6px">Escribir por WhatsApp</a>
${pend?`<form onsubmit="return acceptSol(event,'${x.id}')"><h2>${old?'Rechazar solicitud':'Aceptar y agendar'}</h2>
${old?'':`<div class="card"><div class="fg2">${sel('Estilista','est',defEst,team)}${inp('Fecha','dt',ld(x.t),{type:'date'})}${sel('Hora','hr',hr,SLOTS)}${sel('Duración','dur',String(x.dur),DURS)}${sel('Servicio','svc',x.svc,OPT.svc,{full:1})}${cliSel}</div></div>`}
<div class="card"><label class="f full"><span>Mensaje para ella (opcional)</span><textarea name="resp" rows="2" maxlength="300" placeholder="${old?'Ej. Esa hora ya pasó, ¿te va otro día?':'Ej. ¡Te esperamos! Llega 5 minutos antes.'}"></textarea></label></div>
${old?'':'<button class="btn f" type="submit">Aceptar y agendar</button>'}<button class="btn ${old?'':'o '}f dng" type="button" style="margin-top:10px" onclick="rejectSol('${x.id}',this.form)">Rechazar</button></form>`
  :`${x.resp?`<div class="card"><small>Mensaje que le enviaste</small><div>${esc(x.resp)}</div></div>`:''}${x.por?`<p class="mu" style="font-size:13px">Respondida por ${esc(x.por)}.</p>`:''}${x.citaId&&S.citas.some(c=>c.id===x.citaId)?`<a class="btn f" href="#/cita/${x.citaId}">Ver la cita en la agenda</a>`:''}`}`}
async function acceptSol(e,id){e.preventDefault();const fd=fdata(e.target);if(!fd)return false;
  if(!fd.est||!fd.dt||!fd.hr||!fd.svc){toast('Completa estilista, fecha, hora y servicio');return false}
  const [Y,M,D]=fd.dt.split('-').map(Number),[H,Mi]=fd.hr.split(':').map(Number),t=new Date(Y,M-1,D,H,Mi),dur=parseInt(fd.dur||'60',10),end=new Date(t.getTime()+dur*6e4);
  const clash=S.citas.find(x=>x.estId===fd.est&&x.estado==='agendada'&&x.t<end&&cEnd(x)>t);
  if(clash&&!confirm(`${(tm(fd.est)||{}).nombre||'La estilista'} ya tiene una cita de ${hm(clash.t)} a ${hm(cEnd(clash))} (${cName(clash)}). ¿Aceptar de todas formas?`))return false;
  const btn=e.target.querySelector('button[type=submit]');btn.disabled=true;busy(1,'Agendando…');
  try{const {data,error}=await SB.rpc('hairhistory_aceptar_solicitud',{p_id:id,p_cliente:fd.cli&&fd.cli!=='__new'?fd.cli:null,p_estilista:fd.est,p_inicio:t.toISOString(),p_duracion:dur,p_servicio:fd.svc,p_respuesta:fd.resp||''});if(error)throw error;
    await Promise.all([loadSolic(),loadCitas(),loadData()]);busy(0);toast('Cita agendada ✓ La clienta ya la ve confirmada');AG.d=fd.dt;AG.m=fd.dt.slice(0,7);location.hash='#/cita/'+data}
  catch(err){busy(0);btn.disabled=false;toast('No se pudo aceptar: '+err.message)}return false}
async function rejectSol(id,form){const resp=(form&&form.resp?form.resp.value:'').trim();if(!confirm('¿Rechazar esta solicitud? Ella verá tu mensaje.'))return;busy(1,'Guardando…');
  try{const {error}=await SB.rpc('hairhistory_rechazar_solicitud',{p_id:id,p_respuesta:resp});if(error)throw error;await loadSolic();busy(0);toast('Solicitud rechazada');location.hash='#/requests'}catch(e){busy(0);toast(e.message)}}

/* ---------- Ajustes de reservas (administradora) ---------- */
const HRS=n=>{const h=n%12||12;return h+':00 '+(n<12||n===24?'am':'pm')};
function reservasCard(){const s=S.salon;if(S.noSol)return `<div class="card"><b>Reservas en línea</b><p class="mu" style="margin:6px 0 0;font-size:13.5px">Para activarlas, ejecuta <b>08_clientes_y_reservas.sql</b> en Supabase y recarga la app.</p></div>`;
  const dias=s.dias_abierto||[1,2,3,4,5,6],on=s.reservas_activas!==false,abre=s.hora_abre??9,cierra=s.hora_cierra??20,H=(a,b)=>Array.from({length:b-a+1},(_,i)=>[String(a+i),HRS(a+i)]);
  const url=location.origin+location.pathname+'?s='+s.id;
  return `<div class="card"><b>Reservas en línea</b><small style="display:block;margin-bottom:8px">Tus clientes crean su cuenta y piden cita desde casa. Tú aceptas o rechazas cada una; solo ven sus propias citas.</small>
<form onsubmit="return saveReservas(event)"><label class="chk"><input type="checkbox" name="act"${on?' checked':''}><span>Recibir solicitudes de cita en línea</span></label>
<div class="fg2">${sel('Abren a las','abre',String(abre),H(5,14))}${sel('Cierran a las','cierra',String(cierra),H(12,24))}</div>
<div class="f full"><span>Días que abren</span><div class="mchips">${DIAS_C.map((n,i)=>`<label class="mc"><input type="checkbox" name="dias" value="${i+1}"${dias.includes(i+1)?' checked':''}><i>${n}</i></label>`).join('')}</div></div>
<button class="btn o f" type="submit">Guardar horario</button></form>
${DEMO?'':`<div style="margin-top:14px"><b style="font-size:14.5px">Enlace para tus clientes</b><small style="display:block;margin:2px 0 6px">Mándaselo por WhatsApp o ponlo en tu Instagram. Abre directo la creación de cuenta.</small><input readonly value="${esc(url)}" onclick="this.select()" style="width:100%"><div class="two"><button class="btn sm o" type="button" onclick="copyLink('${esc(url)}')">Copiar enlace</button><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Agenda tu cita en '+s.nombre+' desde aquí: '+url)}">Compartir por WhatsApp</a></div></div>`}</div>`}
function copyLink(u){(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('Enlace copiado ✓')).catch(()=>{const i=document.querySelector('input[readonly]');if(i){i.select();document.execCommand&&document.execCommand('copy');toast('Enlace copiado ✓')}})}
async function saveReservas(e){e.preventDefault();const fd=new FormData(e.target),abre=+fd.get('abre'),cierra=+fd.get('cierra'),dias=fd.getAll('dias').map(Number).sort(),act=fd.get('act')==='on';
  if(!(cierra>abre)){toast('La hora de cierre debe ser después de la de apertura');return false}if(act&&!dias.length){toast('Elige al menos un día');return false}
  busy(1,'Guardando…');const row={reservas_activas:act,hora_abre:abre,hora_cierra:cierra,dias_abierto:dias};
  const {data,error}=await SB.from('hairhistory_salones').update(row).eq('id',S.salon.id).select('id');busy(0);
  if(error||!data||!data.length){toast(error?error.message:'No tienes permiso para cambiar esto');return false}
  Object.assign(S.salon,row);toast('Horario guardado ✓');return false}
