/* Hair History · js/demo.js · v8
   Cuenta DEMO: un "Supabase de mentiras" que vive solo en la memoria de esta pestaña.
   - No se conecta a internet ni a tu Supabase: no puede leer ni modificar datos reales.
   - No hay correos ni contraseñas: por eso no hay nada que filtrar en GitHub.
   - Al cerrar la pestaña o salir del demo, todo desaparece. */
window.HH_DEMO=(function(){
const err=m=>({message:m});
const ago=n=>new Date(Date.now()-n*864e5).toISOString();
function client(){
  const db={
    salones:[{id:'DEMO',nombre:'Estética Rosé (demo)'}],
    staff:[
      {user_id:'demo-admin',salon_id:'DEMO',nombre:'Ana Torres',rol:'admin',activo:true,creado_en:ago(90),email:'demo@hairhistory.app'},
      {user_id:'demo-mariana',salon_id:'DEMO',nombre:'Mariana López',rol:'estilista',activo:true,creado_en:ago(80),email:'mariana@demo'}],
    clientes:[],visitas:[],citas:[],ventas:[]};
  const files={};let signed=false;
  const T={hairhistory_salones:'salones',hairhistory_staff:'staff',hairhistory_clientes:'clientes',hairhistory_visitas:'visitas',hairhistory_citas:'citas',hairhistory_ventas:'ventas'};
  const me=()=>db.staff.find(s=>s.user_id==='demo-admin');
  const clone=x=>JSON.parse(JSON.stringify(x));
  const vSvc=v=>(v.datos||{}).svc||'';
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
      const m=me();let rows=db[t];
      if(!t)return {data:null,error:err('tabla desconocida')};
      if(op==='select'){
        let r=rows.filter(x=>filters.every(f=>f(x)));
        ord.forEach(c=>{});
        for(let i=ord.length-1;i>=0;i--){const c=ord[i];r=[...r].sort((a,z)=>a[c]>z[c]?1:a[c]<z[c]?-1:0)}
        if(range)r=r.slice(range[0],range[1]+1);
        return single?{data:r[0]?clone(r[0]):null,error:null}:{data:clone(r),error:null}}
      if(op==='insert'){
        const arr=Array.isArray(payload)?payload:[payload];
        for(const p of arr){
          const row={...clone(p),creado_en:new Date().toISOString()};
          if(t==='clientes'){row.salon_id='DEMO';row.creado_por=m.user_id;row.creado_por_nombre=m.nombre}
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
        const hit=rows.filter(x=>filters.every(f=>f(x)));
        if(t==='citas'&&payload.estilista_id){const e=db.staff.find(z=>z.user_id===payload.estilista_id&&z.activo);if(e)payload={...payload,estilista_nombre:e.nombre}}
        hit.forEach(x=>Object.assign(x,clone(payload),{actualizado_en:new Date().toISOString()}));
        if(t==='visitas')hit.forEach(v=>{const s=db.ventas.find(x=>x.visita_id===v.id);if(s){s.fecha=v.fecha;s.servicio=vSvc(v)}});
        return {data:hit.map(x=>({id:x.id})),error:null}}
      if(op==='delete'){
        const hit=rows.filter(x=>filters.every(f=>f(x))),ids=new Set(hit.map(x=>x.id||x.visita_id));
        db[t]=db[t].filter(x=>!ids.has(x.id||x.visita_id));
        if(t==='clientes'){const vs=new Set(db.visitas.filter(v=>ids.has(v.cliente_id)).map(v=>v.id));
          db.visitas=db.visitas.filter(v=>!ids.has(v.cliente_id));db.ventas=db.ventas.filter(v=>!vs.has(v.visita_id));db.citas=db.citas.filter(c=>!ids.has(c.cliente_id))}
        if(t==='visitas'){db.ventas=db.ventas.filter(v=>!ids.has(v.visita_id));db.citas.forEach(c=>{if(ids.has(c.visita_id))c.visita_id=null})}
        return {data:hit.map(x=>({id:x.id||x.visita_id})),error:null}}
      return {data:null,error:err('operación no soportada')}}
    return b}
  const url=p=>files[p]||'';
  return {
    auth:{
      async getSession(){return {data:{session:{user:{id:'demo-admin',email:'demo@hairhistory.app'}}}}},
      async signInWithPassword(){return {error:err('El demo no usa contraseña')}},
      async signOut(){return {}},
      async updateUser(){return {error:null}}},
    from:builder,
    async rpc(fn,a){
      const m=me();
      if(fn==='hairhistory_equipo')return {data:clone(db.staff),error:null};
      if(fn==='hairhistory_cambiar_mi_nombre'){m.nombre=a.p_nombre;db.staff.forEach(s=>{});return {error:null}}
      if(fn==='hairhistory_agregar_estilista'){
        if(db.staff.some(s=>s.email===a.p_email))return {error:err('Esa persona ya está en el equipo')};
        db.staff.push({user_id:'demo-'+a.p_email,salon_id:'DEMO',nombre:a.p_nombre,rol:'estilista',activo:true,creado_en:new Date().toISOString(),email:a.p_email});return {error:null}}
      if(fn==='hairhistory_estado_estilista'){const s=db.staff.find(x=>x.user_id===a.p_user);if(s)s.activo=a.p_activo;return {error:null}}
      return {error:err('función no disponible en el demo')}},
    storage:{from(){return{
      async upload(p,blob){if(files[p])try{URL.revokeObjectURL(files[p])}catch(e){}files[p]=URL.createObjectURL(blob);return {error:null}},
      async remove(l){l.forEach(p=>{if(files[p])try{URL.revokeObjectURL(files[p])}catch(e){}delete files[p]});return {error:null}},
      async createSignedUrls(l){return {data:l.map(p=>({path:p,signedUrl:url(p)||null}))}},
      async createSignedUrl(p){return {data:{signedUrl:url(p)}}}}}}};
}
return {client};
})();
