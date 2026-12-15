/* Hair History · js/demo.js · v9
   Cuentas DEMO (estética y cliente): un "Supabase de mentiras" que vive solo en la memoria
   de esta pestaña.
   - No se conecta a internet ni a tu Supabase: no puede leer ni modificar datos reales.
   - No hay correos ni contraseñas: por eso no hay nada que filtrar en GitHub.
   - Las dos vistas comparten los mismos datos de ejemplo: lo que pide la "cliente" le llega
     a la "estética" al cambiar de vista.
   - Al cerrar la pestaña o salir del demo, todo desaparece.
   Las reglas replican las de sql/08_clientes_y_reservas.sql. */
window.HH_DEMO=(function(){
const err=m=>({message:m});
const ago=n=>new Date(Date.now()-n*864e5).toISOString();
const rid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const clone=x=>JSON.parse(JSON.stringify(x));
function client(kind){
  let role=kind==='cliente'?'cliente':'staff';
  const db={
    salones:[{id:'DEMO',nombre:'Estética Rosé (demo)',reservas_activas:true,hora_abre:9,hora_cierra:20,dias_abierto:[1,2,3,4,5,6],zona:'America/Mexico_City'}],
    staff:[
      {user_id:'demo-admin',salon_id:'DEMO',nombre:'Ana Torres',rol:'admin',activo:true,creado_en:ago(90),email:'demo@hairhistory.app'},
      {user_id:'demo-mariana',salon_id:'DEMO',nombre:'Mariana López',rol:'estilista',activo:true,creado_en:ago(80),email:'mariana@demo'}],
    clientes:[],visitas:[],citas:[],ventas:[],cuentas:[],solicitudes:[]};
  const files={};
  const T={hairhistory_salones:'salones',hairhistory_staff:'staff',hairhistory_clientes:'clientes',hairhistory_visitas:'visitas',hairhistory_citas:'citas',hairhistory_ventas:'ventas',hairhistory_solicitudes:'solicitudes',hairhistory_cuentas:'cuentas'};
  const me=()=>db.staff.find(s=>s.user_id==='demo-admin');
  const CU='demo-cliente';
  const cuenta=()=>db.cuentas.find(c=>c.user_id===CU);
  const salon=()=>db.salones[0];
  const vSvc=v=>(v.datos||{}).svc||'';
  const nowMs=()=>Date.now();
  const zone=()=>salon().zona;
  const ov=(a0,a1,b0,b1)=>a0<b1&&a1>b0;
  const citaFin=c=>new Date(c.inicio).getTime()+c.duracion_min*6e4;

  function builder(table){
    const t=T[table];let op='select',payload=null,filters=[],single=false,range=null,ord=[];
    const b={
      select(){return b},order(c){ord.push(c);return b},range(a,z){range=[a,z];return b},
      eq(k,v){filters.push(r=>r[k]===v);return b},neq(k,v){filters.push(r=>r[k]!==v);return b},
      maybeSingle(){single=true;return b},
      insert(p){op='insert';payload=p;return b},upsert(p){op='upsert';payload=p;return b},
      update(p){op='update';payload=p;return b},delete(){op='delete';return b},
      then(res,rej){return Promise.resolve().then(run).then(res,rej)}};
    function run(){
      if(!t)return {data:null,error:err('tabla desconocida')};
      if(role!=='staff'){ // la clienta no puede leer ni escribir tablas (igual que en Supabase)
        if(op==='select')return single?{data:null,error:null}:{data:[],error:null};
        return {data:null,error:err('permission denied for table '+table)}}
      const m=me();let rows=db[t];
      if(op==='select'){
        let r=rows.filter(x=>filters.every(f=>f(x)));
        for(let i=ord.length-1;i>=0;i--){const c=ord[i];r=[...r].sort((a,z)=>a[c]>z[c]?1:a[c]<z[c]?-1:0)}
        if(range)r=r.slice(range[0],range[1]+1);
        return single?{data:r[0]?clone(r[0]):null,error:null}:{data:clone(r),error:null}}
      if(op==='insert'){
        const arr=Array.isArray(payload)?payload:[payload];
        for(const p of arr){
          const row={...clone(p),creado_en:new Date().toISOString()};
          if(t==='clientes'){row.salon_id='DEMO';row.creado_por=m.user_id;row.creado_por_nombre=m.nombre;row.cuenta_user_id=null}
          else if(t==='visitas'){if(!db.clientes.find(c=>c.id===row.cliente_id))return {data:null,error:err('cliente inválido')};row.salon_id='DEMO';row.estilista_id=m.user_id;row.estilista_nombre=m.nombre}
          else if(t==='citas'){if(!db.clientes.find(c=>c.id===row.cliente_id))return {data:null,error:err('cliente inválido')};
            const e=db.staff.find(x=>x.user_id===row.estilista_id&&x.activo);if(!e)return {data:null,error:err('La estilista no está activa en este salón')};
            row.salon_id='DEMO';row.creado_por=m.user_id;row.creado_por_nombre=m.nombre;row.estilista_nombre=e.nombre;row.estado=row.estado||'agendada';row.visita_id=row.visita_id||null}
          else if(t==='ventas'){const v=db.visitas.find(x=>x.id===row.visita_id);if(!v)return {data:null,error:err('visita inválida')};
            row.salon_id='DEMO';row.estilista_id=v.estilista_id;row.fecha=v.fecha;row.servicio=vSvc(v)}
          else return {data:null,error:err('No permitido en el demo')};
          db[t].push(row)}
        return {data:null,error:null}}
      if(op==='upsert'&&t==='ventas'){
        const arr=Array.isArray(payload)?payload:[payload];
        for(const p of arr){const v=db.visitas.find(x=>x.id===p.visita_id);if(!v)return {data:null,error:err('visita inválida')};
          const r=db.ventas.find(x=>x.visita_id===p.visita_id);
          if(r){r.monto=p.monto;r.metodo=p.metodo;r.fecha=v.fecha;r.servicio=vSvc(v)}
          else db.ventas.push({visita_id:p.visita_id,salon_id:'DEMO',estilista_id:v.estilista_id,fecha:v.fecha,servicio:vSvc(v),monto:p.monto,metodo:p.metodo,creado_en:new Date().toISOString()})}
        return {data:null,error:null}}
      if(op==='update'){
        if(t==='solicitudes'||t==='cuentas')return {data:null,error:err('permission denied for table '+table)};
        const hit=rows.filter(x=>filters.every(f=>f(x)));
        let pl=clone(payload);
        if(t==='clientes')delete pl.cuenta_user_id;
        if(t==='salones'){const o={};['nombre','reservas_activas','hora_abre','hora_cierra','dias_abierto'].forEach(k=>{if(k in pl)o[k]=pl[k]});pl=o}
        if(t==='citas'&&pl.estilista_id){const e=db.staff.find(z=>z.user_id===pl.estilista_id&&z.activo);if(e)pl.estilista_nombre=e.nombre}
        hit.forEach(x=>Object.assign(x,pl,{actualizado_en:new Date().toISOString()}));
        if(t==='visitas')hit.forEach(v=>{const s=db.ventas.find(x=>x.visita_id===v.id);if(s){s.fecha=v.fecha;s.servicio=vSvc(v)}});
        return {data:hit.map(x=>({id:x.id})),error:null}}
      if(op==='delete'){
        if(t==='solicitudes'||t==='cuentas'||t==='salones'||t==='staff')return {data:null,error:err('permission denied for table '+table)};
        const hit=rows.filter(x=>filters.every(f=>f(x))),ids=new Set(hit.map(x=>x.id||x.visita_id));
        db[t]=db[t].filter(x=>!ids.has(x.id||x.visita_id));
        if(t==='clientes'){const vs=new Set(db.visitas.filter(v=>ids.has(v.cliente_id)).map(v=>v.id));
          db.visitas=db.visitas.filter(v=>!ids.has(v.cliente_id));db.ventas=db.ventas.filter(v=>!vs.has(v.visita_id));db.citas=db.citas.filter(c=>!ids.has(c.cliente_id))}
        if(t==='visitas'){db.ventas=db.ventas.filter(v=>!ids.has(v.visita_id));db.citas.forEach(c=>{if(ids.has(c.visita_id))c.visita_id=null})}
        if(t==='citas')db.solicitudes.forEach(s=>{if(ids.has(s.cita_id))s.cita_id=null});
        return {data:hit.map(x=>({id:x.id||x.visita_id})),error:null}}
      return {data:null,error:err('operación no soportada')}}
    return b}

  /* ---- ayudas de las reglas de reservas ---- */
  const libre=(est,a,dur)=>!db.citas.some(c=>c.estado==='agendada'&&c.estilista_id===est&&ov(new Date(c.inicio).getTime(),citaFin(c),a,a+dur*6e4));
  const localParts=ms=>{const o=zOff(zone(),ms),d=new Date(ms+o);return {dow:d.getUTCDay()||7,min:d.getUTCHours()*60+d.getUTCMinutes(),mm:d.getUTCMinutes()}};
  const estadoCl=(c)=>c.estado==='agendada'?'confirmada':c.estado;
  function mapaSol(q){const c=q.cita_id?db.citas.find(x=>x.id===q.cita_id):null;
    return {id:q.id,estado:c?estadoCl(c):q.estado==='aceptada'?'cancelada':q.estado,inicio:c?c.inicio:q.inicio,duracion_min:c?c.duracion_min:q.duracion_min,servicio:c?c.servicio:q.servicio,
      estilista_nombre:(!q.estilista_id&&!c)?'Sin preferencia':(c?c.estilista_nombre:q.estilista_nombre),notas:q.notas,respuesta:q.respuesta,creado_en:q.creado_en}}

  const rpcs={
    hairhistory_equipo:()=>clone(db.staff),
    hairhistory_cambiar_mi_nombre:a=>{me().nombre=a.p_nombre},
    hairhistory_agregar_estilista:a=>{if(db.staff.some(s=>s.email===a.p_email))throw err('Esa persona ya está en el equipo');db.staff.push({user_id:'demo-'+a.p_email,salon_id:'DEMO',nombre:a.p_nombre,rol:'estilista',activo:true,creado_en:new Date().toISOString(),email:a.p_email})},
    hairhistory_estado_estilista:a=>{const s=db.staff.find(x=>x.user_id===a.p_user);if(s)s.activo=a.p_activo},
    hairhistory_salones_reservas:()=>db.salones.filter(s=>s.reservas_activas).map(s=>({id:s.id,nombre:s.nombre})),
    hairhistory_registrar_cuenta:a=>{if(role==='staff')throw err('Esta cuenta es del equipo de una estética, no de una clienta');
      const c=cuenta();if(c){c.nombre=a.p_nombre;c.telefono=a.p_telefono}else db.cuentas.push({user_id:CU,salon_id:'DEMO',nombre:a.p_nombre,telefono:a.p_telefono})},
    hairhistory_mi_cuenta:()=>{if(role!=='cliente')return [];const c=cuenta();if(!c)return [];const s=salon();
      return [{nombre:c.nombre,telefono:c.telefono,salon_id:s.id,salon_nombre:s.nombre,reservas_activas:s.reservas_activas,hora_abre:s.hora_abre,hora_cierra:s.hora_cierra,dias_abierto:s.dias_abierto,zona:s.zona}]},
    hairhistory_cliente_estilistas:()=>{if(!cuenta())return [];return db.staff.filter(s=>s.activo).map(s=>({user_id:s.user_id,nombre:s.nombre}))},
    hairhistory_cliente_ocupado:()=>{if(!cuenta())throw err('Primero crea tu cuenta de cliente');
      return db.citas.filter(c=>c.estado==='agendada'&&c.estilista_id).map(c=>({estilista_id:c.estilista_id,inicio:c.inicio,fin:new Date(citaFin(c)).toISOString()}))},
    hairhistory_cliente_solicitar:a=>{
      const c=cuenta();if(!c)throw err('Primero crea tu cuenta de cliente');const s=salon();
      if(!s.reservas_activas)throw err('Esta estética no está recibiendo reservas en línea por ahora');
      const serv=String(a.p_servicio||'').trim(),notas=String(a.p_notas||'').trim(),dur=a.p_duracion,ini=new Date(a.p_inicio).getTime();
      if(!serv||serv.length>80)throw err('Elige el servicio');if(notas.length>300)throw err('Las notas pueden tener máximo 300 letras');
      if(!(dur>=15&&dur<=240))throw err('Duración inválida');
      if(!(ini>=nowMs()+2*36e5))throw err('Elige un horario con al menos 2 horas de anticipación');
      if(ini>nowMs()+60*864e5)throw err('Solo puedes agendar con 60 días de anticipación');
      const lp=localParts(ini);if(lp.mm%15)throw err('Horario inválido');
      if(!s.dias_abierto.includes(lp.dow))throw err('La estética no abre ese día');
      if(lp.min<s.hora_abre*60||lp.min+dur>s.hora_cierra*60)throw err('Ese horario está fuera del horario de la estética');
      if(db.solicitudes.filter(q=>q.cuenta_id===CU&&q.estado==='pendiente').length>=3)throw err('Ya tienes 3 solicitudes esperando respuesta. Espera a que la estética las confirme.');
      const mine=db.solicitudes.some(q=>{if(q.cuenta_id!==CU)return false;const ci=q.cita_id?db.citas.find(x=>x.id===q.cita_id):null;
        if(!(q.estado==='pendiente'||(q.estado==='aceptada'&&ci&&ci.estado==='agendada')))return false;
        const a0=new Date(ci?ci.inicio:q.inicio).getTime(),a1=a0+(ci?ci.duracion_min:q.duracion_min)*6e4;return ov(a0,a1,ini,ini+dur*6e4)});
      if(mine)throw err('Ya tienes una cita o solicitud en ese horario');
      let nom='';
      if(a.p_estilista){const e=db.staff.find(x=>x.user_id===a.p_estilista&&x.activo);if(!e)throw err('Esa estilista no está disponible');nom=e.nombre;
        if(!libre(a.p_estilista,ini,dur))throw err('Ese horario ya se ocupó. Elige otro.')}
      else if(!db.staff.some(x=>x.activo&&libre(x.user_id,ini,dur)))throw err('Ese horario ya se ocupó. Elige otro.');
      const id=rid();db.solicitudes.push({id,salon_id:'DEMO',cuenta_id:CU,nombre:c.nombre,telefono:c.telefono,estilista_id:a.p_estilista||null,estilista_nombre:nom,servicio:serv,duracion_min:dur,inicio:new Date(ini).toISOString(),notas,estado:'pendiente',respuesta:'',cita_id:null,resuelta_por:null,resuelta_por_nombre:'',creado_en:new Date().toISOString(),actualizado_en:new Date().toISOString()});
      return id},
    hairhistory_cliente_mis_citas:()=>{if(role!=='cliente')return [];
      const out=db.solicitudes.filter(q=>q.cuenta_id===CU).map(mapaSol),linked=new Set(db.clientes.filter(k=>k.cuenta_user_id===CU).map(k=>k.id));
      db.citas.filter(c=>linked.has(c.cliente_id)&&!db.solicitudes.some(q=>q.cita_id===c.id)).forEach(c=>out.push({id:c.id,estado:estadoCl(c),inicio:c.inicio,duracion_min:c.duracion_min,servicio:c.servicio,estilista_nombre:c.estilista_nombre,notas:'',respuesta:'',creado_en:c.creado_en}));
      return out.sort((a,b)=>new Date(b.inicio)-new Date(a.inicio)).slice(0,100)},
    hairhistory_cliente_cancelar:a=>{const id=a.p_id,q=db.solicitudes.find(x=>x.id===id&&x.cuenta_id===CU);
      if(q){if(q.estado==='pendiente'){q.estado='cancelada';return}
        if(q.estado==='aceptada'&&q.cita_id){const c=db.citas.find(x=>x.id===q.cita_id);
          if(c&&c.estado==='agendada'&&new Date(c.inicio).getTime()>nowMs()+2*36e5){c.estado='cancelada';return}
          throw err('Con menos de 2 horas de anticipación ya no se puede cancelar desde la app. Llama a la estética.')}
        throw err('Esta solicitud ya no se puede cancelar')}
      const linked=new Set(db.clientes.filter(k=>k.cuenta_user_id===CU).map(k=>k.id)),c=db.citas.find(x=>x.id===id&&linked.has(x.cliente_id));
      if(c&&c.estado==='agendada'){if(new Date(c.inicio).getTime()>nowMs()+2*36e5){c.estado='cancelada';return}throw err('Con menos de 2 horas de anticipación ya no se puede cancelar desde la app. Llama a la estética.')}
      throw err('No se puede cancelar esta cita desde la app. Llama a la estética.')},
    hairhistory_cliente_actualizar:a=>{const c=cuenta();if(!c)throw err('Primero crea tu cuenta de cliente');c.nombre=a.p_nombre;c.telefono=a.p_telefono},
    hairhistory_aceptar_solicitud:a=>{
      if(role!=='staff')throw err('Solo el equipo de la estética puede hacer esto');
      const q=db.solicitudes.find(x=>x.id===a.p_id);if(!q)throw err('No encontramos esa solicitud');if(q.estado!=='pendiente')throw err('Esta solicitud ya fue atendida');
      const serv=String(a.p_servicio||'').trim();if(!serv||serv.length>80)throw err('Elige el servicio');
      const e=db.staff.find(x=>x.user_id===a.p_estilista&&x.activo);if(!e)throw err('Esa estilista no está activa en tu salón');
      let cid=a.p_cliente;
      if(!cid){const k=db.clientes.find(x=>x.cuenta_user_id===q.cuenta_id);if(k)cid=k.id;else{cid=rid();
        db.clientes.push({id:cid,salon_id:'DEMO',creado_por:'demo-admin',creado_por_nombre:me().nombre,cuenta_user_id:null,creado_en:new Date().toISOString(),
          datos:{name:q.nombre,phone:q.telefono,email:'demo-cliente@hairhistory.app',bday:'',notes:'',avatar:'',hair:{},pref:{allergies:'',instructions:''},reg:new Date().toISOString().slice(0,10)}})}}
      else{const k=db.clientes.find(x=>x.id===cid);if(!k)throw err('Esa clienta no existe en tu salón');
        if(k.cuenta_user_id&&k.cuenta_user_id!==q.cuenta_id)throw err('Esa clienta ya está enlazada con otra cuenta');
        if(db.clientes.some(x=>x.cuenta_user_id===q.cuenta_id&&x.id!==cid))throw err('Esa cuenta ya está enlazada con otra clienta de tu salón')}
      const k=db.clientes.find(x=>x.id===cid);if(!k.cuenta_user_id)k.cuenta_user_id=q.cuenta_id;
      const citaId=rid();db.citas.push({id:citaId,salon_id:'DEMO',cliente_id:cid,estilista_id:e.user_id,estilista_nombre:e.nombre,inicio:new Date(a.p_inicio).toISOString(),duracion_min:a.p_duracion,servicio:serv,
        notas:q.notas?'Pedido por la clienta: '+q.notas:'',estado:'agendada',visita_id:null,creado_por:'demo-admin',creado_por_nombre:me().nombre,creado_en:new Date().toISOString()});
      Object.assign(q,{estado:'aceptada',cita_id:citaId,respuesta:String(a.p_respuesta||'').trim(),resuelta_por:'demo-admin',resuelta_por_nombre:me().nombre,actualizado_en:new Date().toISOString()});
      return citaId},
    hairhistory_rechazar_solicitud:a=>{if(role!=='staff')throw err('Solo el equipo de la estética puede hacer esto');
      const q=db.solicitudes.find(x=>x.id===a.p_id);if(!q)throw err('No encontramos esa solicitud');if(q.estado!=='pendiente')throw err('Esta solicitud ya fue atendida');
      Object.assign(q,{estado:'rechazada',respuesta:String(a.p_respuesta||'').trim(),resuelta_por:'demo-admin',resuelta_por_nombre:me().nombre,actualizado_en:new Date().toISOString()})}
  };
  const url=p=>files[p]||'';
  const sessionNow=()=>role==='staff'?{user:{id:'demo-admin',email:'demo@hairhistory.app',user_metadata:{}}}:{user:{id:CU,email:'demo-cliente@hairhistory.app',user_metadata:{}}};
  return {
    _role:()=>role,_setRole:r=>{role=r==='cliente'?'cliente':'staff'},
    /* Deja a la primera clienta de ejemplo con cuenta y algunas citas, para que la vista de cliente no esté vacía */
    _seedCliente(){if(cuenta())return;const cnt=id=>db.citas.filter(c=>c.cliente_id===id).length,staffN=new Set(db.staff.map(x=>x.nombre.toLowerCase())),k=[...db.clientes].filter(c=>!staffN.has(String(c.datos.name).toLowerCase())).sort((a,b)=>cnt(a.id)-cnt(b.id))[0];if(!k)return;const z=zone(),d0=zDay(new Date(),z);
      const at=(n,h,mi)=>{let day=addDay(d0,n);if(isoDow(day)===7)day=addDay(day,1);return zt(day,h,mi,z).toISOString()};
      db.cuentas.push({user_id:CU,salon_id:'DEMO',nombre:k.datos.name,telefono:k.datos.phone||'443 123 4567'});k.cuenta_user_id=CU;
      const est=db.staff[1],iso=new Date().toISOString();
      const c1={id:rid(),salon_id:'DEMO',cliente_id:k.id,estilista_id:est.user_id,estilista_nombre:est.nombre,inicio:at(4,11,0),duracion_min:120,servicio:'Tinte (color completo)',notas:'',estado:'agendada',visita_id:null,creado_por:'demo-admin',creado_por_nombre:'Ana Torres',creado_en:iso};
      const c2={id:rid(),salon_id:'DEMO',cliente_id:k.id,estilista_id:est.user_id,estilista_nombre:est.nombre,inicio:at(-24,12,0),duracion_min:60,servicio:'Corte',notas:'',estado:'atendida',visita_id:null,creado_por:'demo-admin',creado_por_nombre:'Ana Torres',creado_en:iso};
      db.citas.push(c1,c2);
      const base={salon_id:'DEMO',cuenta_id:CU,nombre:k.datos.name,telefono:k.datos.phone||'443 123 4567',resuelta_por:null,resuelta_por_nombre:'',actualizado_en:iso,creado_en:ago(3)};
      db.solicitudes.push({...base,id:rid(),estilista_id:est.user_id,estilista_nombre:est.nombre,servicio:'Tinte (color completo)',duracion_min:120,inicio:c1.inicio,notas:'Quiero un tono un poco más claro',estado:'aceptada',respuesta:'¡Te esperamos! Llega 5 minutos antes.',cita_id:c1.id,resuelta_por:'demo-admin',resuelta_por_nombre:'Ana Torres'});
      db.solicitudes.push({...base,id:rid(),estilista_id:null,estilista_nombre:'',servicio:'Matiz / gloss',duracion_min:60,inicio:at(9,12,0),notas:'',estado:'pendiente',respuesta:'',cita_id:null,creado_en:ago(1)});
      db.solicitudes.push({...base,id:rid(),estilista_id:null,estilista_nombre:'',servicio:'Balayage',duracion_min:180,inicio:at(2,10,0),notas:'',estado:'rechazada',respuesta:'Ese día salimos temprano, ¿te va el jueves por la tarde?',cita_id:null,resuelta_por:'demo-admin',resuelta_por_nombre:'Ana Torres',creado_en:ago(5)});
      // y una solicitud de otra persona, para que la estética vea una bandeja con más de una
      db.cuentas.push({user_id:'demo-otra',salon_id:'DEMO',nombre:'Paola Méndez',telefono:'443 555 0188'});
      db.solicitudes.push({id:rid(),salon_id:'DEMO',cuenta_id:'demo-otra',nombre:'Paola Méndez',telefono:'443 555 0188',estilista_id:'demo-admin',estilista_nombre:'Ana Torres',servicio:'Corte + tinte',duracion_min:150,inicio:at(6,16,0),notas:'Es mi primera vez con ustedes',estado:'pendiente',respuesta:'',cita_id:null,resuelta_por:null,resuelta_por_nombre:'',creado_en:ago(0),actualizado_en:iso})},
    auth:{
      async getSession(){return {data:{session:sessionNow()}}},
      async signInWithPassword(){return {error:err('El demo no usa contraseña')}},
      async signUp(){return {data:{session:null},error:null}},
      async resetPasswordForEmail(){return {error:null}},
      async signOut(){return {}},
      async updateUser(){return {error:null}}},
    from:builder,
    async rpc(fn,a){
      const f=rpcs[fn];if(!f)return {error:err('función no disponible en el demo')};
      const staffOnly=['hairhistory_equipo','hairhistory_cambiar_mi_nombre','hairhistory_agregar_estilista','hairhistory_estado_estilista'];
      try{if(staffOnly.includes(fn)&&role!=='staff')throw err('Solo la administradora puede hacer esto');return {data:f(a||{})??null,error:null}}
      catch(e){return {data:null,error:e}}},
    storage:{from(){return{
      async upload(p,blob){if(files[p])try{URL.revokeObjectURL(files[p])}catch(e){}files[p]=URL.createObjectURL(blob);return {error:null}},
      async remove(l){l.forEach(p=>{if(files[p])try{URL.revokeObjectURL(files[p])}catch(e){}delete files[p]});return {error:null}},
      async createSignedUrls(l){return {data:l.map(p=>({path:p,signedUrl:url(p)||null}))}},
      async createSignedUrl(p){return {data:{signedUrl:url(p)}}}}}}};
}
return {client};
})();
