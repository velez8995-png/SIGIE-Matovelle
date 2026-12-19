'use strict';
const AS_TIPOS47=new Set(['f6cd4ef8-c404-4f1d-b444-4380d24bfe3e','1cf35162-b468-4d1a-a21b-0ed85e79f832']);
const as47={reg:null,filter:null,token:0,offset:0,params:null,summary:null,total:0,course:[],search:{register:0,filter:0},returnFocus:null};
const asR=()=>perfil?.rol;
const asAccess=()=>['recepcion','inspeccion','autoridad','registrador'].includes(asR());
const asOwn=()=>asR()==='registrador';
const asReport=()=>['inspeccion','autoridad'].includes(asR());
const asLabel=v=>({Pendiente:'Pendiente de justificación','En revision':'En revisión',Historico:'Histórico (anterior a v4.7)'}[v]||v||'—');
const asRpc=async(name,args={})=>comprobar(await db.rpc(name,args));
const asSafe=e=>e?.code==='23505'?'Ya existe un registro para este estudiante en la jornada.':'No se pudo completar la operación. Revise los permisos y vuelva a consultar.';
function asText(id,value){$(id).textContent=value;}
function asInvalidate(){as47.token++;as47.params=null;as47.summary=null;as47.total=0;$('as-list').replaceChildren();$('as-metrics').replaceChildren();$('as-detail').replaceChildren();$('as-nav').hidden=true;$('as-pdf').disabled=true;$('as-excel').disabled=true;$('as-query').disabled=false;}
function limpiarAsistencia47(){$('as-wa-dialog')?.remove();asInvalidate();for(const k of ['register','filter']){as47.search[k]++;$('as-'+k+'-results').replaceChildren();$('as-'+k+'-search').value='';$('as-'+k+'-selected').hidden=true;$('as-'+k+'-selected').textContent='';}as47.reg=null;as47.filter=null;as47.course=[];as47.offset=0;as47.returnFocus=null;$('as-register').disabled=true;for(const k of ['from','to','type','state','grade','parallel'])$('as-'+k).value='';$('as-scope').value='all';for(const id of ['as-message','as-register-message'])asText(id,'');}
function asScope(){const scope=$('as-scope').value;$('as-student-filter').hidden=scope!=='student';$('as-course-filter').hidden=scope!=='course';}
function asParallels(){const grade=$('as-grade').value;$('as-parallel').replaceChildren(new Option('Seleccione',''),...Array.from(new Set(as47.course.filter(c=>c.grado===grade).map(c=>c.paralelo))).sort().map(x=>new Option(x,x)));}
async function abrirAsistencia47(){
 if(!asAccess())return;
 const rev=revision;const role=asR(),hoy=fechaHora().fecha;
 $('as-subtitle').textContent={recepcion:'Recepción · Registro de atrasos y elaboración de fichas',inspeccion:'Inspección · Registro de faltas, validación y reportes',autoridad:'Autoridad · Consulta y reportes',registrador:'Registrador · Registro de faltas y avisos de sus propios registros'}[role];
 $('as-register-panel').hidden=role==='autoridad';$('as-register-title').textContent=role==='recepcion'?'Registrar atraso':'Registrar falta de jornada completa';$('as-register').textContent=role==='recepcion'?'Registrar atraso':'Registrar falta';
 $('as-list-title').textContent=asOwn()?'Mis faltas registradas':'Consulta y justificaciones';$('as-scope').options[0].text=asOwn()?'Mis registros':'Toda la institución';$('as-type').disabled=asOwn();if(asOwn()){$('as-type').value='Falta';$('as-scope').value='all';}else if($('as-type').disabled){$('as-type').disabled=false;}
 $('as-pdf').hidden=!asReport();$('as-excel').hidden=!asReport();$('as-scope').options[2].hidden=!asReport();
 if(!asReport()&&$('as-scope').value==='course')$('as-scope').value='all';
 for(const k of ['from','to']){const el=$('as-'+k);el.max=hoy;if(!el.value)el.value=hoy;}
 if(asReport()&&!as47.course.length){try{const d=await asRpc('obtener_filtros_institucionales');if(rev!==revision||!asAccess())return;as47.course=d.cursos||[];$('as-grade').replaceChildren(new Option('Seleccione',''),...Array.from(new Set(as47.course.map(x=>x.grado))).sort().map(x=>new Option(x,x)));asParallels();}catch(e){asText('as-message','No se pudo cargar el catálogo de cursos.');}}
 asScope();
 await asQuery(true);
}
function asFind(k){let timer;const input=$('as-'+k+'-search');input.addEventListener('input',()=>{
 clearTimeout(timer);const seq=++as47.search[k],rev=revision,term=input.value.trim(),results=$('as-'+k+'-results');
 results.replaceChildren();$('as-'+k+'-selected').hidden=true;
 if(k==='register'){as47.reg=null;$('as-register').disabled=true;}else{as47.filter=null;asInvalidate();}
 if(term.length<2||!asAccess())return;
 timer=setTimeout(async()=>{try{const rows=await asRpc('buscar_asistencia_v47',{p_busqueda:term});if(seq!==as47.search[k]||revision!==rev||!asAccess())return;
 for(const row of rows){const b=nodo('button',row.estudiante+' · '+row.grado+' '+row.paralelo+' · '+row.codigo,'as-search-result');b.type='button';b.onclick=()=>{
 if(revision!==rev||seq!==as47.search[k]||!asAccess())return;
 input.value=row.estudiante;results.replaceChildren();const sel=$('as-'+k+'-selected');sel.textContent=row.estudiante+' · '+row.grado+' '+row.paralelo+(asOwn()?'':' · Tutor: '+row.tutor+' · Representante: '+row.representante);sel.hidden=false;
 if(k==='register'){as47.reg=row;$('as-register').disabled=false;}else{as47.filter=row;asInvalidate();}
 };results.append(b);}
 if(!rows.length)results.append(nodo('p','Sin coincidencias.'));
 }catch(e){if(revision===rev&&seq===as47.search[k])results.append(nodo('p',asSafe(e)));}},250);
 });}
function asFilters(){const f=$('as-from').value,t=$('as-to').value,s=$('as-scope').value;if(!f||!t||f>t||t>fechaHora().fecha||Date.parse(t)-Date.parse(f)>366*86400000)throw Error('Seleccione un rango de fechas válido.');
 if(s==='student'&&!as47.filter)throw Error('Seleccione un estudiante de la lista.');
 if(s==='course'&&(!$('as-grade').value||!$('as-parallel').value||!asReport()))throw Error('Seleccione curso y paralelo.');
 return {p_desde:f,p_hasta:t,p_tipo:asOwn()?'Falta':$('as-type').value||null,p_estado:$('as-state').value||null,p_estudiante:s==='student'?as47.filter.estudiante_id:null,p_grado:s==='course'?$('as-grade').value:null,p_paralelo:s==='course'?$('as-parallel').value:null,p_limite:100,p_offset:as47.offset};}
async function asRegister(){if(!as47.reg||!['recepcion','inspeccion','registrador'].includes(asR()))return;const rev=revision;const b=$('as-register'),selected=as47.reg;b.disabled=true;
 try{const id=await asRpc('registrar_asistencia_v47',{p_matricula_id:selected.matricula_id,p_tipo:asR()==='recepcion'?'Atraso':'Falta'});if(rev!==revision)return;as47.reg=null;$('as-register-search').value='';$('as-register-selected').hidden=true;asText('as-register-message','Registro guardado correctamente: '+selected.estudiante);$('as-register-message').append(asWaButton(id,'Registro'));await asQuery(true);}catch(e){if(rev===revision)asText('as-register-message',asSafe(e));}finally{if(rev===revision)b.disabled=!as47.reg;}}
function asMetric(label,value){const d=nodo('div',null,'as-metric');d.append(nodo('span',label),nodo('strong',String(value)));return d;}
async function asQuery(reset=true){if(!asAccess())return;if(reset)as47.offset=0;const rev=revision,seq=++as47.token;const valid=()=>rev===revision&&seq===as47.token&&asAccess();
 $('as-query').disabled=true;$('as-pdf').disabled=true;$('as-excel').disabled=true;$('as-list').replaceChildren();$('as-metrics').replaceChildren();$('as-nav').hidden=true;$('as-detail').replaceChildren();as47.params=null;
 try{let f;try{f=asFilters();}catch(e){asText('as-message',e.message);return;}asText('as-message','Consultando…');const d=await asRpc('consultar_asistencia_v47',f);if(!valid())return;
 as47.params=f;as47.total=d.total;as47.summary=d.resumen||[];const sum=(type,state)=>as47.summary.filter(x=>(!type||x.tipo===type)&&(!state||x.estado===state)).reduce((a,x)=>a+Number(x.cantidad),0);
 $('as-metrics').replaceChildren(asMetric('Total',d.total),asMetric('Atrasos',sum('Atraso')),asMetric('Faltas',sum('Falta')),...['Pendiente','En revision','Justificado','No justificado','Historico'].map(s=>asMetric(asLabel(s),sum(null,s))));
 let wa=[];try{if(d.registros?.length)wa=await asRpc('historial_whatsapp_asistencia_v47',{p_ids:d.registros.map(r=>r.id)});}catch(e){if(valid())asText('as-message','Historial WhatsApp no disponible por el momento.');}if(!valid())return;for(const row of d.registros||[])$('as-list').append(asCard({...row,wa:wa.filter(w=>w.incidencia_id===row.id)}));$('as-nav').hidden=!d.total;$('as-prev').disabled=as47.offset===0;$('as-next').disabled=as47.offset+100>=d.total;asText('as-range',d.total?('Registros '+(as47.offset+1)+'–'+Math.min(as47.offset+100,d.total)+' de '+d.total):'');
 asText('as-message',d.total?'Consulta actualizada.':'No hay registros para estos filtros.');$('as-pdf').disabled=!asReport()||!d.total;$('as-excel').disabled=!asReport()||!d.total||typeof XLSX==='undefined';
 }catch(e){if(valid())asText('as-message',asSafe(e));}finally{if(valid())$('as-query').disabled=false;}}
function asCard(r){const c=nodo('article',null,'as-row');c.dataset.id=r.id;const pill=nodo('span',asLabel(r.estado),'as-pill');pill.dataset.state=r.estado;c.append(nodo('h3',r.estudiante+' · '+r.grado+' '+r.paralelo),nodo('p',r.tipo+' · '+r.fecha+' '+String(r.hora||'').slice(0,5)+' · '+r.codigo),pill,nodo('p','Registrado por: '+r.registrador));
 if(r.motivo)c.append(nodo('p','Motivo: '+r.motivo));if(r.validador)c.append(nodo('p','Validado por: '+r.validador));
 if(r.estado==='Historico')c.append(nodo('p','Estado original: '+r.estado_original+' · No se altera el procedimiento histórico.'));
 const actions=nodo('div',null,'as-actions');
 if(asR()==='recepcion'&&r.estado==='Pendiente')actions.append(boton('Elaborar ficha',()=>asShowForm(r,c)));
 if(!asOwn()&&r.ficha)actions.append(boton('Imprimir ficha',()=>asPrintFicha(r)));
 if(asR()==='inspeccion'&&r.estado==='En revision'){actions.append(boton('Justificar',()=>asResolve(r,true)),boton('No justificar',()=>asResolve(r,false)));}
 if(r.estado!=='Historico'){for(const w of r.wa||[]){const t=w.momento==='Registro'?'Aviso de registro':'Aviso de resolución';c.append(nodo('p','WhatsApp · '+t+': '+w.estado+(w.funcionario?' · '+w.funcionario:'')+(w.fecha_envio?' · '+new Date(w.fecha_envio).toLocaleString('es-EC',{timeZone:'America/Guayaquil'}):'')));}if((asR()==='recepcion'&&r.tipo==='Atraso')||(['inspeccion','registrador'].includes(asR())&&r.tipo==='Falta'))actions.append(asWaButton(r.id,'Registro'));if(asR()==='inspeccion'&&['Justificado','No justificado'].includes(r.estado))actions.append(asWaButton(r.id,'Justificacion'));}c.append(actions);return c;}
function asShowForm(r,c){if(asR()!=='recepcion'||r.estado!=='Pendiente')return;const old=c.querySelector('.as-form');if(old){old.remove();return;}const form=nodo('form',null,'as-form');form.append(nodo('h3','Ficha de justificación'),nodo('p','Estudiante: '+r.estudiante+' · '+r.grado+' '+r.paralelo),nodo('p','Fecha del registro: '+r.fecha+' · '+String(r.hora||'').slice(0,5)),nodo('p','Funcionario: '+perfil.apellidos_nombres));const auto=nodo('p','Cargando tutor y representante…');form.append(auto);const rev=revision;asRpc('buscar_asistencia_v47',{p_busqueda:r.estudiante}).then(rows=>{if(rev!==revision||!form.isConnected)return;const a=rows.find(x=>x.estudiante_id===r.estudiante_id&&x.grado===r.grado&&x.paralelo===r.paralelo);auto.textContent=a?'Tutor: '+a.tutor+' · Representante registrado: '+a.representante:'Tutor y representante: se completarán desde la matrícula al guardar.';}).catch(()=>{if(rev===revision&&form.isConnected)auto.textContent='Tutor y representante: se completarán al guardar.';});
 const label=nodo('label','Motivo manifestado por el representante');const area=nodo('textarea');area.required=true;area.maxLength=1500;label.append(area);const b=nodo('button','Guardar ficha','btn-primary');b.type='submit';form.append(label,b);
 form.onsubmit=async ev=>{ev.preventDefault();if(asR()!=='recepcion'||b.disabled||!area.value.trim())return;const rev=revision;b.disabled=true;try{await asRpc('guardar_ficha_asistencia_v47',{p_incidencia_id:r.id,p_motivo:area.value.trim()});if(rev===revision)await asQuery(false);}catch(e){if(rev===revision){asText('as-message',asSafe(e));b.disabled=false;}}};c.append(form);area.focus();}
async function asResolve(r,ok){if(asR()!=='inspeccion'||r.estado!=='En revision')return;if(!window.confirm(ok?'¿Aprobar la justificación?':'¿Rechazar la justificación?'))return;const rev=revision;try{await asRpc('resolver_asistencia_v47',{p_incidencia_id:r.id,p_justificado:ok});if(rev===revision){await asQuery(false);if(rev===revision){asText('as-message','Resolución guardada.');$('as-message').append(asWaButton(r.id,'Justificacion'));}}}catch(e){if(rev===revision)asText('as-message',asSafe(e));}}
function asPrintWindow(title,ficha=false){const w=window.open('','_blank');if(!w){asText('as-message','Permita las ventanas emergentes para imprimir.');return null;}w.opener=null;w.document.title=title;const doc=w.document;const style=doc.createElement('style');style.textContent='@page{size:A4 '+(ficha?'portrait':'landscape')+';margin:14mm}body{font:12px Arial;color:#21334b;margin:0}h1,h2{text-align:center;margin:6px}h1{font-size:17px}h2{font-size:14px;color:#73253e}header{border-bottom:2px solid #73253e;padding-bottom:10px;margin-bottom:15px;text-align:center}p{margin:6px 0;overflow-wrap:anywhere;white-space:pre-wrap}table{border-collapse:collapse;width:100%;font-size:10px}th,td{border:1px solid #ccd2da;padding:5px;text-align:left;overflow-wrap:anywhere}th{background:#eef0f4}tr{break-inside:avoid}thead{display:table-header-group}.sign{display:flex;justify-content:space-around;margin-top:28px}.sign span{border-top:1px solid;padding:5px 25px}.motivo{border:1px solid #ccd2da;padding:8px;min-height:50px;line-height:1.2;font-size:11px;white-space:normal}.print{display:block;margin:14px auto}@media print{.print{display:none}}';doc.head.append(style);const add=(tag,txt,parent=doc.body)=>{const el=doc.createElement(tag);if(txt!=null)el.textContent=txt;parent.append(el);return el;};const h=add('header');if(typeof AS_DEMO47==='undefined'){const im=doc.createElement('img');im.src=new URL('./ESCUDOS%20DE%20JMM-03.png',window.location.href).href;im.alt='Escudo institucional';im.style.cssText='height:48px;width:auto;object-fit:contain';h.append(im);}add('h1','UNIDAD EDUCATIVA JULIO MARÍA MATOVELLE',h);add('p','Departamento de Inspección · SIGIE',h);add('h2',title,h);return {w,doc,add};}
function asPrintFicha(r){if(!asAccess()||asOwn()||!r.ficha)return;const p=asPrintWindow('Ficha de justificación',true);if(!p)return;const f=r.ficha;for(const [k,v] of [['Código',f.codigo],['Tipo',f.tipo],['Estudiante',f.estudiante],['Curso',f.grado+' '+f.paralelo],['Tutor',f.tutor],['Representante registrado',f.representante],['Periodo',f.periodo],['Fecha del registro',f.fecha+' · '+String(f.hora||'').slice(0,5)],['Fecha de ficha',new Date(f.fecha_ficha).toLocaleString('es-EC',{timeZone:'America/Guayaquil'})],['Recepción',f.funcionario]])p.add('p',k+': '+(v||'—'));
 p.add('h3','Motivo manifestado');p.add('p',r.motivo).className='motivo';p.add('p','Estado: '+asLabel(r.estado));if(r.validador)p.add('p','Validado por: '+r.validador);
 const sign=p.add('div');sign.className='sign';p.add('span','Firma representante',sign);p.add('span','Firma Inspección',sign);p.add('p','Documento de uso institucional.');const b=p.add('button','Imprimir / Guardar PDF');b.className='print';b.onclick=()=>p.w.print();}
async function asAll(){if(!asReport()||!as47.params)throw Error('Consulte antes de exportar.');const rev=revision,token=as47.token,p={...as47.params,p_limite:500,p_offset:0};let rows=[],total;do{const d=await asRpc('consultar_asistencia_v47',p);if(revision!==rev||token!==as47.token||!asReport())throw Error('Consulta modificada.');if(total===undefined)total=Number(d.total);else if(Number(d.total)!==total)throw Error('Los datos cambiaron. Consulte nuevamente.');rows.push(...d.registros);p.p_offset=rows.length;if(!d.registros.length&&rows.length<total)throw Error('Reporte incompleto.');if(rows.length>20000)throw Error('Reduzca el rango de fechas a menos de 20000 registros.');}while(rows.length<total);if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Los datos cambiaron. Consulte nuevamente.');return {rows,filters:p};}
const asColumns=['Código','Fecha','Hora','Estudiante','Grado','Paralelo','Tipo','Estado','Registrado por','Validado por'];
const asRow=r=>[r.codigo,r.fecha,String(r.hora||'').slice(0,5),r.estudiante,r.grado,r.paralelo,r.tipo,asLabel(r.estado),r.registrador,r.validador||''];
function asSummary(rows){const counts={};for(const r of rows){const k=r.tipo+' / '+asLabel(r.estado);counts[k]=(counts[k]||0)+1;}return Object.entries(counts);}
async function asExport(pdf){if(!asReport()||!as47.params)return;const p=pdf?asPrintWindow('Reporte de asistencia y puntualidad'):null;if(pdf&&!p)return;const rev=revision;try{const {rows,filters}=await asAll();if(rev!==revision||!asReport()){p?.w.close();return;}const scope=filters.p_grado?filters.p_grado+' '+filters.p_paralelo:filters.p_estudiante?'Estudiante seleccionado':'Institucional';const meta=['Desde '+filters.p_desde+' hasta '+filters.p_hasta,scope,'Tipo: '+(filters.p_tipo||'Todos'),'Estado: '+asLabel(filters.p_estado||'Todos'),'Total: '+rows.length];
 if(pdf){for(const m of meta)p.add('p',m);for(const [k,v] of asSummary(rows))p.add('p',k+': '+v);const table=p.add('table');const thead=p.add('thead',null,table);const h=p.add('tr',null,thead);asColumns.forEach(x=>p.add('th',x,h));const tbody=p.add('tbody',null,table);for(const r of rows){const tr=p.add('tr',null,tbody);asRow(r).forEach(x=>p.add('td',x,tr));}const b=p.add('button','Imprimir / Guardar PDF');b.className='print';b.onclick=()=>p.w.print();}
 else{if(typeof XLSX==='undefined')throw Error('Biblioteca Excel no disponible.');const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([asColumns,...rows.map(asRow)]),'Registros');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([...meta.map(x=>[x]),['Tipo / estado','Total'],...asSummary(rows)]),'Resumen');XLSX.writeFile(wb,'SIGIE_Asistencia_'+filters.p_desde+'_a_'+filters.p_hasta+'.xlsx');}
 }catch(e){p?.w.close();if(rev===revision)asText('as-message',e.message||asSafe(e));}}
async function asEstados(rows){if(!asReport()||!rows.length)return new Map();const ids=rows.map(x=>x.id||x.incidencia_id).filter(Boolean);if(!ids.length)return new Map();const d=await asRpc('estados_asistencia_v47',{p_ids:ids});return new Map(d.map(x=>[x.incidencia_id,x.estado_justificacion]));}
async function asVerCaso(r){if(!asAccess())return;await pagina('asistencia',false);const rev=revision;$('as-from').value=r.fecha_incidencia||fechaHora().fecha;$('as-to').value=$('as-from').value;$('as-type').value='';$('as-state').value='';$('as-scope').value='all';await abrirAsistencia47();if(rev!==revision)return;const target=Array.from($('as-list').children).find(x=>x.dataset.id===(r.id||r.incidencia_id));target?.scrollIntoView({block:'center'});}
function prepararAsistencia47(){asFind('register');asFind('filter');$('as-register').onclick=asRegister;$('as-query').onclick=()=>asQuery(true);$('as-prev').onclick=()=>{as47.offset=Math.max(0,as47.offset-100);asQuery(false);};$('as-next').onclick=()=>{as47.offset+=100;asQuery(false);};$('as-pdf').onclick=()=>asExport(true);$('as-excel').onclick=()=>asExport(false);
 for(const id of ['as-from','as-to','as-type','as-state','as-scope','as-grade','as-parallel'])$(id).onchange=()=>{if(id==='as-scope')asScope();if(id==='as-grade')asParallels();asInvalidate();asText('as-message','Presione Consultar para actualizar.');};}

function asWaButton(id,momento){const b=boton(momento==='Registro'?'WhatsApp · Registro':'WhatsApp · Resolución',()=>asWhatsApp(id,momento));b.style.background='#218653';b.style.color='#fff';b.style.margin='6px';return b;}
async function asWhatsApp(id,momento){
 if(!['recepcion','inspeccion','registrador'].includes(asR())||(asOwn()&&momento!=='Registro'))return;
 $('as-wa-dialog')?.remove();
 const rev=revision,role=asR(),demo=typeof AS_DEMO47!=='undefined'&&AS_DEMO47===true;
 const d=nodo('dialog');d.id='as-wa-dialog';d.style.cssText='width:min(540px,90vw);max-height:85vh;overflow:auto;padding:22px;border:1px solid #cbd5e1;border-radius:12px;background:white;color:#203653';
 const status=nodo('p','Preparando mensaje…');status.setAttribute('role','status');const content=nodo('div');d.append(nodo('h2',momento==='Registro'?'Aviso de registro por WhatsApp':'Aviso de resolución por WhatsApp'),status,content,boton('Cerrar',()=>d.close()));
 d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();
 const live=()=>d.isConnected&&d.open&&revision===rev&&asR()===role;
 const prepare=()=>asRpc('preparar_whatsapp_asistencia_v47',{p_incidencia_id:id,p_momento:momento});
 const err=e=>e?.code==='P0001'?String(e.message):asSafe(e);
 try{
 const data=await prepare();if(!live())return;
 if(!data?.id||typeof data.mensaje!=='string'||(!demo&&!/^5939[0-9]{8}$/.test(data.telefono)))throw Error('Notificacion invalida');
 status.textContent='Estado: '+data.estado;
 const msg=nodo('pre',data.mensaje);msg.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f5f9;padding:12px;font:inherit';
 content.append(nodo('p','Representante: '+data.representante),nodo('p',demo?'Teléfono ficticio (no se enviarán mensajes)':'Celular: +'+data.telefono),msg);
 if(data.estado==='Enviado manualmente'){content.append(nodo('p','Envío previamente registrado; no se acredita entrega ni lectura.'));return;}
 if(data.estado!=='Preparado')return;
 const hint=nodo('p',demo?'Solo demostración: no se abre WhatsApp real.':'Verifique el contacto y contenido antes de abrir WhatsApp.');
 const same=x=>x?.id===data.id&&x.estado==='Preparado'&&x.telefono===data.telefono&&x.mensaje===data.mensaje;
 const open=boton(demo?'Simular apertura de WhatsApp':'Abrir WhatsApp',async()=>{
 if(!live()||open.disabled)return;let w=null;
 if(!demo){w=window.open('about:blank','_blank');if(!w){hint.textContent='Permita ventanas emergentes.';return;}w.opener=null;}
 open.disabled=true;
 try{const x=await prepare();if(!live()||!same(x)){w?.close();if(live())hint.textContent='El mensaje cambió. Cierre y vuelva a consultar.';return;}
 if(w)w.location.href='https://wa.me/'+data.telefono+'?text='+encodeURIComponent(data.mensaje);
 confirm.disabled=false;hint.textContent=demo?'Apertura simulada. Confirme el envío ficticio.':'Envíe el mensaje en WhatsApp y regrese para confirmar manualmente.';
 }catch(e){w?.close();if(live()){hint.textContent=err(e);open.disabled=false;}}
 });
 const confirm=boton(demo?'Simular confirmación de envío':'Confirmar envío manual',async()=>{
 if(!live()||confirm.disabled)return;if(!demo&&!window.confirm('¿Confirma que ya envió el mensaje al representante correcto?'))return;confirm.disabled=true;
 try{const x=await prepare();if(!live())return;if(!same(x))throw Error('Notificación modificada');const done=await asRpc('confirmar_whatsapp_asistencia_v47',{p_notificacion_id:data.id});if(!live())return;status.textContent='Estado: '+done.estado;hint.textContent=demo?'Envío ficticio registrado.':'Envío registrado manualmente. No confirma entrega ni lectura.';open.remove();confirm.remove();await asQuery(false);}
 catch(e){if(live())hint.textContent=err(e)+' Cierre y consulte el historial antes de reintentar.';}
 });
 confirm.disabled=true;content.append(hint,open,confirm);
 }catch(e){if(live())status.textContent=err(e);}
}
