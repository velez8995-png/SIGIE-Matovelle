'use strict';
// SIGIE Matovelle v4.6 - piloto: perfiles y responsabilidades.
const $ = id => document.getElementById(id);
let perfil = null, tipos = [], categorias = [], materias = [], seleccionado = null;
let revision = 0, busquedaRevision = 0, historialRevision = 0;
const rolesRegistro = ['inspeccion','registrador'];
const rolesSeguimiento = ['inspeccion'];
const menusPiloto={administrador:['administracion'],registrador:['registro','mis-registros','asistencia','notificaciones'],inspeccion:['dashboard','asistencia','registro','consultas','historial','seguimiento','estadisticas','informes','retiros','notificaciones'],recepcion:['retiros','asistencia','notificaciones'],autoridad:['dashboard','asistencia','consultas','historial','seguimiento','estadisticas','informes','retiros','notificaciones']};
const accesoPeriodoRetiros=()=>['inspeccion','autoridad'].includes(perfil?.rol);
const estados = ['Pendiente','En revision','En seguimiento','Cerrado'];
function mensaje(id, texto, clase='info') { const e=$(id); e.textContent=texto; e.className=texto?'message-'+clase:''; }
function nodo(tag,text,clase) {const e=document.createElement(tag); if(text!=null)e.textContent=text; if(clase)e.className=clase; return e;}
function boton(text,fn){const b=nodo('button',text,'btn-small'); b.type='button'; b.addEventListener('click',fn);return b;}
function comprobar(r){if(r.error)throw r.error;return r.data;}
function errorTexto(){return 'No se pudo completar la operación. Verifique su conexión y permisos e inténtelo nuevamente.';}
function fechaHora(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return {fecha:`${p.year}-${p.month}-${p.day}`,hora:`${p.hour}:${p.minute}`};}
function llenarSelect(id, datos, texto){const el=$(id);el.replaceChildren(new Option(texto,''));for(const d of datos)el.add(new Option(d.nombre,d.id));}
// Busquedas locales sobre catalogos autorizados, conservan el UUID del select.
function normalizarCatalogo471(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function filtrarCatalogo471(opciones,valor){const t=normalizarCatalogo471(valor).split(/\s+/).filter(Boolean);return Array.from(opciones).filter(o=>o.value&&t.every(p=>normalizarCatalogo471(o.textContent).includes(p)));}
function limpiarBuscadorCatalogo471(id){const s=$(id),i=$(id+'-search');s.value='';i.value='';i.setCustomValidity('');$(id+'-search-results').replaceChildren();$(id+'-search-status').textContent='';}
function instalarBuscadorCatalogo471(id){
 const s=$(id),i=$(id+'-search'),r=$(id+'-search-results'),status=$(id+'-search-status');
 const close=()=>r.replaceChildren();
 function show(){
  if(i.disabled||!rolesRegistro.includes(perfil?.rol))return;
  s.value='';close();
  const q=i.value.trim();
  i.setCustomValidity(q?'Seleccione una opción de las sugerencias.':'');
  status.textContent='';
  if(!q)return;
  const rows=filtrarCatalogo471(s.options,q);
  if(!rows.length){status.textContent='Sin coincidencias.';return;}
  status.textContent=rows.length+' coincidencia(s). Seleccione una opción.';
  const rev=revision;
  for(const opt of rows){
   const b=boton(opt.textContent,()=>{
    if(rev!==revision||!rolesRegistro.includes(perfil?.rol)||i.disabled||!Array.from(s.options).some(o=>o.value===opt.value))return;
    s.value=opt.value;i.value=opt.textContent;i.setCustomValidity('');close();status.textContent='Seleccionado.';i.focus();
   });
   b.addEventListener('keydown',ev=>{
    if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ev.preventDefault();(ev.key==='ArrowDown'?b.nextElementSibling:b.previousElementSibling)?.focus();}
    else if(ev.key==='Escape'){ev.preventDefault();close();i.focus();}
   });
   r.append(b);
  }
 }
 i.addEventListener('input',show);
 i.addEventListener('focus',()=>{if(i.value.trim()&&!s.value&&!r.children.length)show();});
 i.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'){close();return;}
  if(ev.key==='ArrowDown'&&r.firstElementChild){ev.preventDefault();r.firstElementChild.focus();}
  if(ev.key==='Enter'&&r.children.length){ev.preventDefault();if(r.children.length===1)r.firstElementChild.click();else r.firstElementChild.focus();}
 });
}
function validarCatalogos471(){
 for(const id of ['docente-reporta','subject']){
  const s=$(id),i=$(id+'-search');
  if(i.disabled)continue;
  const opt=Array.from(s.options).find(o=>o.value&&o.value===s.value);
  if((i.required||i.value.trim())&&(!opt||i.value!==opt.textContent)){i.setCustomValidity('Seleccione una opción válida de las sugerencias.');i.reportValidity();return false;}
 }
 return true;
}

function limpiarAlumno(){seleccionado=null;for(const id of ['student-id','matricula-id','student-name','student-grade','student-parallel','student-tutor','student-representative','student-period','student-code'])$(id).value='';$('save-incidence').disabled=true;}
// SIGIE V3.9 - Asistencia de jornada completa y parcial.
function modoAsistenciaRegistro(){
    const t=tipos.find(x=>x.id===$('incidence-type').value);
    const c=categorias.find(x=>x.id===t?.categoria_id);
    if(c?.nombre!=='Asistencia y puntualidad')return '';
    if(t.nombre==='Inasistencia durante toda la jornada')return 'diaria';
    if(t.nombre==='Inasistencia a una hora de clase')return 'parcial';
    return '';
}
function actualizarAsistenciaRegistro(){
    const modo=modoAsistenciaRegistro();
    const diaria=modo==='diaria', parcial=modo==='parcial';
    for(const id of ['subject','class-period']){
        const e=$(id);
        if(diaria)e.value='';
        e.disabled=diaria;
        e.required=id==='class-period'&&parcial;
    }
    const si=$('subject-search');si.required=parcial;si.disabled=diaria;if(diaria)limpiarBuscadorCatalogo471('subject');
    const lugar=$('incidence-location');
    if(diaria){
        if(!lugar.readOnly)lugar.dataset.lugarAnterior=lugar.value;
        lugar.value='Institucion educativa';
    }else if(lugar.readOnly){
        lugar.value=lugar.dataset.lugarAnterior||lugar.defaultValue;
        delete lugar.dataset.lugarAnterior;
    }
    lugar.readOnly=diaria;
    const aviso=$('attendance-hint');
    aviso.textContent=diaria?'Jornada completa: una falta por matrícula y fecha. No requiere asignatura ni período de clase.':parcial?'Inasistencia parcial: seleccione la asignatura y el período de clase.':'';
    aviso.hidden=!aviso.textContent;
}
function restablecerAsistenciaRegistro(){
    const lugar=$('incidence-location');
    lugar.readOnly=false;
    delete lugar.dataset.lugarAnterior;
    actualizarAsistenciaRegistro();
}

function reiniciarRegistro(){ $('sigie-wa-ultimo')?.remove(); busquedaRevision++;$('incidence-form').reset();limpiarAlumno();$('student-results').replaceChildren();mensaje('student-search-status','');mensaje('incidence-message','');const f=fechaHora();$('incidence-date').value=f.fecha;$('incidence-time').value=f.hora;$('reporting-teacher').value=perfil?.apellidos_nombres||'';llenarSelect('incidence-type',[],'Seleccione una incidencia');restablecerAsistenciaRegistro();}

function seleccionar(s) {

    seleccionado = s;

    const mapa = {
        'student-id': 'estudiante_id',
        'matricula-id': 'matricula_id',
        'student-name': 'apellidos_nombres',
        'student-grade': 'grado',
        'student-parallel': 'paralelo',
        'student-tutor': 'tutor',
        'student-representative': 'representante',
        'student-period': 'periodo_lectivo',
        'student-code': 'codigo_estudiante'
    };

    for (const [id, k] of Object.entries(mapa)) {

        $(id).value = s[k] || '';

    }

    $('student-search').value =
        `${s.apellidos_nombres} — ${s.codigo_estudiante || 'Sin código'}`;

    $('student-results').replaceChildren();

    mensaje(
        'student-search-status',
        'Estudiante seleccionado.',
        'success'
    );

    $('save-incidence').disabled = false;

}

function instalarBuscador(inputId, resultId, esHistorial) {

    let timer;

    $(inputId).addEventListener('input', () => {

        clearTimeout(timer);

        const q = $(inputId).value.trim();

        const turno = esHistorial
            ? ++historialRevision
            : ++busquedaRevision;

        const sesion = revision;

        $(resultId).replaceChildren();

        if (!esHistorial) {

            limpiarAlumno();

            mensaje('student-search-status', '');

        } else {

            $('student-history').replaceChildren();

        }

        if (q.length < 2 || !perfil) return;

        timer = setTimeout(async () => {

            try {

                const datos = comprobar(
                    await db.rpc('buscar_estudiantes', {
                        p_busqueda: q
                    })
                );

                if (
                    sesion !== revision ||
                    turno !== (
                        esHistorial
                            ? historialRevision
                            : busquedaRevision
                    )
                ) return;

                $(resultId).replaceChildren();

                if (!datos.length) {

                    $(resultId).append(
                        nodo('p', 'Sin coincidencias autorizadas.')
                    );

                }

                for (const s of datos) {

                    const b = boton('', () => {

                        if (esHistorial) {

                            historialRevision++;

                            $(inputId).value =
                                `${s.apellidos_nombres} — ${s.codigo_estudiante || 'Sin código'}`;

                            $(resultId).replaceChildren();

                            mostrarHistorial(s);

                        } else {

                            busquedaRevision++;

                            seleccionar(s);

                        }

                    });

                    b.className = 'search-item';

                    b.append(

                        nodo(
                            'strong',
                            s.apellidos_nombres
                        ),

                        nodo(
                            'small',
                            `${s.grado} · ${s.paralelo}`
                        ),

                        nodo(
                            'small',
                            `Código: ${s.codigo_estudiante || 'No disponible'}`
                        )

                    );

                    $(resultId).append(b);

                }

            } catch (e) {

                if (
                    sesion === revision &&
                    turno === (
                        esHistorial
                            ? historialRevision
                            : busquedaRevision
                    )
                ) {

                    $(resultId).replaceChildren(
                        nodo('p', errorTexto())
                    );

                }

            }

        }, 300);

    });

}
async function catalogos(){const r=await Promise.all([db.from('asignaturas').select('id,nombre').order('nombre'),db.from('categorias_incidencias').select('id,nombre').order('nombre'),db.from('tipos_incidencias').select('id,nombre,categoria_id').order('nombre')]);[materias,categorias,tipos]=r.map(comprobar);llenarSelect('subject',materias,'Seleccione una asignatura');llenarSelect('category',categorias,'Seleccione una categoría');}

function limpiarPantalla(){ limpiarAsistencia47(); limpiarPiloto46(); $('sigie-wa-dialog')?.remove(); $('sigie-wa-ultimo')?.remove(); limpiarRetiros();limpiarEstadisticas(true);limpiarCatalogosInforme();

// SIGIE V3.7 - LIMPIEZA DEL PANEL ADMINISTRATIVO
limpiarResumenAdmin();

// SIGIE V3.6.7 - LIMPIEZA DE INFORMES ENTRE SESIONES

limpiarEstudianteInforme();

invalidarInforme();

reporteSesion = null;

reporteTemporizador = null;

$('report-student').value = '';

mensaje('report-message', '');

// FIN DE LIMPIEZA DE INFORMES

cancelarBusquedaConsulta();


limpiarCatalogosConsulta();

// SIGIE V3.6.6 - LIMPIEZA DE UUID ENTRE SESIONES

consultaEstudianteId = null;

consultaUsuarioId = null;

// FIN DE LIMPIEZA DE UUID


$('filter-teacher-results')?.replaceChildren();

consultaTurno++;consultaOffset=0;for(const id of ['filter-search','filter-grade','filter-parallel','filter-teacher','filter-category','filter-status','filter-start','filter-end'])if($(id))$(id).value='';revision++;busquedaRevision++;historialRevision++;perfil=null;seleccionado=null;tipos=[];categorias=[];materias=[];$('app-screen').hidden=true;$('login-screen').hidden=false;$('login-form').reset();$('password').type='password';$('toggle-password').textContent='Mostrar';for(const id of ['recent-incidences','incidences-table','history-results','student-history','tracking-list','student-results','category-chart','status-chart','course-chart','report-content'])$(id).replaceChildren();for(const id of ['total-incidencias','total-pendientes','total-revision','total-seguimiento','total-cerrados'])$(id).textContent='—';for(const id of ['user-name','user-role'])$(id).textContent='';$('tracking-form').reset();$('tracking-incidence-id').value='';$('status-observation').value='';$('tracking-form-container').hidden=true; $('history-search').value='';$('filter-search').value='';$('filter-status').value='';$('filter-start').value='';$('filter-end').value='';reiniciarRegistro();mensaje('tracking-message','');}
async function iniciar(session){
 const turno=++revision;if(!session){limpiarPantalla();return;}
 const p=comprobar(await db.from('usuarios').select('id,apellidos_nombres,rol,activo').eq('id',session.user.id).eq('activo',true).maybeSingle());
 if(turno!==revision)return;
 if(!p||!Object.hasOwn(menusPiloto,p.rol))throw Error('Perfil no autorizado');
 perfil=p;
 if(['inspeccion','registrador','autoridad'].includes(p.rol))await catalogos();
 if(turno!==revision)return;
 if(rolesRegistro.includes(p.rol)){
  const docentes=comprobar(await db.rpc('obtener_docentes_registro'));
  if(turno!==revision)return;
  llenarSelect('docente-reporta',docentes,'Seleccione el docente que reporta');
 }
 $('docente-reporta').required=false;$('docente-reporta-search').required=p.rol==='registrador';
 $('user-name').textContent=p.apellidos_nombres;$('user-role').textContent=p.rol;
 for(const b of document.querySelectorAll('[data-page]'))b.hidden=!menusPiloto[p.rol].includes(b.dataset.page);
 $('tracking-title').textContent=p.rol==='autoridad'?'Consulta de seguimientos':'Seguimiento de casos';
 $('retiro-subtitle').textContent=p.rol==='autoridad'?'Autoridad · Solo consulta · SIGIE v4.7.2':'SIGIE v4.7.2 · '+p.rol;
 $('login-screen').hidden=true;$('app-screen').hidden=false;
 reiniciarRegistro();await pagina(menusPiloto[p.rol][0]);
}
// RLS limita las filas. Las tablas de estudiantes no tienen acceso directo.
async function registros(filtros={}){let q=db.from('incidencias').select('id,codigo,matricula_id,fecha_incidencia,hora_incidencia,descripcion,accion_inmediata,estado,tipo_incidencia_id,asignatura_id').order('fecha_registro',{ascending:false}).order('id',{ascending:false}).limit(100);if(filtros.estado)q=q.eq('estado',filtros.estado);if(filtros.desde)q=q.gte('fecha_incidencia',filtros.desde);if(filtros.hasta)q=q.lte('fecha_incidencia',filtros.hasta);if(filtros.matricula)q=q.eq('matricula_id',filtros.matricula);if(filtros.codigo)q=q.ilike('codigo',`%${filtros.codigo.replace(/[%_]/g,'')}%`);const rows=comprobar(await q);const m=await asEstados(rows);for(const r of rows)r.estado_justificacion=m.get(r.id);return rows;}
function tipoNombre(r){return r.tipo_incidencia||tipos.find(t=>t.id===r.tipo_incidencia_id)?.nombre||'Tipo no disponible';}
function tarjeta(r){const e=nodo('article',null,'incidence-card');e.append(nodo('h3',r.codigo),nodo('p',`${r.fecha_incidencia} · ${tipoNombre(r)} · ${r.estado_justificacion?asLabel(r.estado_justificacion):r.estado}`),nodo('p',r.descripcion));if(r.accion_inmediata)e.append(nodo('p','Acción inmediata: '+r.accion_inmediata));return e;}
async function panel(){const turno=revision;const r=await Promise.all([null,...estados].map(s=>{let q=db.from('incidencias').select('id',{count:'exact',head:true});return s?q.eq('estado',s):q;}));const recientes=await registros();if(turno!==revision)return;const ids=['total-incidencias','total-pendientes','total-revision','total-seguimiento','total-cerrados'];r.forEach((v,i)=>{comprobar(v);$(ids[i]).textContent=v.count??'—';});$('recent-incidences').replaceChildren(...recientes.slice(0,5).map(tarjeta));if(!recientes.length)$('recent-incidences').append(nodo('p','No hay incidencias autorizadas.'));}
// Consultas avanzadas v2: permisos aplicados en Supabase.
let consultaTurno=0, consultaOffset=0;

// SIGIE V3.6.6 - IDENTIFICADORES UNICOS DE CONSULTA

let consultaEstudianteId = null;

let consultaUsuarioId = null;

// FIN DE IDENTIFICADORES UNICOS DE CONSULTA

function filtrosAvanzados(){
 const panel=$('filter-search').closest('.panel'), grid=panel.querySelector('.form-grid');

// SIGIE V3.6.6 - FILTROS INTELIGENTES DE CONSULTAS

for (const [id, titulo, opcion] of [

    ['filter-grade', 'Grado o curso', 'Todos los cursos'],

    ['filter-parallel', 'Paralelo', 'Todos los paralelos']

]) {

    const div = nodo('div');

    const label = nodo('label', titulo);

    const select = nodo('select');

    label.htmlFor = id;

    select.id = id;

    select.add(new Option(opcion, ''));

    div.append(label, select);

    grid.append(div);

}

// BUSCADOR DE USUARIOS

const usuarioDiv = nodo('div', null, 'search-container');

const usuarioLabel = nodo('label', 'Funcionario que registra');

const usuarioInput = nodo('input');

usuarioLabel.htmlFor = 'filter-teacher';

usuarioInput.id = 'filter-teacher';

usuarioInput.type = 'search';

usuarioInput.placeholder = 'Escriba nombres o apellidos...';

usuarioInput.autocomplete = 'off';

usuarioInput.setAttribute(
    'aria-controls',
    'filter-teacher-results'
);

const usuarioResultados = nodo(
    'div', null, 'search-results'
);

usuarioResultados.id = 'filter-teacher-results';

usuarioResultados.setAttribute('aria-live', 'polite');

usuarioDiv.append(
    usuarioLabel,
    usuarioInput,
    usuarioResultados
);

grid.append(usuarioDiv);

// FIN DE ESTRUCTURA DE FILTROS INTELIGENTES

// SIGIE V3.6.6 - BUSCADOR PREDICTIVO DE ESTUDIANTES

const estudianteInput = $('filter-search');

estudianteInput.placeholder =
    'Escriba nombres, apellidos o código...';

estudianteInput.autocomplete = 'off';

estudianteInput.setAttribute(
    'aria-controls',
    'filter-student-results'
);

const estudianteResultados = nodo(
    'div', null, 'search-results'
);

estudianteResultados.id = 'filter-student-results';

estudianteResultados.setAttribute(
    'aria-live',
    'polite'
);

estudianteInput.parentElement.classList.add(
    'search-container'
);

estudianteInput.after(estudianteResultados);

// FIN DE ESTRUCTURA DEL BUSCADOR DE ESTUDIANTES

// SIGIE V3.6.6 - EVENTOS DEL BUSCADOR ESTUDIANTIL


estudianteInput.addEventListener(
    'input',
    () => {

        consultaEstudianteId = null;

        consultaTurno++;

        consultaOffset = 0;

        buscarEstudianteConsulta();

    }
);


estudianteInput.addEventListener(
    'focus',
    buscarEstudianteConsulta
);

estudianteInput.addEventListener(
    'keydown',
    evento => {

        if (evento.key === 'Escape') {

            cancelarBusquedaConsulta();

        }

        if (evento.key === 'Enter') {

            evento.preventDefault();

            cancelarBusquedaConsulta();

            $('search-incidences').click();

        }

    }
);

// FIN DE EVENTOS DEL BUSCADOR ESTUDIANTIL

// SIGIE V3.6.6 - EVENTOS DE FILTROS INTELIGENTES

$('filter-grade').addEventListener(
    'change',
    () => {

        $('filter-parallel').value = '';

        actualizarParalelosConsulta();

        consultaOffset = 0;

    }
);


usuarioInput.addEventListener(
    'input',
    () => {

        consultaUsuarioId = null;

        consultaTurno++;

        consultaOffset = 0;

        buscarUsuarioConsulta();

    }
);


usuarioInput.addEventListener(
    'focus',
    buscarUsuarioConsulta
);

usuarioInput.addEventListener(
    'keydown',
    evento => {

        if (evento.key === 'Escape') {

            usuarioResultados.replaceChildren();

        }

        if (evento.key === 'Enter') {

            evento.preventDefault();

            usuarioResultados.replaceChildren();

            $('search-incidences').click();

        }

    }
);

// FIN DE EVENTOS DE FILTROS INTELIGENTES

// SIGIE V3.6.6 - BOTON LIMPIAR FILTROS

const limpiarConsulta = boton(
    'Limpiar filtros',
    () => {

        limpiarFiltrosConsulta();

    }
);

limpiarConsulta.id = 'filter-clear';

limpiarConsulta.className = 'btn-secondary';

$('search-incidences').after(limpiarConsulta);

// FIN DE ESTRUCTURA DEL BOTON LIMPIAR FILTROS

 const div=nodo('div'), l=nodo('label','Categoría'), sel=nodo('select');l.htmlFor='filter-category';sel.id='filter-category';div.append(l,sel);grid.append(div);
 const nav=nodo('div');nav.id='query-navigation';nav.append(boton('Anterior',()=>{consultaOffset=Math.max(0,consultaOffset-100);consultas(false).catch(errorConsulta);}),nodo('span',''),boton('Siguiente',()=>{consultaOffset+=100;consultas(false).catch(errorConsulta);}));panel.after(nav);
 const th=document.querySelector('#page-consultas thead tr');th.replaceChildren(...['Código','Fecha','Estudiante','Curso','Tutor','Funcionario / docente reportante','Asignatura','Categoría','Incidencia','Estado','Acciones'].map(x=>nodo('th',x)));
}

// ============================================
// SIGIE V3.6.6 - LIMPIEZA DE FILTROS DE CONSULTA
// ============================================

function limpiarFiltrosConsulta() {



cancelarBusquedaConsulta();

// Restablecer los identificadores seleccionados.

consultaEstudianteId = null;

consultaUsuarioId = null;


consultaTurno++;
consultaOffset = 0;


    for (const id of [

        'filter-search',
        'filter-grade',
        'filter-parallel',
        'filter-teacher',
        'filter-category',
        'filter-status',
        'filter-start',
        'filter-end'

    ]) {

        const campo = $(id);

        if (campo) campo.value = '';

    }

   
// Restablecer los selectores autorizados.

actualizarGradosConsulta();

$('filter-student-results')?.replaceChildren();


    $('filter-teacher-results')?.replaceChildren();

    $('incidences-table').replaceChildren();

    const nav = $('query-navigation');

    if (nav) {

        nav.children[0].disabled = true;

        nav.children[1].textContent = '';

        nav.children[2].disabled = true;

    }

    if (perfil && perfil.rol !== 'administrador') {

        consultas().catch(errorConsulta);

    }

}

// FIN DE LIMPIEZA DE FILTROS DE CONSULTA

// ============================================
// SIGIE V3.6.6 - AUTOCOMPLETADO DE ESTUDIANTES
// ============================================

let consultaBusquedaTurno = 0;

let consultaBusquedaTimer = null;

function cancelarBusquedaConsulta() {

    consultaBusquedaTurno++;

    clearTimeout(consultaBusquedaTimer);

    consultaBusquedaTimer = null;

    $('filter-student-results')?.replaceChildren();

}

function buscarEstudianteConsulta() {

    cancelarBusquedaConsulta();

    const campo = $('filter-search');

    const resultados = $('filter-student-results');

    const texto = campo.value.trim();

    if (!perfil ||
        !['inspeccion', 'autoridad', 'docente', 'tutor']
            .includes(perfil.rol) ||
        texto.length < 2) return;

    const sesion = revision;

    const turno = consultaBusquedaTurno;

    const vigente = () =>

        perfil &&
        sesion === revision &&
        turno === consultaBusquedaTurno &&
        !$('page-consultas').hidden;

    consultaBusquedaTimer = setTimeout(async () => {

        if (!vigente()) return;

        try {

            const datos = comprobar(

                await db.rpc('buscar_estudiantes', {

                    p_busqueda: texto

                })

            );

            if (!vigente()) return;

            resultados.replaceChildren();

      
if (!Array.isArray(datos)) return;

if (datos.length === 0) {

    resultados.append(

        nodo(
            'p',
            'No se encontraron estudiantes autorizados.'
        )

    );

    return;

}


            for (const estudiante of datos.slice(0, 30)) {

                const opcion = boton('', () => {

                    if (!vigente()) return;

                    cancelarBusquedaConsulta();

                    
// Identificar exactamente al estudiante seleccionado.

consultaEstudianteId = estudiante.estudiante_id;


campo.value = `${estudiante.apellidos_nombres} — ${estudiante.codigo_estudiante || 'Sin código'}`;
  

                    consultas().catch(() => {

                        if (sesion === revision) {
                            errorConsulta();
                        }

                    });

                });

                opcion.className = 'search-item';

              
opcion.append(

    nodo(
        'strong',
        estudiante.apellidos_nombres
    ),

    nodo(
        'small',
        `${estudiante.grado} · ${estudiante.paralelo}`
    ),

    nodo(
        'small',
        `Código: ${estudiante.codigo_estudiante || 'No disponible'}`
    )

);
  

                resultados.append(opcion);

            }

        } catch (e) {

            if (vigente()) {

                resultados.replaceChildren(

                    nodo('p', errorTexto())

                );

            }

        }

    }, 300);

}

// FIN DE AUTOCOMPLETADO DE ESTUDIANTES

// ============================================
// SIGIE V3.6.6 - CATALOGOS DE CONSULTAS
// ============================================

let catalogosConsulta = null;

let catalogosConsultaSesion = null;

let catalogosConsultaTurno = 0;

function accesoCatalogosConsulta() {

    return perfil &&
        ['inspeccion', 'autoridad', 'docente', 'tutor']
            .includes(perfil.rol);

}

function actualizarParalelosConsulta() {

    const grado = $('filter-grade').value;

    const cursos = catalogosConsulta?.cursos || [];

    const filtrados = cursos.filter(c =>

        !grado || c.grado === grado

    );

    llenarFiltroEstadistico(

        'filter-parallel',

        filtrados.map(c => c.paralelo),

        'Todos los paralelos'

    );

}

function actualizarGradosConsulta() {

    const cursos = catalogosConsulta?.cursos || [];

    llenarFiltroEstadistico(

        'filter-grade',

        cursos.map(c => c.grado),

        'Todos los cursos'

    );

    actualizarParalelosConsulta();

}

async function cargarCatalogosConsulta() {

    if (!accesoCatalogosConsulta()) return false;

    const sesion = revision;

    const turno = ++catalogosConsultaTurno;

    const vigente = () =>

        accesoCatalogosConsulta() &&
        sesion === revision &&
        turno === catalogosConsultaTurno;

    try {

        const datos = comprobar(

            await db.rpc('obtener_filtros_consultas')

        );

        if (!vigente()) return false;

        if (!Array.isArray(datos?.cursos) ||
            !Array.isArray(datos?.usuarios)) {

            throw new Error('Catalogos invalidos');

        }

        catalogosConsulta = datos;

        catalogosConsultaSesion = sesion;

        actualizarGradosConsulta();

        return true;

    } catch (e) {

        if (vigente()) {

            limpiarCatalogosConsulta();

            console.error(
                'No se pudieron cargar los filtros de consulta'
            );

        }

        return false;

    }

}

function limpiarCatalogosConsulta() {

    catalogosConsultaTurno++;

    catalogosConsulta = null;

    catalogosConsultaSesion = null;

// Restablecer el UUID del usuario al limpiar el catálogo.

consultaUsuarioId = null;

    if ($('filter-grade')) {

        $('filter-grade').replaceChildren(

            new Option('Todos los cursos', '')

        );

    }

    if ($('filter-parallel')) {

        $('filter-parallel').replaceChildren(

            new Option('Todos los paralelos', '')

        );

    }

    if ($('filter-teacher')) {

        $('filter-teacher').value = '';

    }

    $('filter-teacher-results')?.replaceChildren();

}

// FIN DE CATALOGOS DE CONSULTAS

// ============================================
// SIGIE V3.6.6 - AUTOCOMPLETADO DE USUARIOS
// ============================================

function buscarUsuarioConsulta() {

    const campo = $('filter-teacher');

    const resultados = $('filter-teacher-results');

    resultados.replaceChildren();

    if (!accesoCatalogosConsulta() ||
        catalogosConsultaSesion !== revision ||
        !catalogosConsulta ||
        $('page-consultas').hidden) {

        return;

    }

    const texto = normalizarBusquedaInforme(
        campo.value.trim()
    );

    if (texto.length < 2) return;

    const sesion = revision;

    const turno = catalogosConsultaTurno;

    const coincidencias = catalogosConsulta.usuarios
        .filter(u =>

            normalizarBusquedaInforme(u.nombre)
                .includes(texto)

        )
        .slice(0, 20);

if (coincidencias.length === 0) {

    resultados.append(

        nodo(
            'p',
            'No se encontraron usuarios autorizados.'
        )

    );

    return;

}

    for (const usuario of coincidencias) {

        const opcion = boton('', () => {

            if (!accesoCatalogosConsulta() ||
                sesion !== revision ||
                turno !== catalogosConsultaTurno ||
                $('page-consultas').hidden) return;

          
// Identificar exactamente al usuario seleccionado.

consultaUsuarioId = usuario.id;

campo.value = usuario.nombre;


            resultados.replaceChildren();

            consultaOffset = 0;

            consultas().catch(() => {

                if (sesion === revision) {
                    errorConsulta();
                }

            });

        });

        opcion.className = 'search-item';

        opcion.append(

            nodo('strong', usuario.nombre)

        );

        resultados.append(opcion);

    }

}

// FIN DE AUTOCOMPLETADO DE USUARIOS DE CONSULTA

function errorConsulta(){const t=$('incidences-table');t.replaceChildren();const tr=nodo('tr'),td=nodo('td',errorTexto());td.colSpan=11;tr.append(td);t.append(tr);}
function fechaVisible(s){return s?String(s).split('-').reverse().join('/'):'—';}
async function consultas(reiniciar=true){
 if(reiniciar)consultaOffset=0;
 const turno=revision, solicitud=++consultaTurno, offset=consultaOffset;
 const cat=$('filter-category'), anterior=cat.value;llenarSelect('filter-category',categorias,'Todas');cat.value=anterior;
 const val=id=>$(id).value.trim()||null;
 
// SIGIE V3.6.6 - VALIDACION DE FECHAS

const desde = val('filter-start');

const hasta = val('filter-end');

if (desde && hasta && desde > hasta) {

    const tabla = $('incidences-table');

    const fila = nodo('tr');

    const celda = nodo(
        'td',
        'La fecha inicial no puede ser posterior a la fecha final.'
    );

    celda.colSpan = 11;

    fila.append(celda);

    tabla.replaceChildren(fila);

    const nav = $('query-navigation');

    if (nav) {

        nav.children[0].disabled = true;

        nav.children[1].textContent = '';

        nav.children[2].disabled = true;

    }

    consultaOffset = 0;

    return;

}

// FIN DE VALIDACION DE FECHAS


// SIGIE V3.6.6 - CONSULTA CON IDENTIFICADORES UUID

const rs = comprobar(

    await db.rpc('consultar_incidencias_v2', {

        p_busqueda: consultaEstudianteId
            ? null
            : val('filter-search'),

        p_grado: val('filter-grade'),

        p_paralelo: val('filter-parallel'),

        p_docente: consultaUsuarioId
            ? null
            : val('filter-teacher'),

        p_categoria_id: val('filter-category'),

        p_estado: val('filter-status'),

        p_desde: val('filter-start'),

        p_hasta: val('filter-end'),

        p_limite: 101,

        p_offset: offset,

        p_estudiante_id: consultaEstudianteId,

        p_usuario_id: consultaUsuarioId

    })

);

// FIN DE CONSULTA CON IDENTIFICADORES UUID
 if(turno!==revision||solicitud!==consultaTurno)return;
 const autores=await autoresIncidencias46(rs.slice(0,100).map(x=>x.incidencia_id));const asMap=await asEstados(rs.slice(0,100));for(const r of rs)r.estado_justificacion=asMap.get(r.incidencia_id);
 if(turno!==revision||solicitud!==consultaTurno)return;
 const t=$('incidences-table');t.replaceChildren();
 for(const r of rs.slice(0,100)){
 const tr=nodo('tr');for(const v of [r.codigo,fechaVisible(r.fecha_incidencia),r.estudiante,`${r.grado} · ${r.paralelo}`,r.tutor,`${r.usuario_reporta||'—'} · Docente: ${autores.get(r.incidencia_id)?.docente_reporta||'No registrado'}`,r.asignatura,r.categoria,r.tipo_incidencia,r.estado_justificacion?asLabel(r.estado_justificacion):r.estado])tr.append(nodo('td',v));
 const td=nodo('td');td.append(boton('Ver',()=>{if(!perfil)return;const caso={...r,id:r.incidencia_id};if(rolesSeguimiento.includes(perfil.rol)||perfil.rol==='autoridad')abrirCaso(caso);else{const old=tr.nextElementSibling;if(old?.dataset.detail==='yes'){old.remove();return;}const row=nodo('tr');row.dataset.detail='yes';const cell=nodo('td');cell.colSpan=11;cell.append(tarjeta(caso));row.append(cell);tr.after(row);}}));if(perfil?.rol==='inspeccion' && r.incidencia_id&&!r.estado_justificacion)td.append(botonWhatsApp(r.incidencia_id,false));tr.append(td);t.append(tr);
 }
 if(!rs.length){const tr=nodo('tr'),td=nodo('td','No hay coincidencias autorizadas.');td.colSpan=11;tr.append(td);t.append(tr);}
 const nav=$('query-navigation');nav.children[0].disabled=offset===0;nav.children[1].textContent=rs.length?`  Registros ${offset+1}–${offset+Math.min(rs.length,100)}  `:'  Sin registros  ';nav.children[2].disabled=rs.length<=100;
}
async function mostrarHistorial(s){const turno=revision, h=historialRevision;const rs=await registros({matricula:s.matricula_id});if(turno!==revision||h!==historialRevision)return;$('student-history').replaceChildren(nodo('h2',s.apellidos_nombres),nodo('p',`${s.grado} · ${s.paralelo}`),...rs.map(tarjeta));if(!rs.length)$('student-history').append(nodo('p','Sin incidencias visibles para su perfil.'));}
// SIGIE 4.7.2: identificar cada caso con datos de la consulta autorizada existente.
function tarjetaSeguimiento472(r){
 const c=tarjeta(r);
 if(r.estudiante){
  const codigo=c.firstElementChild;
  c.insertBefore(nodo('h3',r.estudiante,'tracking-student-name'),codigo);
  const curso=[r.grado,r.paralelo?'Paralelo '+r.paralelo:''].filter(Boolean).join(' · ');
  if(curso)c.insertBefore(nodo('p',curso,'tracking-student-course'),codigo);
  const meta=nodo('p',r.codigo,'tracking-student-code');
  codigo.replaceWith(meta);
 }
 return c;
}
async function listaSeguimiento(){
 if(!['inspeccion','autoridad'].includes(perfil?.rol))return;
 const turno=revision;
 $('tracking-list').replaceChildren(nodo('p','Consultando casos...'));
 const rs=comprobar(await db.rpc('consultar_incidencias_v2',{p_limite:100,p_offset:0}));
 if(turno!==revision)return;
 const m=await asEstados(rs);
 if(turno!==revision||$('page-seguimiento').hidden)return;
 const casos=rs.map(r=>({...r,id:r.incidencia_id,estado_justificacion:m.get(r.incidencia_id)})).filter(r=>!r.estado_justificacion);
 $('tracking-list').replaceChildren();
 for(const r of casos){
  const c=tarjetaSeguimiento472(r);
  c.append(boton('Ver caso',()=>abrirCaso(r)));
  $('tracking-list').append(c);
 }
 if(!casos.length)$('tracking-list').append(nodo('p','No hay casos de seguimiento visibles.'));
}
async function abrirCaso(r){if(!['inspeccion','autoridad'].includes(perfil?.rol))return;if(r.estado_justificacion){await asVerCaso(r);return;}try{await pagina('seguimiento',false);const turno=revision;const s=comprobar(await db.from('seguimientos').select('fecha_seguimiento,tipo_accion,descripcion,acuerdos,compromisos,resultado').eq('incidencia_id',r.id).order('fecha_seguimiento').limit(100));if(turno!==revision)return;$('tracking-list').replaceChildren(tarjetaSeguimiento472(r));for(const a of s){const c=nodo('article',null,'tracking-card');c.append(nodo('h3',a.tipo_accion),nodo('p',a.descripcion),nodo('p',a.acuerdos||''),nodo('p',a.compromisos||''),nodo('p',a.resultado||''));$('tracking-list').append(c);}$('tracking-form').reset();$('tracking-incidence-id').value=r.id;$('status-observation').value='';$('tracking-form-container').hidden=perfil.rol!=='inspeccion'||r.estado==='Cerrado';$('status-controls').hidden=perfil.rol!=='inspeccion';const next={Pendiente:['En revision'],'En revision':['En seguimiento','Cerrado'],'En seguimiento':['Cerrado'],Cerrado:[]};$('new-status').replaceChildren(...next[r.estado].map(x=>new Option(x,x)));mensaje('tracking-message','');}catch(e){$('tracking-list').replaceChildren(nodo('p',errorTexto()));}}
async function pagina(p,cargar=true){if(!perfil||!menusPiloto[perfil.rol]?.includes(p))return;const b=document.querySelector(`[data-page="${p}"]`);if(!b||b.hidden)return;for(const e of document.querySelectorAll('.page'))e.hidden=e.id!==`page-${p}`;for(const e of document.querySelectorAll('[data-page]'))e.classList.toggle('active',e.dataset.page===p);try{if(cargar&&p==='asistencia')await abrirAsistencia47();if(cargar&&p==='mis-registros')await cargarMisRegistros();if(cargar&&p==='notificaciones')await cargarNotificaciones46();if(cargar&&p==='dashboard')await panel();if(cargar&&p==='retiros')await cargarRetiros();
 
if(cargar && p === 'administracion'){
    await cargarResumenAdmin();
}
                                                                                                                                                                                                                                                                                                                           
if(cargar&&p==='consultas'){

    const sesionConsulta = revision;

    await cargarCatalogosConsulta();

    if(sesionConsulta === revision &&
       accesoCatalogosConsulta() &&
       !$('page-consultas').hidden){

        await consultas();

    }

}
if(cargar&&p==='estadisticas')
await cargarEstadisticas();if(cargar&&p==='informes')await cargarCatalogosInforme();
;if(cargar&&p==='seguimiento'){$('tracking-form-container').hidden=true;await listaSeguimiento();}}catch(e){const dest={dashboard:'recent-incidences',consultas:'incidences-table',seguimiento:'tracking-list'}[p];if(dest)$(dest).textContent=errorTexto();}}
function ocupar(b,fn){return async ev=>{ev?.preventDefault();if(b.disabled)return;b.disabled=true;const turno=revision;try{await fn();}finally{if(turno===revision)b.disabled=false;}};}
async function preparar(){filtrosAvanzados();prepararEstadisticas();if(typeof db==='undefined'){mensaje('login-message','Falta configurar la conexión a Supabase.','error');return;}$('login-button').disabled=false;mensaje('login-message','');$('toggle-password').onclick=()=>{const p=$('password');p.type=p.type==='password'?'text':'password';$('toggle-password').textContent=p.type==='password'?'Mostrar':'Ocultar';};$('login-form').onsubmit=ocupar($('login-button'),async()=>{try{const d=comprobar(await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value}));$('password').value='';await iniciar(d.session);}catch(e){await db.auth.signOut({scope:'local'});limpiarPantalla();mensaje('login-message','No se pudo iniciar sesión o su perfil no está autorizado.','error');}finally{$('login-button').disabled=false;}});$('logout-button').onclick=async()=>{limpiarPantalla();await db.auth.signOut({scope:'local'});};$('menu-toggle').onclick=()=>$('sidebar').classList.toggle('collapsed');for(const b of document.querySelectorAll('[data-page]'))b.onclick=()=>pagina(b.dataset.page);instalarBuscadorCatalogo471('docente-reporta');instalarBuscadorCatalogo471('subject');instalarBuscador('student-search','student-results',false);instalarBuscador('history-search','history-results',true);$('category').onchange=()=>{llenarSelect('incidence-type',tipos.filter(t=>t.categoria_id===$('category').value&&!AS_TIPOS47.has(t.id)),'Seleccione una incidencia');actualizarAsistenciaRegistro();};$('incidence-type').onchange=actualizarAsistenciaRegistro;$('incidence-form').onreset=()=>{limpiarBuscadorCatalogo471('docente-reporta');limpiarBuscadorCatalogo471('subject');busquedaRevision++;setTimeout(()=>{limpiarAlumno();$('student-results').replaceChildren();mensaje('student-search-status','');const f=fechaHora();$('incidence-date').value=f.fecha;$('incidence-time').value=f.hora;$('reporting-teacher').value=perfil?.apellidos_nombres||'';llenarSelect('incidence-type',[],'Seleccione una incidencia');restablecerAsistenciaRegistro();},0);};$('incidence-form').onsubmit=async ev=>{ev.preventDefault();if(!rolesRegistro.includes(perfil?.rol)||!seleccionado||$('save-incidence').disabled||!validarCatalogos471())return;const turno=revision;const b=$('save-incidence');const modo=modoAsistenciaRegistro();if(modo==='parcial'&&(!$('subject').value||!$('class-period').value)){mensaje('incidence-message','Seleccione asignatura y período de clase.','error');return;}b.disabled=true;try{const r=comprobar(await db.rpc('registrar_incidencia_piloto',{p_docente_reporta_id:$('docente-reporta').value||null,p_matricula_id:seleccionado.matricula_id,p_tipo_incidencia_id:$('incidence-type').value,p_descripcion:$('description').value,p_asignatura_id:modo==='diaria'?null:($('subject').value||null),p_periodo_clase:modo==='diaria'?null:(Number($('class-period').value)||null),p_accion_inmediata:$('immediate-action').value,p_lugar:$('incidence-location').value,p_fecha_incidencia:$('incidence-date').value,p_hora_incidencia:$('incidence-time').value}));if(turno!==revision)return;reiniciarRegistro();mensaje('incidence-message','Incidencia guardada: '+r[0].codigo_incidencia,'success'); if(rolesRegistro.includes(perfil?.rol) && r[0].incidencia_id){const wa=botonWhatsApp(r[0].incidencia_id,false);wa.id='sigie-wa-ultimo';$('incidence-message').after(wa);}}catch(e){if(turno===revision){mensaje('incidence-message',modo==='diaria'&&e?.code==='23505'&&String(e.message||'').includes('ux_inasistencia_jornada_diaria')?'Ya existe una inasistencia de jornada completa para este estudiante y fecha.':errorTexto(),'error');b.disabled=!seleccionado;}}};$('search-incidences').onclick=()=>consultas().catch(errorConsulta);$('tracking-form').onsubmit=ocupar($('tracking-form').querySelector('button[type=submit]'),async()=>{if(perfil?.rol!=='inspeccion')return;const turno=revision;try{comprobar(await db.rpc('registrar_seguimiento',{p_incidencia_id:$('tracking-incidence-id').value,p_tipo_accion:$('tracking-action').value,p_descripcion:$('tracking-description').value,p_acuerdos:$('tracking-agreements').value,p_compromisos:$('tracking-commitments').value,p_fecha_proximo_seguimiento:$('next-tracking-date').value||null,p_representante_notificado:$('representative-notified').checked,p_resultado:$('tracking-result').value}));if(turno===revision){$('tracking-form').reset();mensaje('tracking-message','Seguimiento guardado.','success');}}catch(e){if(turno===revision)mensaje('tracking-message',errorTexto(),'error');}});$('change-status').onclick=ocupar($('change-status'),async()=>{if(perfil?.rol!=='inspeccion')return;const turno=revision;try{const id=$('tracking-incidence-id').value;comprobar(await db.rpc('cambiar_estado_incidencia',{p_incidencia_id:id,p_nuevo_estado:$('new-status').value,p_observacion:$('status-observation').value}));if(turno===revision){$('tracking-form-container').hidden=true;await listaSeguimiento();if(turno===revision&&!$('page-seguimiento').hidden){window.scrollTo({top:0,behavior:'instant'});}}}catch(e){if(turno===revision)mensaje('tracking-message',errorTexto(),'error');}});db.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')limpiarPantalla();});try{const d=comprobar(await db.auth.getSession());if(d.session)await iniciar(d.session);}catch(e){limpiarPantalla();mensaje('login-message','Inicie sesión nuevamente.','error');}}

// SIGIE V2.3 - Estadisticas institucionales
const rolesEstadisticas=['inspeccion','autoridad'];
let statsTurno=0;
const statsFiltros={periodo:'p_periodo',grado:'p_grado',paralelo:'p_paralelo',docente:'p_docente',categoria:'p_categoria_id',estado:'p_estado',desde:'p_desde',hasta:'p_hasta'};
const statsIndicadores={total:'total',estudiantes:'estudiantes_reportados',pendientes:'pendientes',revision:'en_revision',seguimiento:'en_seguimiento',cerrados:'cerrados',abiertos:'casos_abiertos',porcentaje:'porcentaje_cierre'};
const statsGraficos=['stats-curso-chart','stats-tipo-chart','stats-docente-chart','stats-mes-chart','stats-periodo-chart','category-chart','status-chart','course-chart'];

function limpiarEstadisticas(reset = false) {

    statsTurno++;

    // Limpiar los indicadores estadisticos.

    for (const id of Object.keys(statsIndicadores)) {

        const e = $('stats-' + id);

        if (e) e.textContent = '—';

    }

    // Limpiar los graficos.

    for (const id of statsGraficos) {

        $(id)?.replaceChildren();

    }

    if (reset) {

        // Restablecer todos los filtros.

        for (const id of Object.keys(statsFiltros)) {

            const e = $('stats-' + id);

            if (e) e.value = '';

        }

        // Eliminar los catalogos institucionales.

        const filtros = {

            'stats-periodo': 'Todos los periodos',

            'stats-grado': 'Todos los cursos',

            'stats-paralelo': 'Todos los paralelos',

            'stats-docente': 'Todos los usuarios'

        };

        for (const [id, texto] of Object.entries(filtros)) {

            const campo = $(id);

            if (campo) {

                campo.replaceChildren(
                    new Option(texto, '')
                );

                campo.onchange = null;

            }

        }

        // Restablecer las categorias.

        if ($('stats-categoria')) {

            llenarSelect(
                'stats-categoria',
                [],
                'Todas'
            );

        }

        // Limpiar mensajes y habilitar la consulta.

        if ($('stats-message')) {

            mensaje('stats-message', '');

        }

        if ($('stats-consultar')) {

            $('stats-consultar').disabled = false;

        }

    }

}

function graficoEstadistico(id,datos,etiqueta,color){
 const e=$(id);if(!e)return;e.replaceChildren();
 if(!Array.isArray(datos)||!datos.length){e.append(nodo('p','Sin registros para los filtros seleccionados.','stats-empty'));return;}
 const max=Math.max(1,...datos.map(r=>Number(r.total)||0));
 for(const r of datos){const n=Math.max(0,Number(r.total)||0);const fila=nodo('div',null,'stats-chart-row');const label=nodo('div',null,'stats-chart-label');label.append(nodo('span',etiqueta(r)),nodo('strong',String(n)));const track=nodo('div',null,'stats-chart-track');const bar=nodo('div',null,'stats-chart-bar');bar.style.width=Math.min(100,n/max*100)+'%';bar.style.backgroundColor=color;track.append(bar);fila.append(label,track);e.append(fila);}
}

// ==================================================
// SIGIE - FILTROS ESTADISTICOS INTELIGENTES
// ==================================================

function llenarFiltroEstadistico(id, valores, texto) {

    const select = $(id);

    const anterior = select.value;

    const opciones = [...new Set(
        valores.filter(v =>
            typeof v === 'string' && v.trim()
        )
    )].sort((a, b) =>
        a.localeCompare(b, 'es', {numeric: true})
    );

    select.replaceChildren(
        new Option(texto, '')
    );

    for (const valor of opciones) {

        select.add(new Option(valor, valor));

    }

    select.value = opciones.includes(anterior)
        ? anterior
        : '';

}


async function cargarFiltrosEstadisticos() {

    if (!perfil ||
        !rolesEstadisticas.includes(perfil.rol)) {

        return false;

    }

    const sesion = revision;
    const solicitud = statsTurno;

    const vigente = () =>
        sesion === revision &&
        solicitud === statsTurno &&
        perfil &&
        rolesEstadisticas.includes(perfil.rol);

    try {

        const datos = comprobar(

            await db.rpc(
                'obtener_filtros_institucionales'
            )

        );

        if (!vigente()) return false;

        if (!Array.isArray(datos?.periodos) ||
            !Array.isArray(datos?.cursos) ||
            !Array.isArray(datos?.usuarios)) {

            throw new Error('Catalogos invalidos');

        }


        llenarFiltroEstadistico(

            'stats-periodo',

            datos.periodos.map(p => p.nombre),

            'Todos los periodos'

        );


        function actualizarParalelos() {

            if (sesion !== revision ||
                !perfil ||
                !rolesEstadisticas.includes(perfil.rol)) {
                return;
            }

            const periodo =
                $('stats-periodo').value;

            const grado =
                $('stats-grado').value;

            const cursos = datos.cursos.filter(c =>

                (!periodo || c.periodo === periodo) &&

                (!grado || c.grado === grado)

            );

            llenarFiltroEstadistico(

                'stats-paralelo',

                cursos.map(c => c.paralelo),

                'Todos los paralelos'

            );

        }


        function actualizarGrados() {

            if (sesion !== revision ||
                !perfil ||
                !rolesEstadisticas.includes(perfil.rol)) {
                return;
            }

            const periodo =
                $('stats-periodo').value;

            const cursos = datos.cursos.filter(c =>

                !periodo || c.periodo === periodo

            );

            llenarFiltroEstadistico(

                'stats-grado',

                cursos.map(c => c.grado),

                'Todos los cursos'

            );

            actualizarParalelos();

        }


        llenarFiltroEstadistico(

            'stats-docente',

            datos.usuarios.map(u => u.nombre),

            'Todos los usuarios'

        );


        $('stats-periodo').onchange = () => {

            $('stats-grado').value = '';

            $('stats-paralelo').value = '';

            actualizarGrados();

        };


        $('stats-grado').onchange = () => {

            $('stats-paralelo').value = '';

            actualizarParalelos();

        };


        actualizarGrados();

        return true;


    } catch (e) {

        if (vigente()) {

            mensaje(

                'stats-message',

                'No se pudieron cargar los filtros institucionales.',

                'error'

            );

        }

        return false;

    }

}

// FIN DE FILTROS ESTADISTICOS INTELIGENTES

// ============================================
// SIGIE V3.6.5 - FILTROS INTELIGENTES DE INFORMES
// ============================================

let catalogosInforme = null;
let catalogosInformeSesion = null;
let catalogosInformeTurno = 0;

function normalizarBusquedaInforme(valor) {

    return String(valor || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

}

function limpiarCatalogosInforme() {

    catalogosInformeTurno++;

    catalogosInforme = null;
    catalogosInformeSesion = null;

    llenarFiltroEstadistico(
        'report-periodo', [],
        'Todos los periodos'
    );

    llenarFiltroEstadistico(
        'report-grado', [],
        'Todos los cursos'
    );

    llenarFiltroEstadistico(
        'report-paralelo', [],
        'Todos los paralelos'
    );

    $('report-docente').value = '';

    $('report-docente-results').replaceChildren();

}

function actualizarParalelosInforme() {

    if (!accesoInformes() ||
        !catalogosInforme ||
        catalogosInformeSesion !== revision) return;

    const periodo = $('report-periodo').value;
    const grado = $('report-grado').value;

    const cursos = catalogosInforme.cursos.filter(c =>

        (!periodo || c.periodo === periodo) &&
        (!grado || c.grado === grado)

    );

    llenarFiltroEstadistico(
        'report-paralelo',
        cursos.map(c => c.paralelo),
        'Todos los paralelos'
    );

}

function actualizarGradosInforme() {

    if (!accesoInformes() ||
        !catalogosInforme ||
        catalogosInformeSesion !== revision) return;

    const periodo = $('report-periodo').value;

    const cursos = catalogosInforme.cursos.filter(c =>

        !periodo || c.periodo === periodo

    );

    llenarFiltroEstadistico(
        'report-grado',
        cursos.map(c => c.grado),
        'Todos los cursos'
    );

    actualizarParalelosInforme();

}

async function cargarCatalogosInforme() {

    if (!accesoInformes()) return false;

    const sesion = revision;
    const turno = ++catalogosInformeTurno;

    const vigente = () =>
        accesoInformes() &&
        sesion === revision &&
        turno === catalogosInformeTurno;

    try {

        const datos = comprobar(

            await db.rpc(
                'obtener_filtros_institucionales'
            )

        );

        if (!vigente()) return false;

        if (!Array.isArray(datos?.periodos) ||
            !Array.isArray(datos?.cursos) ||
            !Array.isArray(datos?.usuarios)) {

            throw new Error('Catalogos invalidos');

        }

        catalogosInforme = datos;
        catalogosInformeSesion = sesion;

        llenarFiltroEstadistico(
            'report-periodo',
            datos.periodos.map(p => p.nombre),
            'Todos los periodos'
        );

        if (
            !$('report-periodo').value &&
            datos.periodos.some(
                p => p.nombre === '2026-2027'
            )
        ) {

            $('report-periodo').value = '2026-2027';

        }

        actualizarGradosInforme();

        return true;

    } catch (e) {

        if (vigente()) {

            limpiarCatalogosInforme();

            mensaje(
                'report-message',
                'No se pudieron cargar los filtros institucionales.',
                'error'
            );

        }

        return false;

    }

}

// FIN DE CARGA DE CATALOGOS DE INFORMES

// ============================================
// SIGIE V3.6.5 - AUTOCOMPLETADO DE USUARIOS
// ============================================

function buscarUsuarioInforme() {

    const campo = $('report-docente');
    const resultados = $('report-docente-results');

    resultados.replaceChildren();

    if (!accesoInformes() ||
        !catalogosInforme ||
        catalogosInformeSesion !== revision ||
        campo.disabled) return;

    const texto = normalizarBusquedaInforme(
        campo.value
    );

    if (texto.length < 2) return;

    const palabras = texto.split(/\s+/);

    const nombres = [...new Set(
        catalogosInforme.usuarios
            .map(u => u.nombre)
            .filter(n => typeof n === 'string' && n.trim())
    )];

    const coincidencias = nombres.filter(nombre => {

        const normalizado =
            normalizarBusquedaInforme(nombre);

        return palabras.every(
            palabra => normalizado.includes(palabra)
        );

    }).sort((a, b) => a.localeCompare(b, 'es'));

    if (!coincidencias.length) {

        resultados.append(
            nodo('p', 'No se encontraron coincidencias.')
        );

        return;

    }

    const sesion = revision;

    for (const nombre of coincidencias.slice(0, 30)) {

        const opcion = boton('', () => {

            if (!accesoInformes() ||
                sesion !== revision ||
                catalogosInformeSesion !== revision ||
                campo.disabled) return;

            campo.value = nombre;

            resultados.replaceChildren();

            invalidarInforme();

        });

        opcion.className = 'search-item';

        opcion.append(
            nodo('strong', nombre)
        );

        resultados.append(opcion);

    }

}

// FIN DE AUTOCOMPLETADO DE USUARIOS


async function cargarEstadisticas(){
 if(!perfil||!rolesEstadisticas.includes(perfil.rol)||!$('stats-consultar'))return;
 limpiarEstadisticas();const solicitud=statsTurno,sesion=revision;
 const vigente=()=>solicitud===statsTurno&&sesion===revision&&perfil&&rolesEstadisticas.includes(perfil.rol);

 // Cargar los filtros inteligentes desde Supabase.
 $('stats-consultar').disabled = true;

 mensaje(
     'stats-message',
     'Cargando filtros institucionales...'
 );

 const filtrosCargados = await cargarFiltrosEstadisticos();

 if (!vigente()) return;

 if (!filtrosCargados) {
     $('stats-consultar').disabled = false;
     return;
 }

 const cat=$('stats-categoria'),prev=cat.value;llenarSelect('stats-categoria',categorias,'Todas');cat.value=prev;if(cat.selectedIndex<0)cat.value='';
 const params=Object.fromEntries(Object.entries(statsFiltros).map(([k,v])=>[v,$('stats-'+k).value.trim()||null]));
 if(params.p_desde&&params.p_hasta&&params.p_desde>params.p_hasta){mensaje('stats-message','La fecha inicial no puede ser posterior a la final.','error');$('stats-consultar').disabled=false;return;}
 $('stats-consultar').disabled=true;mensaje('stats-message','Calculando estadísticas...');
 try{
 const d=comprobar(await db.rpc('estadisticas_institucionales',params));if(!vigente())return;if(!d?.resumen)throw Error('Respuesta inválida');
 for(const [id,key] of Object.entries(statsIndicadores)){const v=Number(d.resumen[key]);if(!Number.isFinite(v))throw Error('Indicador inválido');$('stats-'+id).textContent=v.toLocaleString('es-EC')+(id==='porcentaje'?' %':'');}
 const curso=r=>`${r.grado} · ${r.paralelo}`;
 graficoEstadistico('stats-curso-chart',d.por_curso,curso,'#203653');
 // El panel original puede incluir un segundo gráfico por curso.
 if($('course-chart')){const panel=$('course-chart').closest('.panel');if(panel&&!panel.contains($('stats-curso-chart')))panel.hidden=true;}
 graficoEstadistico('stats-tipo-chart',d.por_tipo,r=>r.tipo_incidencia,'#73253e');
 graficoEstadistico('stats-docente-chart',d.por_docente,r=>r.docente,'#203653');
 graficoEstadistico('stats-mes-chart',d.por_mes,r=>r.mes,'#73253e');
 graficoEstadistico('stats-periodo-chart',d.por_periodo,r=>r.periodo_lectivo,'#203653');
 graficoEstadistico('category-chart',d.por_categoria,r=>r.categoria,'#73253e');
 graficoEstadistico('status-chart',estados.map(estado=>({estado,total:d.por_estado?.find(r=>r.estado===estado)?.total||0})),r=>r.estado,'#258052');
 mensaje('stats-message','Estadísticas actualizadas.','success');
 }catch(e){if(vigente()){limpiarEstadisticas();mensaje('stats-message',errorTexto(),'error');$('stats-consultar').disabled=false;}}
 finally{if(vigente())$('stats-consultar').disabled=false;}
}

function prepararEstadisticas() {

    if (!$('stats-consultar')) return;

    $('stats-consultar').onclick = () => {

        cargarEstadisticas();

    };

    $('stats-limpiar').onclick = () => {

        if (!perfil ||
            !rolesEstadisticas.includes(perfil.rol)) {
            return;
        }

        for (const id of Object.keys(statsFiltros)) {

            const campo = $('stats-' + id);

            if (campo) campo.value = '';

        }

        cargarEstadisticas();

    };

}

// ==========================================
// SIGIE V2.5 - BUSCADOR PARA INFORMES
// ==========================================

let reporteEstudiante = null;
let reporteBusquedaTurno = 0;
let reporteTemporizador = null;
let reporteSesion = null;

function accesoInformes() {
    return perfil &&
        ['inspeccion', 'autoridad'].includes(perfil.rol);
}

function limpiarEstudianteInforme() {

    reporteBusquedaTurno++;

    clearTimeout(reporteTemporizador);

    reporteEstudiante = null;

    $('report-student-id').value = '';

    $('report-student-results').replaceChildren();

    $('report-student-selected').textContent = '';

    $('report-pdf').disabled = true;

    $('report-excel').disabled = true;
}

function buscarEstudianteInforme() {

    limpiarEstudianteInforme();

    $('report-content').replaceChildren();

    const q = $('report-student').value.trim();

    const turno = reporteBusquedaTurno;

    const sesion = revision;

    if (!accesoInformes() || q.length < 2) {
        return;
    }

    reporteTemporizador = setTimeout(async () => {

        try {

            const datos = comprobar(
                await db.rpc(
                    'buscar_estudiantes',
                    { p_busqueda: q }
                )
            );

            if (
                !accesoInformes() ||
                turno !== reporteBusquedaTurno ||
                sesion !== revision
            ) {
                return;
            }

            const contenedor =
                $('report-student-results');

            contenedor.replaceChildren();

            if (!datos || !datos.length) {

                contenedor.append(
                    nodo('p', 'No se encontraron estudiantes.')
                );

                return;
            }

            for (const s of datos) {

                const estudianteId = s.estudiante_id;

                if (!estudianteId) continue;

               

                
const b = boton('', () => {


                    if (
                        !accesoInformes() ||
                        sesion !== revision ||
                        turno !== reporteBusquedaTurno
                    ) return;

                    reporteBusquedaTurno++;

                    reporteEstudiante = s;

                    reporteSesion = revision;

                    $('report-student-id').value =
                        estudianteId;

                  
$('report-student').value =
    `${s.apellidos_nombres} — ${s.codigo_estudiante || 'Sin código'}`;
  

                    contenedor.replaceChildren();

                    $('report-student-selected').textContent =
                        'Estudiante seleccionado correctamente.';

                });

                
b.className = 'search-item';

b.append(

    nodo(
        'strong',
        s.apellidos_nombres
    ),

    nodo(
        'small',
        `${s.grado} · ${s.paralelo}`
    ),

    nodo(
        'small',
        `Código: ${s.codigo_estudiante || 'No disponible'}`
    )

);

contenedor.append(b);

            }

        } catch (e) {

            if (
                turno === reporteBusquedaTurno &&
                sesion === revision &&
                accesoInformes()
            ) {

                $('report-student-results').replaceChildren();

                mensaje(
                    'report-message',
                    'No fue posible realizar la búsqueda.',
                    'error'
                );

            }
        }

    }, 350);
}

// FIN BUSCADOR DE INFORMES


// ==========================================
// SIGIE V2.5 - GENERACION DE INFORMES
// ==========================================

let reporteActual = null;
let reporteTurno = 0;

function valorInforme(id) {
    return $(id).value.trim() || null;
}

function invalidarInforme() {

    reporteTurno++;
    reporteActual = null;

    $('report-pdf').disabled = true;
    $('report-excel').disabled = true;

    $('report-content').replaceChildren();

}

function configurarTipoInforme() {

    invalidarInforme();

    const tipo = $('report-type').value;
    const individual = tipo === 'individual';

    $('report-student-field').hidden = !individual;

    if (!individual) {

        limpiarEstudianteInforme();

        $('report-student').value = '';

    }

    for (const id of [

        'report-grado',
        'report-paralelo',
        'report-docente',
        'report-categoria',
        'report-estado'

    ]) {

        $(id).disabled = individual;

    }

   
// SEGUIMIENTOS OPCIONALES - SIGIE V3.6

$('report-incluir-seguimientos').disabled = false;

$('report-incluir-seguimientos').checked = individual;


    mensaje('report-message', '');

}

function obtenerFiltrosInforme() {

    const tipo = $('report-type').value;

    const desde = valorInforme('report-desde');
    const hasta = valorInforme('report-hasta');

    const grado = valorInforme('report-grado');
    const paralelo = valorInforme('report-paralelo');
    const docente = valorInforme('report-docente');

    if (desde && hasta && desde > hasta) {

        throw new Error(
            'La fecha inicial no puede ser posterior a la final.'
        );

    }

    if (tipo === 'individual') {

        if (
            !reporteEstudiante ||
            reporteSesion !== revision ||
            !$('report-student-id').value
        ) {

            throw new Error(
                'Debe seleccionar un estudiante.'
            );

        }

    }

    if (tipo === 'curso' && (!grado || !paralelo)) {

        throw new Error(
            'Ingrese el grado y paralelo.'
        );

    }

    if (tipo === 'docente' && !docente) {

        throw new Error(
            'Ingrese el nombre del funcionario que registra.'
        );

    }

    if (
        ['diario', 'semanal', 'mensual', 'trimestral']
            .includes(tipo)
        && (!desde || !hasta)
    ) {

        throw new Error(
            'Seleccione las fechas del informe.'
        );

    }

    if (tipo === 'diario' && desde !== hasta) {

        throw new Error(
            'Para un informe diario, ambas fechas deben coincidir.'
        );

    }

    if (tipo === 'semanal') {

        const dias =
            (Date.parse(hasta) - Date.parse(desde))
            / 86400000 + 1;

        if (dias !== 7) {

            throw new Error(
                'Seleccione un periodo de siete dias.'
            );

        }

    }

    if (tipo === 'mensual') {

        const d = new Date(desde + 'T00:00:00Z');

        const ultimo = new Date(Date.UTC(
            d.getUTCFullYear(),
            d.getUTCMonth() + 1,
            0
        )).toISOString().slice(0, 10);

        if (
            d.getUTCDate() !== 1 ||
            hasta !== ultimo
        ) {

            throw new Error(
                'Seleccione el primer y ultimo dia del mes.'
            );

        }

    }

    return {

        tipo,

        periodo: valorInforme('report-periodo'),

        estudiante_id:
            tipo === 'individual'
                ? valorInforme('report-student-id')
                : null,

        grado,
        paralelo,
        docente,

        categoria_id:
            valorInforme('report-categoria'),

        estado:
            valorInforme('report-estado'),

        desde,
        hasta,

      
incluir_seguimientos:
    $('report-incluir-seguimientos').checked,


        incluir_firmas:
            $('report-incluir-firmas').checked

    };

}

async function generarInforme() {

    if (!accesoInformes()) return;

    invalidarInforme();

    const turno = reporteTurno;
    const sesion = revision;

    let filtros;

    try {

        filtros = obtenerFiltrosInforme();

    } catch (e) {

        mensaje(
            'report-message',
            e.message,
            'error'
        );

        return;

    }

    const vigente = () =>
        accesoInformes() &&
        sesion === revision &&
        turno === reporteTurno;

    $('generate-report').disabled = true;

    mensaje(
        'report-message',
        'Generando informe institucional...'
    );

    try {

        let resultado;

        if (filtros.tipo === 'individual') {

            resultado = comprobar(

                await db.rpc(
                    'generar_informe_individual',
                    {
                        p_estudiante_id:
                            filtros.estudiante_id,

                        p_desde: filtros.desde,
                        p_hasta: filtros.hasta,
                        p_periodo: filtros.periodo
                    }
                )

            );

        } else {

            resultado = comprobar(

              
await db.rpc(
    'generar_informe_general_detallado',
    {
        p_busqueda: null,
        p_grado: filtros.grado,
        p_paralelo: filtros.paralelo,
        p_docente: filtros.docente,
        p_categoria_id:
            filtros.categoria_id,
        p_estado: filtros.estado,
        p_desde: filtros.desde,
        p_hasta: filtros.hasta,
        p_periodo: filtros.periodo,
        p_estudiante_id: null,
        p_incluir_seguimientos:
            filtros.incluir_seguimientos
    }
)

            );

        }

        if (!vigente()) return;

        if (
            !resultado ||
            !resultado.resumen ||
            !Array.isArray(resultado.registros)
        ) {

            throw new Error(
                'Respuesta de informe no valida.'
            );

        }

        // Los informes mantienen su filtro historico por funcionario y muestran ambos responsables.
        for(let i=0;i<resultado.registros.length;i+=100){
            const lote=resultado.registros.slice(i,i+100);
            const autores=await autoresIncidencias46(lote.map(r=>r.incidencia_id).filter(Boolean));
            const asMap=await asEstados(lote);
            if(!vigente())return;
            for(const r of lote){r.docente_reporta=autores.get(r.incidencia_id)?.docente_reporta||'No registrado';r.estado_justificacion=asMap.get(r.incidencia_id);}
        }
        reporteActual = {

            datos: resultado,
            filtros,
            sesion

        };

        const resumen = resultado.resumen;

        const panel = nodo('div', null, 'panel');

        panel.append(

            nodo('h2', 'Informe recuperado'),

            nodo(
                'p',
                'Total de incidencias: ' +
                resumen.total
            ),

            nodo(
                'p',
                'Estudiantes reportados: ' +
                resumen.estudiantes_reportados
            ),

            nodo(
                'p',
                'Casos cerrados: ' +
                resumen.cerrados
            ),

            nodo(
                'p',
                'Porcentaje de cierre: ' +
                resumen.porcentaje_cierre + ' %'
            )

        );

        $('report-content').replaceChildren(panel);

        mensaje(
            'report-message',
            'Informacion recuperada correctamente.',
            'success'
        );

    } catch (e) {

        if (!vigente()) return;

        invalidarInforme();

        mensaje(
            'report-message',
            'No fue posible generar el informe.',
            'error'
        );

    } finally {

        if (
            accesoInformes() &&
            sesion === revision
        ) {

            $('generate-report').disabled = false;

        }

    }

}

// FIN GENERACION DE INFORMES

// ==========================================
// SIGIE V2.5 - DOCUMENTO INSTITUCIONAL A4
// ==========================================

function fechaInforme(valor) {

    if (!valor) return 'No registrado';

    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        return valor.split('-').reverse().join('/');
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
        return valor;
    }

    return fecha.toLocaleString('es-EC', {
        timeZone: 'America/Guayaquil'
    });
}


function campoDocumento(contenedor, etiqueta, valor) {

    const camposOpcionales = [

        'Acuerdos',
        'Compromisos',
        'Resultado',
        'Próximo seguimiento'

    ];

    const vacio =
        valor == null ||
        String(valor).trim() === '' ||
        String(valor).trim() === 'No registrado';

    if (
        contenedor.classList.contains('report-followup') &&
        camposOpcionales.includes(etiqueta) &&
        vacio
    ) {

        return;

    }

    const p = nodo('p');

    p.append(

        nodo('strong', etiqueta + ': '),

        document.createTextNode(
            vacio
                ? 'No registrado'
                : String(valor)
        )

    );

    contenedor.append(p);

}


function renderizarInforme() {

    if (
        !accesoInformes() ||
        !reporteActual ||
        reporteActual.sesion !== revision
    ) return;

    const datos = reporteActual.datos;
    const filtros = reporteActual.filtros;
    const resumen = datos.resumen;

    const titulos = {

        individual: 'Informe individual estudiantil',
        curso: 'Informe por grado y paralelo',
        docente: 'Informe por funcionario que registra',
        diario: 'Informe diario de incidencias',
        semanal: 'Informe semanal de incidencias',
        mensual: 'Informe mensual de incidencias',
        trimestral: 'Informe trimestral de incidencias',
        institucional: 'Consolidado institucional'

    };

    const documento = nodo(
        'article', null, 'report-document'
    );

    // 1. ENCABEZADO INSTITUCIONAL

    const encabezado = nodo(
        'header', null, 'report-header'
    );

// LOGOTIPO INSTITUCIONAL

const logo = nodo('img');

logo.src = './ESCUDOS%20DE%20JMM-03.png';

logo.alt = 'Escudo institucional Matovelle';

encabezado.append(logo);

    encabezado.append(

        nodo(
            'h1',
            'UNIDAD EDUCATIVA JULIO MARÍA MATOVELLE'
        ),

        nodo('h2', 'DEPARTAMENTO DE INSPECCIÓN'),

        nodo('p', 'La Troncal - Ecuador'),

        nodo(
            'p',
            'Periodo lectivo: ' +
            (filtros.periodo || 'Todos')
        )

    );

    documento.append(encabezado);

    documento.append(

        nodo(
            'h2',
            titulos[filtros.tipo],
            'report-title'
        ),

        nodo(
            'p',
            'Documento confidencial - Uso institucional'
        )

    );

    campoDocumento(
        documento,
        'Fecha de emisión',
        fechaInforme(
            new Date().toISOString()
        )
    );

    campoDocumento(
        documento,
        'Elaborado por',
        datos.generado_por
    );

    // 2. DATOS INFORMATIVOS

    const informacion = nodo(
        'section', null, 'report-section'
    );

    informacion.append(
        nodo('h3', '1. Datos informativos')
    );

    if (filtros.tipo === 'individual') {

        const estudiante = datos.estudiante || {};
        const registro = datos.registros[0] || {};

        campoDocumento(
            informacion,
            'Estudiante',
            estudiante.apellidos_nombres
        );

        campoDocumento(
            informacion,
            'Código',
            estudiante.codigo
        );

        campoDocumento(
            informacion,
            'Grado o curso',
            registro.grado
        );

        campoDocumento(
            informacion,
            'Paralelo',
            registro.paralelo
        );

        campoDocumento(
            informacion,
            'Docente tutor',
            registro.tutor
        );

        campoDocumento(
            informacion,
            'Representante legal',
            registro.representante_legal
        );

    } else {

        campoDocumento(
            informacion,
            'Grado o curso',
            filtros.grado || 'Todos'
        );

        campoDocumento(
            informacion,
            'Paralelo',
            filtros.paralelo || 'Todos'
        );

        campoDocumento(
            informacion,
            'Funcionario que registra',
            filtros.docente || 'Todos'
        );

        campoDocumento(
            informacion,
            'Estado',
            filtros.estado || 'Todos'
        );

        const categoria =
            $('report-categoria');

        const categoriaSeleccionada =
            categoria.selectedOptions[0];

        campoDocumento(
            informacion,
            'Categoría',
            filtros.categoria_id
                ? categoriaSeleccionada?.textContent
                : 'Todas'
        );

    }

    campoDocumento(
        informacion,
        'Desde',
        filtros.desde
            ? fechaInforme(filtros.desde)
            : 'Sin límite inicial'
    );

    campoDocumento(
        informacion,
        'Hasta',
        filtros.hasta
            ? fechaInforme(filtros.hasta)
            : 'Sin límite final'
    );

    documento.append(informacion);

    // 3. RESUMEN ESTADISTICO

    const estadisticas = nodo(
        'section', null, 'report-section'
    );

    estadisticas.append(
        nodo('h3', '2. Resumen estadístico')
    );

    const tarjetas = nodo(
        'div', null, 'report-summary'
    );

    const indicadores = [

        ['Total de incidencias', resumen.total],

        [
            'Estudiantes reportados',
            resumen.estudiantes_reportados
        ],

        ['Pendientes', resumen.pendientes],

        ['En revisión', resumen.en_revision],

        ['En seguimiento', resumen.en_seguimiento],

        ['Casos cerrados', resumen.cerrados],

        ['Casos abiertos', resumen.abiertos],

        [
            'Porcentaje de cierre',
            resumen.porcentaje_cierre + ' %'
        ]

    ];

// INDICADORES ADICIONALES DEL INFORME INDIVIDUAL

if (filtros.tipo === 'individual') {

    indicadores.push(

        [
            'Seguimientos realizados',
            datos.total_seguimientos ?? '—'
        ],

        [
            'Notificaciones al representante',
            datos.total_notificaciones ?? '—'
        ]

    );

}

    for (const [nombre, valor] of indicadores) {

        const tarjeta = nodo(
            'div', null, 'report-summary-card'
        );

        tarjeta.append(
            nodo('strong', String(valor ?? '—')),
            nodo('span', nombre)
        );

        tarjetas.append(tarjeta);
    }

    estadisticas.append(tarjetas);

    documento.append(estadisticas);

    // 4. DETALLE DE INCIDENCIAS

    const incidencias = nodo(
        'section', null, 'report-section'
    );

    incidencias.append(
        nodo('h3', '3. Registro de incidencias')
    );

    if (!datos.registros.length) {

        incidencias.append(
            nodo(
                'p',
                'No existen incidencias para los filtros seleccionados.'
            )
        );

    }

    for (const r of datos.registros) {

        const tarjeta = nodo(
            'div', null, 'report-incidence'
        );

        tarjeta.append(
            nodo('h3', r.codigo || 'Incidencia')
        );

        campoDocumento(
            tarjeta,
            'Fecha',
            fechaInforme(r.fecha_incidencia)
        );

        campoDocumento(
            tarjeta,
            'Estudiante',
            r.estudiante ||
            datos.estudiante?.apellidos_nombres
        );

        campoDocumento(
            tarjeta,
            'Curso',
            [r.grado, r.paralelo]
                .filter(Boolean).join(' - ')
        );

        campoDocumento(
            tarjeta,
            'Asignatura',
            r.asignatura
        );

        campoDocumento(
            tarjeta,
            'Registrado por',
            r.usuario_reporta
        );
        campoDocumento(tarjeta,'Docente que reporta',r.docente_reporta);

        campoDocumento(
            tarjeta,
            'Categoría',
            r.categoria
        );

        campoDocumento(
            tarjeta,
            'Tipo de incidencia',
            r.tipo_incidencia
        );

        campoDocumento(
            tarjeta,
            'Estado',
            r.estado_justificacion?asLabel(r.estado_justificacion):r.estado
        );

        campoDocumento(
            tarjeta,
            'Descripción',
            r.descripcion
        );

        campoDocumento(
            tarjeta,
            'Acción inmediata',
            r.accion_inmediata
        );

// INFORMACION DEL CIERRE DE INCIDENCIA


if (r.estado === 'Cerrado') {

    campoDocumento(
        tarjeta,
        'Fecha de cierre',
        fechaInforme(r.fecha_cierre)
    );

    campoDocumento(
        tarjeta,
        'Responsable del cierre',
        r.cerrado_por_nombre
    );

}

        // 5. SEGUIMIENTOS INDIVIDUALES

        if (
            filtros.incluir_seguimientos &&
            Array.isArray(r.seguimientos)
        ) {

            tarjeta.append(
                nodo('h3', 'Historial de seguimientos')
            );

            if (!r.seguimientos.length) {
                tarjeta.append(
                    nodo('p', 'Sin seguimientos registrados.')
                );
            }

            for (const s of r.seguimientos) {

                const seguimiento = nodo(
                    'div', null, 'report-followup'
                );

                seguimiento.append(
                    nodo(
                        'strong',
                        s.tipo_accion || 'Intervención'
                    )
                );

                campoDocumento(
                    seguimiento,
                    'Fecha',
                    fechaInforme(s.fecha_seguimiento)
                );

                campoDocumento(
                    seguimiento,
                    'Responsable',
                    s.responsable
                );

                campoDocumento(
                    seguimiento,
                    'Descripción',
                    s.descripcion
                );

                campoDocumento(
                    seguimiento,
                    'Acuerdos',
                    s.acuerdos
                );

                campoDocumento(
                    seguimiento,
                    'Compromisos',
                    s.compromisos
                );

                campoDocumento(
                    seguimiento,
                    'Resultado',
                    s.resultado
                );

                campoDocumento(
                    seguimiento,
                    'Próximo seguimiento',
                    fechaInforme(
                        s.fecha_proximo_seguimiento
                    )
                );

                campoDocumento(
                    seguimiento,
                    'Representante notificado',
                    s.representante_notificado === true
                        ? 'Sí'
                        : s.representante_notificado === false
                            ? 'No'
                            : 'No registrado'
                );

                tarjeta.append(seguimiento);

            }

        }

        incidencias.append(tarjeta);

    }

    documento.append(incidencias);

    // 6. FIRMAS DE RESPONSABILIDAD

    if (filtros.incluir_firmas) {

        const firmas = nodo(
            'div', null, 'report-signatures'
        );

        for (const cargo of [

            'Departamento de Inspección',
            'Autoridad institucional'

        ]) {

            firmas.append(
                nodo(
                    'div',
                    cargo,
                    'report-signature'
                )
            );

        }

        documento.append(firmas);

    }

    // 7. PIE DE PAGINA

    const pie = nodo(
        'footer', null, 'report-footer'
    );

    pie.append(

        nodo('strong', 'Somos Matovelle'),

        nodo(
            'p',
            'Documento generado mediante SIGIE-Matovelle'
        ),

        nodo(
            'p',
            'Información confidencial - Uso institucional'
        )

    );

    documento.append(pie);

    $('report-content').replaceChildren(documento);

    $('report-pdf').disabled = false;
$('report-excel').disabled = typeof XLSX === 'undefined';
}

// FIN DOCUMENTO INSTITUCIONAL A4


// ==========================================
// SIGIE V2.5 - ACTIVACION DE INFORMES Y PDF
// ==========================================

function limpiarFiltrosInforme() {

    invalidarInforme();

    limpiarEstudianteInforme();

    reporteSesion = null;
$('report-periodo').value = '2026-2027';
    for (const id of [

     
        'report-student',
        'report-grado',
        'report-paralelo',
        'report-docente',
        'report-categoria',
        'report-estado',
        'report-desde',
        'report-hasta'

    ]) {

        $(id).value = '';

    }

    
// SIGIE V3.6.5 - RESTABLECER FILTROS INTELIGENTES

$('report-docente-results').replaceChildren();

actualizarGradosInforme();

// FIN DE RESTABLECIMIENTO DE FILTROS

$('report-type').value = 'individual';


    $('report-incluir-seguimientos').checked = true;

    $('report-incluir-firmas').checked = true;

    configurarTipoInforme();

    const panel = nodo(
        'div', null, 'report-empty'
    );

    panel.append(

        nodo('h3', 'Vista previa del informe'),

        nodo(
            'p',
            'Seleccione el tipo de informe y configure los filtros.'
        )

    );

    $('report-content').replaceChildren(panel);

    mensaje('report-message', '');

}

function guardarInformePDF() {

    if (

        !accesoInformes() ||
        !reporteActual ||
        reporteActual.sesion !== revision ||
        !$('report-content').querySelector(
            '.report-document'
        )

    ) {

        mensaje(
            'report-message',
            'Genere primero una vista previa del informe.',
            'error'
        );

        return;

    }

    const tituloAnterior = document.title;

    const tituloPDF =
        'SIGIE-Informe-' +
        reporteActual.filtros.tipo + '-' +
        new Date().toISOString().slice(0, 10);

    document.title = tituloPDF;

    document.body.classList.add(
        'sigie-print-report'
    );

    try {

        window.print();

    } finally {

        document.body.classList.remove(
            'sigie-print-report'
        );

        document.title = tituloAnterior;

    }

}

function prepararInformes() {

    if (!$('generate-report')) return;

// SIGIE V3.6.5 - EVENTOS DE FILTROS INTELIGENTES

$('report-periodo').addEventListener(
    'change',
    () => {

        $('report-grado').value = '';
        $('report-paralelo').value = '';

        actualizarGradosInforme();

        invalidarInforme();

    }
);

$('report-grado').addEventListener(
    'change',
    () => {

        $('report-paralelo').value = '';

        actualizarParalelosInforme();

        invalidarInforme();

    }
);

$('report-docente').addEventListener(
    'input',
    buscarUsuarioInforme
);

$('report-docente').addEventListener(
    'focus',
    buscarUsuarioInforme
);

$('report-docente').addEventListener(
    'keydown',
    evento => {

        if (evento.key === 'Escape') {

            $('report-docente-results')
                .replaceChildren();

        }

    }
);

$('report-type').addEventListener(
    'change',
    () => {

        $('report-docente-results')
            .replaceChildren();

    }
);

// FIN DE EVENTOS DE FILTROS INTELIGENTES


    $('report-type').addEventListener(
        'change',
        configurarTipoInforme
    );

    $('report-student').addEventListener(
        'input',
        () => {

            invalidarInforme();

            buscarEstudianteInforme();

        }
    );

    for (const id of [

        'report-periodo',
        'report-grado',
        'report-paralelo',
        'report-docente',
        'report-categoria',
        'report-estado',
        'report-desde',
        'report-hasta',
        'report-incluir-seguimientos',
        'report-incluir-firmas'

    ]) {

        $(id).addEventListener(
            'change',
            invalidarInforme
        );

        $(id).addEventListener(
            'input',
            invalidarInforme
        );

    }

    $('generate-report').onclick = async () => {

        if (!accesoInformes()) return;

        await generarInforme();

        if (
            accesoInformes() &&
            reporteActual &&
            reporteActual.sesion === revision
        ) {

            renderizarInforme();

        }

    };

    $('report-pdf').onclick =
        guardarInformePDF;

    $('report-limpiar').onclick = () => {

        if (!accesoInformes()) return;

        limpiarFiltrosInforme();

    };

    $('report-excel').disabled = true;

    window.addEventListener(

        'afterprint',

        () => {

            document.body.classList.remove(
                'sigie-print-report'
            );

        }

    );

    let sesionAnterior = null;
    let revisionAnterior = null;

    function sincronizarInformes() {

        const permitido = !!accesoInformes();

        const sesionActual =
            permitido ? perfil : null;

        if (

            sesionActual !== sesionAnterior ||
            revision !== revisionAnterior

        ) {

            sesionAnterior = sesionActual;
            revisionAnterior = revision;

            limpiarFiltrosInforme();

            $('generate-report').disabled =
                !permitido;

            $('report-limpiar').disabled =
                !permitido;

            if (permitido) {

                llenarSelect(
                    'report-categoria',
                    categorias,
                    'Todas'
                );

            }

        }

    }

    const observador = new MutationObserver(
        sincronizarInformes
    );

    observador.observe(
        $('app-screen'),
        {
            attributes: true,
            attributeFilter: ['hidden']
        }
    );

    observador.observe(
        $('user-role'),
        {
            childList: true,
            characterData: true,
            subtree: true
        }
    );

    sincronizarInformes();

}

// FIN ACTIVACION DE INFORMES Y PDF

// ============================================
// SIGIE V3.3 - EXPORTACION A EXCEL
// ============================================

async function exportarInformeExcel() {

    // 1. VALIDAR ACCESO Y SESION

    if (
        !accesoInformes() ||
        !reporteActual ||
        reporteActual.sesion !== revision ||
        !$('report-content').querySelector(
            '.report-document'
        )
    ) {

        mensaje(
            'report-message',
            'Genere primero una vista previa del informe.',
            'error'
        );

        return;
    }

    if (typeof XLSX === 'undefined') {

        mensaje(
            'report-message',
            'La biblioteca de Excel no está disponible.',
            'error'
        );

        return;
    }

    try {

        const datos = reporteActual.datos;
        const filtros = reporteActual.filtros;
        const resumen = datos.resumen;

        if (!Array.isArray(datos.registros) || !resumen) {
            throw new Error('Estructura de informe inválida');
        }

        const registros = datos.registros;

        const libro = XLSX.utils.book_new();

        // FUNCION AUXILIAR PARA CREAR HOJAS

        function agregarHoja(nombre, filas, anchos) {

            const hoja = XLSX.utils.aoa_to_sheet(filas);

// FORMATO DE FECHAS EN EXCEL - SIGIE V3.4

if (
    nombre === 'Incidencias' ||
    nombre === 'Seguimientos'
) {

    const columnasFecha = [
        'Fecha',
        'Fecha de cierre',
        'Próximo seguimiento'
    ];

    for (let c = 0; c < filas[0].length; c++) {

        if (!columnasFecha.includes(filas[0][c])) {
            continue;
        }

        for (let f = 1; f < filas.length; f++) {

            const direccion = XLSX.utils.encode_cell({
                r: f,
                c: c
            });

            const celda = hoja[direccion];

            if (!celda || typeof celda.v !== 'string') {
                continue;
            }

            const coincidencia = celda.v.trim().match(
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
            );

            if (!coincidencia) continue;

            const dia = Number(coincidencia[1]);
            const mes = Number(coincidencia[2]);
            const anio = Number(coincidencia[3]);

            const fecha = new Date(
                Date.UTC(anio, mes - 1, dia)
            );

            if (
                fecha.getUTCDate() !== dia ||
                fecha.getUTCMonth() !== mes - 1 ||
                fecha.getUTCFullYear() !== anio
            ) {
                continue;
            }

            hoja[direccion] = {

                t: 'n',

                v: (
                    fecha.getTime() -
                    Date.UTC(1899, 11, 30)
                ) / 86400000,

                z: 'dd/mm/yyyy'

            };

        }

    }

}

// FIN FORMATO DE FECHAS SIGIE V3.4

            hoja['!cols'] = anchos.map(
                ancho => ({ wch: ancho })
            );

// FILTROS AUTOMATICOS DE EXCEL

if (
    nombre !== 'Resumen' &&
    filas.length > 1 &&
    hoja['!ref']
) {

    hoja['!autofilter'] = {
        ref: hoja['!ref']
    };

}

            XLSX.utils.book_append_sheet(
                libro,
                hoja,
                nombre
            );
        }

        // OBTENER CAMPOS VISIBLES DEL INFORME

        function camposVisibles(elemento) {

            const campos = {};

            for (const p of elemento.children) {

                if (p.tagName !== 'P') continue;

                const etiqueta = p.querySelector('strong');

                if (!etiqueta) continue;

                const nombre = etiqueta.textContent
                    .replace(/:\s*$/, '')
                    .trim();

                campos[nombre] = p.textContent
                    .slice(etiqueta.textContent.length)
                    .trim();
            }

            return campos;
        }

        const tarjetas = Array.from(
            $('report-content').querySelectorAll(
                '.report-incidence'
            )
        );

        if (tarjetas.length !== registros.length) {
            throw new Error('Vista previa inconsistente');
        }

        // 2. HOJA RESUMEN

        const filasResumen = [

            ['UNIDAD EDUCATIVA JULIO MARÍA MATOVELLE'],
            ['DEPARTAMENTO DE INSPECCIÓN'],
            ['SIGIE-MATOVELLE'],
            ['Documento confidencial - Uso institucional'],
            [],
            ['Tipo de informe', filtros.tipo],
            ['Periodo lectivo', $('report-periodo').value],
            ['Fecha de emisión', new Date().toLocaleString('es-EC')],
            ['Elaborado por', $('user-name').textContent],
         
// DATOS INFORMATIVOS DEL ESTUDIANTE

...(
    filtros.tipo === 'individual'

    ? [

        [],
        ['1. DATOS INFORMATIVOS'],

        [
            'Estudiante',
            datos.estudiante?.apellidos_nombres
                ?? 'No registrado'
        ],

        [
            'Código estudiantil',
            datos.estudiante?.codigo
                ?? 'No registrado'
        ],

        [
            'Grado o curso',
            datos.registros[0]?.grado
                ?? 'No registrado'
        ],

        [
            'Paralelo',
            datos.registros[0]?.paralelo
                ?? 'No registrado'
        ],

        [
            'Docente tutor',
            datos.registros[0]?.tutor
                ?? 'No registrado'
        ],

        [
            'Representante legal',
            datos.registros[0]?.representante_legal
                ?? 'No registrado'
        ]

    ]

    : [

        [],
        ['1. FILTROS DEL INFORME'],

        ['Grado o curso', filtros.grado || 'Todos'],

        ['Paralelo', filtros.paralelo || 'Todos'],

        ['Funcionario que registra', filtros.docente || 'Todos'],

        ['Estado', filtros.estado || 'Todos']

    ]

),

[],
['2. RESUMEN ESTADÍSTICO'],
  
         [],
            ['INDICADOR', 'VALOR'],
            ['Total de incidencias', resumen.total],
            ['Estudiantes reportados', resumen.estudiantes_reportados],
            ['Pendientes', resumen.pendientes],
            ['En revisión', resumen.en_revision],
            ['En seguimiento', resumen.en_seguimiento],
            ['Casos cerrados', resumen.cerrados],
            ['Casos abiertos', resumen.abiertos],
            ['Porcentaje de cierre (%)', resumen.porcentaje_cierre]

        ];

        if (filtros.tipo === 'individual') {

            filasResumen.push(

                [
                    'Seguimientos realizados',
                    datos.total_seguimientos ?? ''
                ],

                [
                    'Notificaciones al representante',
                    datos.total_notificaciones ?? ''
                ]

            );

        }

        agregarHoja(
            'Resumen',
            filasResumen,
            [65, 45]
        );

        // 3. HOJA INCIDENCIAS

        const filasIncidencias = [[

            'Código',
            'Fecha',
            'Estudiante',
            'Curso',
            'Asignatura',
            'Registrado por',
            'Docente que reporta',
            'Categoría',
            'Tipo de incidencia',
            'Estado',
            'Descripción',
            'Acción inmediata',
            'Fecha de cierre',
            'Responsable del cierre'

        ]];

        const camposIncidencias = [

            'Fecha',
            'Estudiante',
            'Curso',
            'Asignatura',
            'Registrado por',
            'Docente que reporta',
            'Categoría',
            'Tipo de incidencia',
            'Estado',
            'Descripción',
            'Acción inmediata',
            'Fecha de cierre',
            'Responsable del cierre'

        ];

        tarjetas.forEach((tarjeta, i) => {

            const campos = camposVisibles(tarjeta);

            filasIncidencias.push([

                registros[i].codigo ?? '',

                ...camposIncidencias.map(
                    campo => campos[campo] ?? ''
                )

            ]);

        });

        agregarHoja(
            'Incidencias',
            filasIncidencias,
            [25, 18, 38, 25, 25, 30, 30, 30, 30,
             20, 70, 70, 28, 30]
        );

        // 4. HOJA SEGUIMIENTOS

        const filasSeguimientos = [[

            'Código de incidencia',
            'Fecha',
            'Responsable',
            'Intervención',
            'Descripción',
            'Acuerdos',
            'Compromisos',
            'Resultado',
            'Próximo seguimiento',
            'Representante notificado'

        ]];

        if (filtros.incluir_seguimientos) {

            tarjetas.forEach((tarjeta, i) => {

                const seguimientos =
                    tarjeta.querySelectorAll(
                        '.report-followup'
                    );

                for (const seguimiento of seguimientos) {

                    const campos =
                        camposVisibles(seguimiento);

                    filasSeguimientos.push([

                        registros[i].codigo ?? '',
                        campos['Fecha'] ?? '',
                        campos['Responsable'] ?? '',

                        seguimiento.querySelector('strong')
                            ?.textContent ?? '',

                        campos['Descripción'] ?? '',
                        campos['Acuerdos'] ?? '',
                        campos['Compromisos'] ?? '',
                        campos['Resultado'] ?? '',
                        campos['Próximo seguimiento'] ?? '',
                        campos['Representante notificado'] ?? ''

                    ]);

                }

            });

        } else {

            filasSeguimientos.push([
                'Historial no incluido por el usuario'
            ]);

        }

        agregarHoja(
            'Seguimientos',
            filasSeguimientos,
            [25, 25, 30, 30, 70, 60, 60, 60, 25, 25]
        );

        // 5. HOJA ESTADISTICAS

        const filasEstadisticas = [[

            'Clasificación',
            'Descripción',
            'Total',
            'Porcentaje (%)'

        ]];

        const clasificaciones = [

            'Categoría',
            'Tipo de incidencia',
            'Estado',
            'Curso',
            'Asignatura',
            'Registrado por'

        ];

        for (const clasificacion of clasificaciones) {

            const grupos = new Map();

            for (const tarjeta of tarjetas) {

                const campos = camposVisibles(tarjeta);

                const clave =
                    campos[clasificacion] || 'No registrado';

                grupos.set(
                    clave,
                    (grupos.get(clave) || 0) + 1
                );

            }

            for (const [nombre, total] of grupos) {

                filasEstadisticas.push([

                    clasificacion,
                    nombre,
                    total,

                    registros.length
                        ? Number(
                            (total / registros.length * 100)
                                .toFixed(2)
                        )
                        : 0

                ]);

            }

        }

        agregarHoja(
            'Estadísticas',
            filasEstadisticas,
            [30, 50, 15, 20]
        );

        // 6. DESCARGAR ARCHIVO EXCEL

        const nombreArchivo =
            'SIGIE-Informe-' +
            filtros.tipo + '-' +
            new Date().toISOString().slice(0, 10) +
            '.xlsx';

      await descargarExcelInstitucional(
    libro,
    nombreArchivo
);

        mensaje(
            'report-message',
            'Informe Excel generado correctamente.',
            'success'
        );

    } catch (error) {

        mensaje(
            'report-message',
            'No fue posible exportar el informe a Excel.',
            'error'
        );

    }

}

// FIN EXPORTACION A EXCEL SIGIE V3.3

// =============================================
// SIGIE V3.5 - DISEÑO INSTITUCIONAL EXCEL
// =============================================

async function descargarExcelInstitucional(
    libro,
    nombreArchivo
) {

    const informeOriginal = reporteActual;
    const sesionOriginal = revision;

    if (typeof ExcelJS === 'undefined') {
        throw new Error('ExcelJS no disponible');
    }

    const colores = {
        vino: 'FF73253E',
        azul: 'FF203653',
        dorado: 'FFD4B477',
        blanco: 'FFFFFFFF',
        gris: 'FFF3F5F8',
        borde: 'FFDCE2EA',
        texto: 'FF243247',
        verde: 'FFE2F0D9',
        amarillo: 'FFFFF2CC',
        rojo: 'FFFCE4D6'
    };

    const archivoBase = XLSX.write(libro, {
        bookType: 'xlsx',
        type: 'array'
    });

    const excel = new ExcelJS.Workbook();

    await excel.xlsx.load(archivoBase);

    excel.creator = 'SIGIE-Matovelle';
    excel.created = new Date();

    // FORMATO GENERAL DE LAS HOJAS

    excel.eachSheet(hoja => {

        hoja.properties.defaultRowHeight = 23;

        hoja.views = [{
            showGridLines: false
        }];

        hoja.eachRow((fila, numero) => {

            fila.eachCell(
                { includeEmpty: true },
                celda => {

                    celda.font = {
                        name: 'Calibri',
                        size: 11,
                        color: { argb: colores.texto }
                    };

                    celda.alignment = {
                        vertical: 'middle',
                        horizontal: 'left',
                        wrapText: true
                    };

                    celda.border = {
                        bottom: {
                            style: 'thin',
                            color: {
                                argb: colores.borde
                            }
                        }
                    };

                    if (numero % 2 === 0) {

                        celda.fill = {
                            type: 'pattern',
                            pattern: 'solid',
                            fgColor: {
                                argb: colores.gris
                            }
                        };

                    }

                }
            );

        });

        // FORMATO DE ENCABEZADOS

        function encabezado(numero, color) {

            const fila = hoja.getRow(numero);

            for (
                let c = 1;
                c <= hoja.columnCount;
                c++
            ) {

                const celda = fila.getCell(c);

                celda.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: color }
                };

                celda.font = {
                    name: 'Calibri',
                    size: 11,
                    bold: true,
                    color: {
                        argb: colores.blanco
                    }
                };

                celda.alignment = {
                    vertical: 'middle',
                    horizontal: 'center',
                    wrapText: true
                };

            }

            fila.height = 30;

        }

        // HOJA RESUMEN

        if (hoja.name === 'Resumen') {

            for (let f = 1; f <= 3; f++) {

                hoja.mergeCells(f, 1, f, 2);

                encabezado(f, colores.vino);

            }

            hoja.getCell('A1').font = {
                name: 'Calibri',
                size: 14,
                bold: true,
                color: {
                    argb: colores.blanco
                }
            };

            hoja.getRow(1).height = 35;

            hoja.mergeCells('A4:B4');

            hoja.getCell('A4').font = {
                italic: true,
                size: 10,
                color: {
                    argb: colores.vino
                }
            };

            hoja.getCell('A4').alignment = {
                horizontal: 'center'
            };

            hoja.eachRow((fila, numero) => {

                const texto = String(
                    fila.getCell(1).value ?? ''
                );

                if (
                    texto.startsWith('1.') ||
                    texto.startsWith('2.')
                ) {

                    encabezado(
                        numero,
                        colores.azul
                    );

                }

                if (texto === 'INDICADOR') {

                    encabezado(
                        numero,
                        colores.vino
                    );

                }

                if (numero > 4 &&
                    !texto.startsWith('1.') &&
                    !texto.startsWith('2.') &&
                    texto !== 'INDICADOR'
                ) {

                    fila.getCell(1).font = {
                        name: 'Calibri',
                        size: 11,
                        bold: true,
                        color: {
                            argb: colores.azul
                        }
                    };

                }

            });

            hoja.getColumn(1).width = 48;
            hoja.getColumn(2).width = 55;

            hoja.properties.tabColor = {
                argb: colores.vino
            };

            const pie = hoja.addRow([
                'Somos Matovelle'
            ]);

            hoja.mergeCells(
                pie.number, 1,
                pie.number, 2
            );

            encabezado(
                pie.number,
                colores.vino
            );

        } else {

            // HOJAS DE REGISTROS

            encabezado(1, colores.azul);

            hoja.views = [{
                state: 'frozen',
                ySplit: 1,
                showGridLines: false
            }];

            const hojaOriginal =
                libro.Sheets[hoja.name];

            if (
                hojaOriginal &&
                hojaOriginal['!autofilter']
            ) {

                hoja.autoFilter =
                    hojaOriginal['!autofilter'].ref;

            }

            hoja.properties.tabColor = {
                argb: colores.azul
            };

            // COLORES SEGUN EL ESTADO

            hoja.eachRow((fila, numero) => {

                if (numero === 1) return;

                let altura = 23;

                fila.eachCell((celda, columna) => {

                    const texto = String(
                        celda.value ?? ''
                    );

                    const ancho =
                        hoja.getColumn(columna).width
                        || 20;

                    const lineas = texto
                        .split('\n')
                        .reduce(
                            (total, linea) =>
                                total + Math.max(
                                    1,
                                    Math.ceil(
                                        linea.length /
                                        Math.max(1, ancho - 2)
                                    )
                                ),
                            0
                        );

                    altura = Math.max(
                        altura,
                        lineas * 16
                    );

                    const titulo = String(
                        hoja.getRow(1)
                            .getCell(columna).value ?? ''
                    );

                    if (titulo !== 'Estado') return;

                    const estadosColor = {
                        'Cerrado': colores.verde,
                        'Pendiente': colores.rojo,
                        'En revisión': colores.amarillo,
                        'En seguimiento': colores.amarillo
                    };

                    if (estadosColor[texto]) {

                        celda.fill = {
                            type: 'pattern',
                            pattern: 'solid',
                            fgColor: {
                                argb: estadosColor[texto]
                            }
                        };

                        celda.font = {
                            bold: true,
                            color: {
                                argb: colores.azul
                            }
                        };

                    }

                });

                fila.height = Math.min(
                    altura,
                    409
                );

            });

        }

    });

    // GENERAR ARCHIVO CON ESTILOS

    const buffer = await excel.xlsx.writeBuffer();

    // VERIFICAR QUE EL INFORME SIGA VIGENTE

    if (
        !accesoInformes() ||
        revision !== sesionOriginal ||
        reporteActual !== informeOriginal
    ) {
        throw new Error('Informe no vigente');
    }

    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    const url = URL.createObjectURL(blob);

    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download = nombreArchivo;

    document.body.appendChild(enlace);

    enlace.click();
    enlace.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);

}

// FIN DISEÑO INSTITUCIONAL EXCEL SIGIE V3.5


// ======================================================
// SIGIE V3.7 - PANEL DE ADMINISTRACION INSTITUCIONAL
// ======================================================

let adminTurno = 0;

const adminIndicadores = {

    'admin-periodos': 'periodos_lectivos',
    'admin-estudiantes': 'estudiantes',
    'admin-docentes': 'docentes',
    'admin-cursos': 'cursos',
    'admin-representantes': 'representantes',
    'admin-matriculas': 'matriculas',
    'admin-asignaturas': 'asignaturas',
    'admin-horarios': 'horarios',
    'admin-usuarios': 'usuarios',
    'admin-categorias': 'categorias_incidencias',
    'admin-tipos': 'tipos_incidencias',
    'admin-auditorias': 'auditorias_administrativas'

};

const adminComplementarios = {

    'admin-periodos-activos': 'periodos_activos',
    'admin-estudiantes-activos': 'estudiantes_activos',
    'admin-docentes-activos': 'docentes_activos',
    'admin-cursos-activos': 'cursos_activos',
    'admin-matriculas-activas': 'matriculas_activas',
    'admin-usuarios-activos': 'usuarios_activos'

};

// Verificar acceso al panel administrativo.

function accesoResumenAdmin(){

    return Boolean(
        perfil &&
        perfil.rol === 'administrador'
    );

}

// Limpiar los indicadores administrativos.

function limpiarResumenAdmin(){

    adminTurno++;

    for(const id of Object.keys(adminIndicadores)){

        const elemento = $(id);

        if(elemento){
            elemento.textContent = '—';
        }

    }

    for(const id of Object.keys(adminComplementarios)){

        const elemento = $(id);

        if(elemento){
            elemento.textContent = 'Pendiente de carga';
        }

    }

    if($('admin-message')){
        $('admin-message').textContent = '';
    }

    if($('admin-ultima-actualizacion')){

        $('admin-ultima-actualizacion').textContent =
            'Informacion pendiente de actualizacion.';

    }

    if($('admin-refresh')){
        $('admin-refresh').disabled = true;
    }

}

// Mostrar los indicadores recibidos.

function mostrarResumenAdmin(datos){

    if(!accesoResumenAdmin())return;

    const formato = new Intl.NumberFormat('es-EC');

    for(const [id, campo] of Object.entries(adminIndicadores)){

        if($(id)){

            $(id).textContent =
                formato.format(datos[campo]);

        }

    }

    for(const [id, campo] of Object.entries(adminComplementarios)){

        const cantidad = datos[campo];

        const femenino =
            id === 'admin-matriculas-activas';

        const etiqueta = femenino
            ? (cantidad === 1 ? 'activa' : 'activas')
            : (cantidad === 1 ? 'activo' : 'activos');

        if($(id)){

            $(id).textContent =
                `${formato.format(cantidad)} ${etiqueta}`;

        }

    }

    const fecha = new Intl.DateTimeFormat('es-EC', {

        timeZone: 'America/Guayaquil',
        dateStyle: 'short',
        timeStyle: 'medium'

    }).format(new Date());

    if($('admin-ultima-actualizacion')){

        $('admin-ultima-actualizacion').textContent =
            `Ultima actualizacion: ${fecha}`;

    }

}

// Consultar los indicadores desde Supabase.

async function cargarResumenAdmin(){

    if(!accesoResumenAdmin()){

        limpiarResumenAdmin();
        return;

    }

    limpiarResumenAdmin();

    const turno = ++adminTurno;
    const sesionActual = revision;

    const vigente = () =>

        turno === adminTurno &&
        sesionActual === revision &&
        accesoResumenAdmin() &&
        $('page-administracion') &&
        !$('page-administracion').hidden;

    if(!vigente())return;

    const boton = $('admin-refresh');
    const mensajeAdmin = $('admin-message');

    if(boton){
        boton.disabled = true;
    }

    if(mensajeAdmin){
        mensajeAdmin.textContent =
            'Cargando indicadores institucionales...';
    }

    try{

        const {data, error} = await db.rpc(
            'admin_obtener_resumen'
        );

        // Impedir respuestas de sesiones anteriores.

        if(!vigente())return;

        if(error)throw error;

        const campos = [

            ...Object.values(adminIndicadores),
            ...Object.values(adminComplementarios)

        ];

        const datosValidos = data && campos.every(
            campo =>
                Number.isSafeInteger(data[campo]) &&
                data[campo] >= 0
        );

        if(!datosValidos){

            throw new Error(
                'Respuesta administrativa incompleta'
            );

        }

        mostrarResumenAdmin(data);

        if(mensajeAdmin){

            mensajeAdmin.textContent =
                'Indicadores actualizados correctamente.';

        }

    }catch(error){

        if(!vigente())return;

        limpiarResumenAdmin();

        if(mensajeAdmin){

            mensajeAdmin.textContent =
                error?.code === '42501'
                ? 'Acceso administrativo no autorizado.'
                : 'No fue posible cargar los indicadores.';

        }

        if(boton && error?.code !== '42501'){
            boton.disabled = false;
        }

    }finally{

        if(vigente() && boton){
            boton.disabled = false;
        }

    }

}

// Configurar el boton de actualizacion.

function prepararAdministracion(){

    const boton = $('admin-refresh');

    if(boton){

        boton.addEventListener(
            'click',
            cargarResumenAdmin
        );

    }

}

// FIN PANEL DE ADMINISTRACION SIGIE V3.7




// SIGIE V4.0 - RETIROS (sin fotografias)
let retiroTurno=0, retiroBusqueda=0, retiroAlumno=null, retiroTimer=null, retiroOcupado=false;
function accesoRetiros(){return ['inspeccion','recepcion','autoridad'].includes(perfil?.rol);}
function retiroVigente(r){return r===revision && accesoRetiros() && !$('page-retiros').hidden;}
const parentescosRetiro = ['Madre','Padre','Hermano/a','Abuelo/a','Tío/a','Primo/a','Representante legal','Apoderado/a','Otro'];
function representanteRetiro(){
    const nombre=String(retiroAlumno?.representante||'').trim();
    return nombre && nombre!=='Representante no registrado' ? nombre : '';
}
function actualizarPersonaRetiro(){
    const representante=representanteRetiro(), modo=$('retiro-persona-modo');
    $('retiro-representante').value=representante || (retiroAlumno?'Representante no registrado':'');
    modo.disabled=!retiroAlumno;
    modo.options[1].disabled=!representante;
    const otra=modo.value==='otra';
    $('retiro-persona').readOnly=!otra;
    $('retiro-persona').value=modo.value==='representante'?representante:'';
    $('retiro-observaciones').required=otra;
    $('retiro-observaciones-label').textContent=otra?'Justificación de la autorización (obligatoria)':'Observaciones (opcional)';
}
function actualizarMotivoRetiro(){
    const otro=$('retiro-motivo').value==='Otro motivo';
    $('retiro-otro-motivo-box').hidden=!otro;
    $('retiro-otro-motivo').disabled=!otro;
    $('retiro-otro-motivo').required=otro;
    if(!otro)$('retiro-otro-motivo').value='';
}
function limpiarRetiros(){
    retiroTurno++; retiroBusqueda++; clearTimeout(retiroTimer);
    retiroAlumno=null; retiroOcupado=false;
    $('retiro-form').reset(); actualizarPersonaRetiro(); actualizarMotivoRetiro(); $('retiro-search-results').replaceChildren();
    $('retiro-list').replaceChildren(); $('retiro-selected').textContent='';
    $('retiro-reportes')?.remove(); $('retiro-resumen')?.remove();
    if ($('retiro-hasta')) $('retiro-hasta').value=fechaHora().fecha;
    if ($('retiro-hasta-box')) $('retiro-hasta-box').hidden=true;
    $('retiro-date').value=fechaHora().fecha; $('retiro-save').disabled=true;
    $('retiro-refresh').disabled=false; mensaje('retiro-message','');
}
function fechaRetiro(v){
    return v ? new Intl.DateTimeFormat('es-EC',{timeZone:'America/Guayaquil',dateStyle:'short',timeStyle:'short'}).format(new Date(v)) : '—';
}
function fechaRetiroDia(valor){
    const partes=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
        timeZone:'America/Guayaquil',year:'numeric',month:'2-digit',day:'2-digit'
    }).formatToParts(new Date(valor)).map(x=>[x.type,x.value]));
    return `${partes.year}-${partes.month}-${partes.day}`;
}
function errorRetiro(e){
    if(e?.code==='23505')return 'Ya existe una autorización pendiente.';
    if(e?.code==='42501')return 'Acceso no autorizado.';
    if(e?.code==='P0001')return e.message;
    return errorTexto();
}

// SIGIE V4.2 - Alertas sonoras de retiros

let retiroAlertaContexto = null;
let retiroAlertaClave = '';
let retiroAlertasVistas = new Set();

function activarSonidoRetiros(){
    if(perfil?.rol !== 'recepcion') return;

    try {
        const Audio = window.AudioContext ||
                      window.webkitAudioContext;

        if(!Audio) return;

        if(!retiroAlertaContexto){
            retiroAlertaContexto = new Audio();
        }

        retiroAlertaContexto.resume().catch(()=>{});
    } catch(e){
        console.warn('Audio no disponible', e);
    }
}

document.addEventListener(
    'click', activarSonidoRetiros
);

function sonarAlertaRetiro(){
    try {
        const ctx = retiroAlertaContexto;

        if(!ctx || ctx.state !== 'running') return;

        [0, 0.25, 0.50].forEach((inicio, i)=>{
            const oscilador = ctx.createOscillator();
            const volumen = ctx.createGain();

            oscilador.type = 'sine';
            oscilador.frequency.value =
                i === 2 ? 1000 : 800;

            volumen.gain.value = 0.15;

            oscilador.connect(volumen);
            volumen.connect(ctx.destination);

            oscilador.start(ctx.currentTime + inicio);
            oscilador.stop(
                ctx.currentTime + inicio + 0.18
            );
        });
    } catch(e){
        console.warn('Error de alerta sonora', e);
    }
}

function detectarNuevosRetiros(datos){
    if(perfil?.rol !== 'recepcion') return;

    const clave = revision + ':' +
        perfil.id + ':' + $('retiro-date').value;

    const pendientes = datos.filter(
        item => item.estado === 'Autorizado'
    );

    if(retiroAlertaClave !== clave){
        retiroAlertaClave = clave;
        retiroAlertasVistas = new Set(
            pendientes.map(item => item.id)
        );
        return;
    }

    const nuevos = pendientes.filter(
        item => !retiroAlertasVistas.has(item.id)
    );

    pendientes.forEach(
        item => retiroAlertasVistas.add(item.id)
    );

    if(nuevos.length > 0){
        sonarAlertaRetiro();

        mensaje(
            'retiro-message',
            'Nuevas autorizaciones de retiro: ' +
            nuevos.length,
            'success'
        );
    }
}

// =================================================
// SIGIE V4.3 - INFORMES Y ESTADISTICAS DE RETIROS
// =================================================

function prepararInformesRetiros(datos) {

    $('retiro-reportes')?.remove();

    // Acceso exclusivo de Inspeccion.
    if (!accesoPeriodoRetiros()) return;

    const revisionInforme = revision;
    const usuarioInforme = perfil.id;
    const desde = $('retiro-date').value;
    const hasta = $('retiro-hasta').value;
    const fecha = `${desde}_a_${hasta}`;
    const periodo = `${fechaVisible(desde)} al ${fechaVisible(hasta)}`;
    const turnoInforme = retiroTurno;

    const responsable = perfil.apellidos_nombres;

    function informeVigente() {
        return accesoPeriodoRetiros()
            && perfil.id === usuarioInforme
            && revision === revisionInforme
            && retiroVigente(revisionInforme)
            && retiroTurno === turnoInforme
            && $('retiro-date').value === desde
            && $('retiro-hasta').value === hasta;
    }

    const total = datos.length;

    const pendientes = datos.filter(
        x => x.estado === 'Autorizado'
    ).length;

    const entregados = datos.filter(
        x => x.estado === 'Entregado'
    ).length;

    const cancelados = datos.filter(
        x => x.estado === 'Cancelado'
    ).length;

    const resumen = [
        ['Total de autorizaciones', total, '#1e344e'],
        ['Pendientes de entrega', pendientes, '#b7791f'],
        ['Retiros entregados', entregados, '#218653'],
        ['Cancelados', cancelados, '#b91c1c']
    ];

    const fechaTexto = valor =>
        valor ? fechaRetiro(valor) : '';

    const encabezados = [
        'N.',
        'Estudiante',
        'Curso',
        'Codigo',
        'Estado',
        'Motivo del retiro',
        'Persona autorizada',
        'Fecha y hora de autorizacion',
        'Autorizado por',
        'Persona que retira',
        'Parentesco',
        'Fecha y hora de salida',
        'Entregado por',
        'Fecha de cancelacion',
        'Cancelado por',
        'Motivo de cancelacion'
    ];

    const filas = datos.map((x, i) => [
        i + 1,
        x.estudiante || '',
        `${x.grado || ''} ${x.paralelo || ''}`,
        x.codigo_estudiante || '',
        x.estado || '',
        x.motivo || '',
        x.persona_autorizada || '',
        fechaTexto(x.fecha_autorizacion),
        x.autorizado_por || '',
        x.persona_retira || '',
        x.parentesco || '',
        fechaTexto(x.fecha_salida),
        x.entregado_por || '',
        fechaTexto(x.fecha_cancelacion),
        x.cancelado_por || '',
        x.motivo_cancelacion || ''
    ]);

    // Contenedor de herramientas.

    const panel = nodo('div');
    panel.id = 'retiro-reportes';
    panel.style.margin = '16px 0';

    const herramientas = nodo('div');
    herramientas.style.display = 'flex';
    herramientas.style.flexWrap = 'wrap';
    herramientas.style.gap = '12px';

    function botonInforme(texto, color, accion) {
        const b = nodo('button', texto);
        b.type = 'button';
        b.style.background = color;
        b.style.color = '#ffffff';
        b.style.border = '0';
        b.style.borderRadius = '7px';
        b.style.padding = '12px 18px';
        b.style.fontWeight = '600';
        b.style.cursor = 'pointer';
        b.style.flex = '1';

        b.onclick = () => {
            if (!informeVigente()) {
                alert('Actualice la consulta de retiros.');
                return;
            }

            accion();
        };

        return b;
    }

    // =============================================
    // 1. INFORME PDF
    // =============================================

    function generarPDF() {

        const ventana = window.open('', '_blank');

        if (!ventana) {
            alert('Permita las ventanas emergentes.');
            return;
        }

        ventana.opener = null;

        const d = ventana.document;

        d.title = 'SIGIE - Retiros ' + fecha;
        d.documentElement.lang = 'es';

        function crear(tag, texto) {
            const el = d.createElement(tag);

            if (texto !== undefined) {
                el.textContent = String(texto);
            }

            return el;
        }

        const estilo = crear('style');

        estilo.textContent = `
            @page {
                size: A4 landscape;
                margin: 12mm;
            }

            body {
                font-family: Arial, sans-serif;
                color: #1e344e;
                font-size: 10px;
                margin: 18px;
            }

            header {
                text-align: center;
                border-bottom: 2px solid #b59a59;
                padding-bottom: 10px;
            }

            header img {
                width: 65px;
                height: 65px;
                object-fit: contain;
            }

            h1 {
                font-size: 18px;
                margin: 5px 0;
            }

            h2 {
                break-after: avoid;
                page-break-after: avoid;
                font-size: 15px;
                color: #75213e;
                margin: 12px 0;
            }

            .resumen {
                display: flex;
                gap: 10px;
                margin: 18px 0;
            }

            .indicador {
                flex: 1;
                border: 1px solid #dce1e7;
                padding: 12px;
                text-align: center;
            }

            .indicador strong {
                display: block;
                font-size: 22px;
                margin-bottom: 5px;
            }

            table {
                width: 100%;
                border-collapse: collapse;
                table-layout: fixed;
            }

            th, td {
                border: 1px solid #cbd5e1;
                padding: 5px;
                text-align: left;
                vertical-align: top;
                overflow-wrap: anywhere;
                font-size: 9px;
            }

            th {
                background: #1e344e;
                color: white;
            }

            tr:nth-child(even) {
                background: #f1f5f9;
            }

            tr {
                break-inside: avoid;
            }

            thead {
                display: table-header-group;
            }

            .firmas {
                display: flex;
                gap: 100px;
                justify-content: center;
                margin-top: 60px;
                break-inside: avoid;
            }

            .firma {
                border-top: 1px solid #1e344e;
                width: 220px;
                text-align: center;
                padding-top: 8px;
            }

            footer {
                margin-top: 24px;
                padding: 10px;
                text-align: center;
                border-top: 2px solid #b59a59;
                color: #75213e;
                font-weight: bold;
            }

            button {
                padding: 12px 20px;
                margin-bottom: 15px;
                background: #75213e;
                color: white;
                border: 0;
                border-radius: 6px;
                cursor: pointer;
            }

            @media print {
                button {
                    display: none !important;
                }

                body {
                    margin: 0;
                    print-color-adjust: exact;
                    -webkit-print-color-adjust: exact;
                }
            }
        `;

        d.head.append(estilo);

        const imprimir = crear(
            'button', 'Imprimir / Guardar como PDF'
        );

        imprimir.onclick = () => ventana.print();

        d.body.append(imprimir);

        const cabecera = crear('header');

        const logo = crear('img');

        logo.src = new URL(
            'ESCUDOS DE JMM-03.png',
            document.baseURI
        ).href;

        logo.alt = 'Escudo institucional';

        cabecera.append(
            logo,
            crear('h1',
                'UNIDAD EDUCATIVA JULIO MARÍA MATOVELLE'),
            crear('p', 'LA TRONCAL - ECUADOR'),
            crear('h2',
                'INFORME DE RETIROS ESTUDIANTILES'),
            crear('p', 'Departamento de Inspección'),
            crear('p', 'Período de autorización: ' + periodo),
            crear('p', 'Generado por: ' + responsable),
            crear('p',
                'Uso interno institucional - Confidencial')
        );

        d.body.append(cabecera);

        const indicadores = crear('div');
        indicadores.className = 'resumen';

        resumen.forEach(([nombre, valor, color]) => {

            const tarjeta = crear('div');
            tarjeta.className = 'indicador';
            tarjeta.style.borderLeft =
                '5px solid ' + color;

            const numero = crear('strong', valor);
            numero.style.color = color;

            tarjeta.append(numero, crear('div', nombre));
            indicadores.append(tarjeta);
        });

        d.body.append(indicadores);

        function crearTabla(titulos, registros) {

            const tabla = crear('table');
            const thead = crear('thead');
            const tr = crear('tr');

            titulos.forEach(t =>
                tr.append(crear('th', t))
            );

            thead.append(tr);
            tabla.append(thead);

            const tbody = crear('tbody');

            registros.forEach(registro => {
                const fila = crear('tr');

                registro.forEach(valor =>
                    fila.append(crear('td', valor))
                );

                tbody.append(fila);
            });

            tabla.append(tbody);
            return tabla;
        }

        d.body.append(
            crear('h2', '1. Detalle de retiros')
        );

        d.body.append(crearTabla(
            [
                'N.',
                'Estudiante',
                'Curso',
                'Estado',
                'Motivo',
                'Persona autorizada',
                'Autorización',
                'Salida'
            ],
            datos.map((x, i) => [
                i + 1,
                x.estudiante || '',
                `${x.grado || ''} ${x.paralelo || ''}`,
                x.estado || '',
                x.motivo || '',
                x.persona_autorizada || '',
                fechaTexto(x.fecha_autorizacion),
                fechaTexto(x.fecha_salida)
            ])
        ));

        d.body.append(
            crear('h2', '2. Trazabilidad de los retiros')
        );

        d.body.append(crearTabla(
            [
                'Estudiante',
                'Autorizado por',
                'Persona que retira',
                'Parentesco',
                'Entregado por'
            ],
            datos.map(x => [
                x.estudiante || '',
                x.autorizado_por || '',
                x.persona_retira || '',
                x.parentesco || '',
                x.entregado_por || ''
            ])
        ));

        const listaCancelados = datos.filter(
            x => x.estado === 'Cancelado'
        );

        if (listaCancelados.length) {

            d.body.append(
                crear('h2', '3. Detalle de cancelaciones')
            );

            d.body.append(crearTabla(
                [
                    'Estudiante',
                    'Fecha y hora',
                    'Cancelado por',
                    'Motivo de cancelación'
                ],
                listaCancelados.map(x => [
                    x.estudiante || '',
                    fechaTexto(x.fecha_cancelacion),
                    x.cancelado_por || '',
                    x.motivo_cancelacion || ''
                ])
            ));
        }

        const firmas = crear('div');
        firmas.className = 'firmas';

        [
            'Responsable de Inspección',
            'Autoridad institucional'
        ].forEach(texto => {

            const firma = crear('div', texto);
            firma.className = 'firma';
            firmas.append(firma);
        });

        d.body.append(
            firmas,
            crear('footer', 'Somos Matovelle')
        );

        ventana.focus();
    }

    // =============================================
    // 2. EXPORTACION A EXCEL
    // =============================================

    function exportarExcel() {

        if (typeof XLSX === 'undefined') {
            alert('La biblioteca Excel no esta disponible.');
            return;
        }

        const libro = XLSX.utils.book_new();

        const hojaResumen = XLSX.utils.aoa_to_sheet([
            ['UNIDAD EDUCATIVA JULIO MARÍA MATOVELLE'],
            ['INFORME DE RETIROS ESTUDIANTILES'],
            ['Departamento de Inspección'],
            ['Desde', desde],
            ['Hasta', hasta],
            ['Criterio', 'Fecha de autorización'],
            ['Responsable', responsable],
            ['Uso interno institucional - Confidencial'],
            [],
            ['Indicador', 'Cantidad'],
            ...resumen.map(x => [x[0], x[1]])
        ]);

        hojaResumen['!cols'] = [
            {wch: 50},
            {wch: 25}
        ];

        const hojaDetalle = XLSX.utils.aoa_to_sheet([
            encabezados,
            ...filas
        ]);

        hojaDetalle['!cols'] = [
            {wch: 6},
            {wch: 38},
            {wch: 18},
            {wch: 18},
            {wch: 16},
            {wch: 30},
            {wch: 38},
            {wch: 25},
            {wch: 30},
            {wch: 38},
            {wch: 20},
            {wch: 25},
            {wch: 30},
            {wch: 25},
            {wch: 30},
            {wch: 50}
        ];

        hojaDetalle['!autofilter'] = {
            ref: XLSX.utils.encode_range({
                s: {r: 0, c: 0},
                e: {
                    r: filas.length,
                    c: encabezados.length - 1
                }
            })
        };

        XLSX.utils.book_append_sheet(
            libro, hojaResumen, 'Resumen'
        );

        XLSX.utils.book_append_sheet(
            libro, hojaDetalle, 'Detalle de retiros'
        );

        const hojaCancelados = XLSX.utils.aoa_to_sheet([
            encabezados,
            ...filas.filter(x => x[4] === 'Cancelado')
        ]);

        hojaCancelados['!cols'] = hojaDetalle['!cols'];

        XLSX.utils.book_append_sheet(
            libro, hojaCancelados, 'Cancelaciones'
        );

        XLSX.writeFile(
            libro,
            `SIGIE_Retiros_${fecha}.xlsx`
        );
    }

    // =============================================
    // 3. ESTADISTICAS
    // =============================================

    const estadisticas = nodo('div');
    estadisticas.hidden = true;

    estadisticas.style.background = '#ffffff';
    estadisticas.style.border = '1px solid #dce1e7';
    estadisticas.style.borderRadius = '10px';
    estadisticas.style.padding = '20px';
    estadisticas.style.marginTop = '15px';

    estadisticas.append(
        nodo('h3', 'Estadísticas de retiros'),
        nodo('p', 'Período de autorización: ' + periodo)
    );

    function agregarBarra(nombre, cantidad, color) {

        const porcentaje = total
            ? cantidad / total * 100
            : 0;

        const etiqueta = nodo(
            'p',
            `${nombre}: ${cantidad} (${porcentaje.toFixed(1)} %)`
        );

        const fondo = nodo('div');

        fondo.style.background = '#e2e8f0';
        fondo.style.height = '22px';
        fondo.style.borderRadius = '6px';
        fondo.style.overflow = 'hidden';
        fondo.style.marginBottom = '15px';

        const barra = nodo('div');

        barra.style.background = color;
        barra.style.width = porcentaje + '%';
        barra.style.height = '100%';

        fondo.append(barra);
        estadisticas.append(etiqueta, fondo);
    }

    agregarBarra('Pendientes', pendientes, '#b7791f');
    agregarBarra('Entregados', entregados, '#218653');
    agregarBarra('Cancelados', cancelados, '#b91c1c');

    // Distribucion por grado y paralelo.

    estadisticas.append(
        nodo('h3', 'Retiros por grado y paralelo')
    );

    const porCurso = new Map();

    datos.forEach(x => {
        const curso =
            `${x.grado || ''} ${x.paralelo || ''}`.trim();

        porCurso.set(
            curso,
            (porCurso.get(curso) || 0) + 1
        );
    });

    [...porCurso.entries()]
        .sort((a, b) => b[1] - a[1])
        .forEach(([curso, cantidad]) => {
            agregarBarra(
                curso, cantidad, '#1e344e'
            );
        });

    // Distribucion por motivo.

    estadisticas.append(
        nodo('h3', 'Retiros por motivo')
    );

    const porMotivo = new Map();

    datos.forEach(x => {
        const motivo = x.motivo || 'Sin motivo';

        porMotivo.set(
            motivo,
            (porMotivo.get(motivo) || 0) + 1
        );
    });

    [...porMotivo.entries()]
        .sort((a, b) => b[1] - a[1])
        .forEach(([motivo, cantidad]) => {
            agregarBarra(
                motivo, cantidad, '#75213e'
            );
        });

    // Activar herramientas.

    herramientas.append(

        botonInforme(
            'Generar informe PDF',
            '#75213e',
            generarPDF
        ),

        botonInforme(
            'Exportar a Excel',
            '#218653',
            exportarExcel
        ),

        botonInforme(
            'Ver estadísticas',
            '#1e344e',
            () => {
                estadisticas.hidden =
                    !estadisticas.hidden;
            }
        )
    );

    panel.append(herramientas, estadisticas);

    $('retiro-list').before(panel);
}

async function cargarRetiros(){
    if(!accesoRetiros())return;
    const r=revision, t=++retiroTurno;
    const inspeccion=perfil.rol==='inspeccion', periodo=accesoPeriodoRetiros(), recepcion=perfil.rol==='recepcion';
    $('retiro-form').hidden=!inspeccion;
    const hoy=fechaHora().fecha;
    const inicio=$('retiro-date'), fin=$('retiro-hasta');
    inicio.disabled=!periodo;
    fin.disabled=!periodo;
    $('retiro-hasta-box').hidden=!periodo;
    const etiqueta=$('retiro-date-label') || document.querySelector('label[for="retiro-date"]');
    if(etiqueta && !etiqueta.contains(inicio)) etiqueta.textContent=periodo?'Desde (fecha de autorización)':'Fecha de autorización';
    inicio.setAttribute('aria-label',periodo?'Desde (fecha de autorización)':'Fecha de autorización');
    inicio.max=hoy; fin.max=hoy;
    if(!periodo){inicio.value=hoy;fin.value=hoy;}
    const desde=inicio.value, hasta=fin.value;
    $('retiro-reportes')?.remove(); $('retiro-resumen')?.remove();
    $('retiro-refresh').disabled=true;
    $('retiro-list').replaceChildren(nodo('p','Cargando retiros...'));
    try{
        if(!desde||!hasta||desde>hasta||hasta>hoy||Date.parse(hasta)-Date.parse(desde)>365*86400000){
            $('retiro-list').replaceChildren(nodo('p','Seleccione un período válido, sin fechas futuras y de máximo 366 días.'));
            return;
        }
        const datos=comprobar(await (periodo
            ? db.rpc('consultar_retiros_periodo',{p_desde:desde,p_hasta:hasta})
            : db.rpc('consultar_retiros',{p_fecha:hoy})));
        if(!retiroVigente(r)||t!==retiroTurno||inicio.value!==desde||fin.value!==hasta)return;
        if(!Array.isArray(datos))throw Error('Respuesta de retiros inválida');
        detectarNuevosRetiros(datos);
        $('retiro-reportes')?.remove();
$('retiro-resumen')?.remove();
// SIGIE V4.2.2 - Contadores de retiros
const totalRetiros = datos.length;

const pendientesRetiros = datos.filter(
    item => item.estado === 'Autorizado'
).length;

const entregadosRetiros = datos.filter(
    item => item.estado === 'Entregado'
).length;

const canceladosRetiros = datos.filter(
    item => item.estado === 'Cancelado'
).length;

let resumenRetiros = $('retiro-resumen');

if (!resumenRetiros) {
    resumenRetiros = nodo('div');
    resumenRetiros.id = 'retiro-resumen';

    $('retiro-list').before(resumenRetiros);
}

resumenRetiros.style.display = 'grid';
resumenRetiros.style.gridTemplateColumns =
    'repeat(auto-fit, minmax(160px, 1fr))';
resumenRetiros.style.gap = '12px';
resumenRetiros.style.margin = '16px 0';

resumenRetiros.replaceChildren();


// SIGIE V4.2.4 - Indicadores por departamento

const indicadoresRetiros = [
    {
        titulo: periodo
            ? 'Total de autorizaciones'
            : 'Total de retiros visibles',
        valor: totalRetiros,
        color: '#1e344e'
    },
    {
        titulo: 'Pendientes de entrega',
        valor: pendientesRetiros,
        color: '#b7791f'
    },
    {
        titulo: 'Retiros entregados',
        valor: entregadosRetiros,
        color: '#218653'
    }
];

if (periodo) {
    indicadoresRetiros.push({
        titulo: 'Autorizaciones canceladas',
        valor: canceladosRetiros,
        color: '#b91c1c'
    });
}

for (const indicador of indicadoresRetiros) {
    const tarjeta = nodo('div');

    tarjeta.style.background = '#ffffff';
    tarjeta.style.border = '1px solid #dce1e7';
    tarjeta.style.borderLeft =
        '5px solid ' + indicador.color;
    tarjeta.style.borderRadius = '10px';
    tarjeta.style.padding = '16px';
    tarjeta.style.textAlign = 'center';
    tarjeta.style.boxShadow =
        '0 2px 6px rgba(0,0,0,0.05)';

    const numero = nodo(
        'div', String(indicador.valor)
    );

    numero.style.fontSize = '32px';
    numero.style.fontWeight = '700';
    numero.style.color = indicador.color;

    const titulo = nodo(
        'div', indicador.titulo
    );

    titulo.style.fontSize = '13px';
    titulo.style.color = '#475569';

    tarjeta.append(numero, titulo);
    resumenRetiros.append(tarjeta);
}
prepararInformesRetiros(datos);
        const lista=$('retiro-list'); lista.replaceChildren();
        if(!datos.length)lista.append(nodo('p',periodo?'No hay retiros para este período.':'No hay retiros para esta fecha.'));
        for(const item of datos){
            const card=nodo('article',null,'retiro-card');
            card.append(nodo('h3',item.estudiante),nodo('p',`${item.grado} · ${item.paralelo} · ${item.codigo_estudiante}`),
                nodo('p',`Estado: ${item.estado}`),nodo('p',`Persona autorizada: ${item.persona_autorizada}`),
                nodo('p',`Autorizado: ${fechaRetiro(item.fecha_autorizacion)} · ${item.autorizado_por}`));
            if(periodo && item.motivo)card.append(nodo('p',`Motivo: ${item.motivo}`));
            if(periodo && item.observaciones)card.append(nodo('p',`Observaciones: ${item.observaciones}`));
            
// SIGIE V4.2.3 - Detalles de cancelacion
if (periodo && item.estado === 'Cancelado') {

    const detalleCancelacion = nodo('div');

    detalleCancelacion.style.background = '#fff5f5';
    detalleCancelacion.style.borderLeft = '4px solid #b91c1c';
    detalleCancelacion.style.borderRadius = '6px';
    detalleCancelacion.style.padding = '12px';
    detalleCancelacion.style.marginTop = '12px';

    const tituloCancelacion = nodo(
        'h4', 'Detalles de la cancelación'
    );

    tituloCancelacion.style.color = '#b91c1c';
    tituloCancelacion.style.margin = '0 0 8px';

    detalleCancelacion.append(
        tituloCancelacion,

        nodo('p', 'Fecha y hora: ' +
            (item.fecha_cancelacion
                ? fechaRetiro(item.fecha_cancelacion)
                : 'No registrada')),

        nodo('p', 'Cancelado por: ' +
            (item.cancelado_por || 'No registrado')),

        nodo('p', 'Motivo de cancelación: ' +
            (item.motivo_cancelacion || 'No registrado'))
    );

    card.append(detalleCancelacion);
}

            if(item.estado==='Entregado')card.append(nodo('p',`Salida: ${fechaRetiro(item.fecha_salida)} · ${item.entregado_por}`),nodo('p',`Retiró: ${item.persona_retira} · ${item.parentesco}`));
            if(item.estado==='Entregado' && (inspeccion || (recepcion && fechaRetiroDia(item.fecha_salida)===fechaHora().fecha)))card.append(botonWhatsApp(item.id,true));
            if(item.estado==='Autorizado' && (inspeccion||recepcion)){
                if(recepcion && fechaRetiroDia(item.fecha_autorizacion)===fechaHora().fecha){
                    const f=nodo('form',null,'retiro-entrega');
                    const campos=[['Persona que retira','text',200],['Últimos cuatro dígitos del documento','text',4]];
                    const inputs=campos.map(([titulo,tipo,max])=>{
                        const label=nodo('label',titulo), input=nodo('input');
                        input.type=tipo;input.maxLength=max;input.required=true;
                        label.append(input);f.append(label);return input;
                    });
                    inputs[0].value=item.persona_autorizada; inputs[0].readOnly=true;
                    inputs[1].inputMode='numeric'; inputs[1].pattern='[0-9]{4}';
                    const parentesco=nodo('select');parentesco.required=true;
                    parentesco.add(new Option('Seleccione el parentesco',''));
                    for(const valor of parentescosRetiro)parentesco.add(new Option(valor,valor));
                    const labelParentesco=nodo('label','Parentesco o relación');labelParentesco.append(parentesco);f.append(labelParentesco);
                    const check=nodo('input');check.type='checkbox';check.required=true;
                    const etiqueta=nodo('label',null,'checkbox-label');etiqueta.append(check,document.createTextNode(' Identidad y autorización verificadas físicamente.'));
                    const guardar=nodo('button','Confirmar entrega','btn-primary');guardar.type='submit';
                    f.append(etiqueta,guardar);
                    f.onsubmit=async ev=>{
                        ev.preventDefault();
                        if(!retiroVigente(r)||t!==retiroTurno||retiroOcupado)return;
                        await ejecutarRetiro('confirmar_retiro',{p_retiro_id:item.id,p_persona_retira:inputs[0].value.trim(),p_documento_ultimos_digitos:inputs[1].value.trim(),p_parentesco:parentesco.value,p_identidad_verificada:check.checked},guardar,'Entrega registrada e incorporada al historial.');
                    };
                    card.append(f);
                }
                if(inspeccion){
                    const cancelar=boton('Cancelar autorización',async()=>{
                        if(!retiroVigente(r)||t!==retiroTurno||retiroOcupado)return;
                        const motivo=prompt('Motivo de cancelación:');
                        if(!motivo?.trim())return;
                        await ejecutarRetiro('cancelar_retiro',{p_retiro_id:item.id,p_motivo:motivo.trim()},cancelar,'Autorización cancelada.');
                    });card.append(cancelar);
                }
            }
            lista.append(card);
        }
    }catch(e){if(retiroVigente(r)&&t===retiroTurno)$('retiro-list').replaceChildren(nodo('p',errorRetiro(e)));}
    finally{if(retiroVigente(r)&&t===retiroTurno)$('retiro-refresh').disabled=false;}
}
async function ejecutarRetiro(nombre,args,b,exito){
    if(retiroOcupado||!((perfil?.rol==='inspeccion'&&['autorizar_retiro','cancelar_retiro'].includes(nombre))||(perfil?.rol==='recepcion'&&nombre==='confirmar_retiro')))return;
    const r=revision; retiroOcupado=true;b.disabled=true;
    mensaje('retiro-message','Procesando...');
    try{
        comprobar(await db.rpc(nombre,args));
        if(!retiroVigente(r))return;
        if(nombre==='autorizar_retiro'){
            retiroBusqueda++;clearTimeout(retiroTimer);retiroAlumno=null;
            $('retiro-form').reset();actualizarPersonaRetiro();actualizarMotivoRetiro();$('retiro-selected').textContent='';
            $('retiro-search-results').replaceChildren();
            $('retiro-date').value=fechaHora().fecha;
            $('retiro-hasta').value=fechaHora().fecha;
        }
        mensaje('retiro-message',exito,'success');
        await cargarRetiros();
    }catch(e){if(retiroVigente(r))mensaje('retiro-message',errorRetiro(e),'error');}
    finally{if(r===revision){retiroOcupado=false;b.disabled=nombre==='autorizar_retiro'?!retiroAlumno:false;}}
}
// SIGIE v4.5 - Notificaciones manuales, con vista previa y control de sesión.
function botonWhatsApp(id, retiro){
    const sesion=revision, usuario=perfil?.id;
    const b=boton('Notificar por WhatsApp',()=>{
        if(revision!==sesion || perfil?.id!==usuario)return;
        abrirNotificacionWhatsApp(id,retiro);
    });
    b.style.background='#218653'; b.style.color='#fff'; b.style.margin='8px 4px';
    return b;
}
async function abrirNotificacionWhatsApp(id,retiro){
    if(!id || !perfil || !(perfil.rol==='inspeccion' || (!retiro && perfil.rol==='registrador') || (retiro && perfil.rol==='recepcion')))return;
    $('sigie-wa-dialog')?.remove();
    const sesion=revision, usuario=perfil.id;
    const d=nodo('dialog');d.id='sigie-wa-dialog';
    d.style.cssText='width:min(540px,92vw);max-height:85vh;overflow:auto;padding:24px;border:1px solid #cbd5e1;border-radius:12px;color:#1e344e;background:white;';
    const vigente=()=>d.isConnected && d.open && revision===sesion && perfil?.id===usuario;
    const estado=nodo('p','Preparando notificación...');estado.setAttribute('role','status');
    const contenido=nodo('div');
    const cerrar=boton('Cerrar',()=>d.close());
    d.append(nodo('h2','Notificación por WhatsApp'),estado,contenido,cerrar);
    d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();
    const preparar=()=>db.rpc(retiro?'preparar_whatsapp_retiro':'preparar_notificacion_whatsapp',retiro?{p_retiro_id:id}:{p_incidencia_id:id});
    const errorWA=e=>e?.code==='P0001'?String(e.message||'No se pudo preparar la notificación.'):errorTexto();
    try{
        const datos=comprobar(await preparar());if(!vigente())return;
        if(!datos?.id || !/^5939[0-9]{8}$/.test(datos.telefono)||typeof datos.mensaje!=='string')throw Error('Respuesta inválida');
        estado.textContent='Estado: '+datos.estado;
        const vista=nodo('pre',datos.mensaje);vista.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;background:#f1f5f9;padding:14px;font:inherit;';
        contenido.append(nodo('p','Representante: '+datos.representante),nodo('p','Teléfono: +'+datos.telefono),vista);
        if(datos.estado==='Enviado manualmente'){
            contenido.append(nodo('p','Envío ya registrado: '+fechaRetiro(datos.fecha_envio)));return;
        }
        if(datos.estado!=='Preparado')return;
        const aviso=nodo('p','Verifique el destinatario y el contenido. Abrir WhatsApp no confirma el envío.');
        const abrir=boton('Abrir WhatsApp',async()=>{
            if(!vigente()||abrir.disabled)return;
            // Abrir una pestaña desde el gesto del usuario; no transmitir datos hasta revalidar.
            const w=window.open('about:blank','_blank');
            if(!w){aviso.textContent='Permita ventanas emergentes e inténtelo nuevamente.';return;}
            w.opener=null; abrir.disabled=true;
            try{
                const actual=comprobar(await preparar());
                if(!vigente()||actual?.id!==datos.id||actual.estado!=='Preparado'||actual.telefono!==datos.telefono||actual.mensaje!==datos.mensaje){w.close();if(vigente())aviso.textContent='La notificación cambió. Cierre y vuelva a consultar.';return;}
                w.location.href='https://wa.me/'+datos.telefono+'?text='+encodeURIComponent(datos.mensaje);
                confirmar.disabled=false;aviso.textContent='Envíe el mensaje en WhatsApp y regrese para confirmar el envío realizado.';
            }catch(e){w.close();if(vigente()){aviso.textContent=errorWA(e);abrir.disabled=false;}}
        });
        const confirmar=boton('Confirmar envío manual',async()=>{
            if(!vigente()||confirmar.disabled||!window.confirm('¿Confirma que ya presionó Enviar en WhatsApp al representante correcto?'))return;
            confirmar.disabled=true;
            try{
                const actual=comprobar(await preparar());if(!vigente())return;
                if(actual?.id!==datos.id||actual.estado!=='Preparado'||actual.telefono!==datos.telefono||actual.mensaje!==datos.mensaje)throw Error('Notificación modificada');
                const resultado=comprobar(await db.rpc('confirmar_envio_whatsapp',{p_notificacion_id:datos.id}));
                if(!vigente())return;
                estado.textContent='Estado: '+resultado.estado; aviso.textContent='Envío registrado manualmente. No acredita entrega ni lectura.';abrir.remove();confirmar.remove();
            }catch(e){if(vigente()){aviso.textContent=errorWA(e)+' Cierre y consulte el estado antes de intentar nuevamente.';}}
        });
        confirmar.disabled=true;contenido.append(aviso,abrir,confirmar);
    }catch(e){if(vigente())estado.textContent=errorWA(e);}
}
function prepararRetiros(){
    $('retiro-persona-modo').onchange=actualizarPersonaRetiro;
    $('retiro-motivo').onchange=actualizarMotivoRetiro;
    $('retiro-refresh').onclick=cargarRetiros;
    // SIGIE v4.4: segundo campo de fecha, sin modificar el HTML.
    const inicio=$('retiro-date');
    const etiquetaOriginal=document.querySelector('label[for="retiro-date"]');
    if(etiquetaOriginal && !etiquetaOriginal.contains(inicio)) etiquetaOriginal.id='retiro-date-label';
    const caja=nodo('div'); caja.id='retiro-hasta-box'; caja.hidden=true;
    const etiqueta=nodo('label','Hasta (fecha de autorización)'); etiqueta.htmlFor='retiro-hasta';
    const fin=nodo('input'); fin.id='retiro-hasta'; fin.type='date';
    inicio.value=fechaHora().fecha; fin.value=inicio.value;
    caja.append(etiqueta,fin);
    // Insertar antes del botón de consulta, fuera de cualquier etiqueta.
    const actualizar=$('retiro-refresh');
    actualizar.before(caja);
    function invalidarPeriodo(){
        if(!accesoPeriodoRetiros())return;
        retiroTurno++;
        $('retiro-reportes')?.remove(); $('retiro-resumen')?.remove();
        $('retiro-list').replaceChildren(nodo('p','Presione Actualizar retiros para consultar el período seleccionado.'));
        actualizar.disabled=false;
    }
    inicio.addEventListener('input',invalidarPeriodo);
    fin.addEventListener('input',invalidarPeriodo);
    inicio.addEventListener('change',invalidarPeriodo);
    fin.addEventListener('change',invalidarPeriodo);
    
// SIGIE V4.2 - Actualizacion automatica en Recepcion
if (window.sigieRetiroIntervalo) {
    clearInterval(window.sigieRetiroIntervalo);
}

window.sigieRetiroIntervalo = setInterval(async () => {
    if (perfil?.rol !== 'recepcion') return;

    const paginaRetiros = $('page-retiros');
    const listaRetiros = $('retiro-list');
    const botonActualizar = $('retiro-refresh');

    if (!paginaRetiros || paginaRetiros.hidden) return;
    if (document.hidden || retiroOcupado || $('sigie-wa-dialog')?.open) return;
    if (!listaRetiros || !botonActualizar) return;
    if (botonActualizar.disabled) return;

    // No interrumpir al funcionario mientras llena el formulario.
    if (listaRetiros.contains(document.activeElement)) return;

    const formularioEnUso = Array.from(
        listaRetiros.querySelectorAll('input, select, textarea')
    ).some(campo => {
        if (campo.disabled || campo.readOnly) return false;

        if (campo.type === 'checkbox' || campo.type === 'radio') {
            return campo.checked;
        }

        return campo.value.trim() !== '';
    });

    if (formularioEnUso) return;

    await cargarRetiros();

}, 10000);

    $('retiro-search').oninput=()=>{
        clearTimeout(retiroTimer);const t=++retiroBusqueda,r=revision;
        retiroAlumno=null;$('retiro-persona-modo').value='';actualizarPersonaRetiro();$('retiro-observaciones').value='';$('retiro-save').disabled=true;$('retiro-selected').textContent='';
        const lista=$('retiro-search-results');lista.replaceChildren();
        const q=$('retiro-search').value.trim();
        if(perfil?.rol!=='inspeccion'||q.length<2)return;
        retiroTimer=setTimeout(async()=>{
            try{
                const datos=comprobar(await db.rpc('buscar_estudiantes',{p_busqueda:q}));
                if(!retiroVigente(r)||t!==retiroBusqueda||perfil?.rol!=='inspeccion')return;
                if(!datos.length)lista.append(nodo('p','Sin coincidencias.'));
                for(const a of datos){
                    const b=boton(`${a.apellidos_nombres} · ${a.grado} ${a.paralelo} · ${a.codigo_estudiante}`,()=>{
                        if(!retiroVigente(r)||t!==retiroBusqueda)return;
                        retiroAlumno=a;retiroBusqueda++;lista.replaceChildren();
                        $('retiro-search').value=a.apellidos_nombres;
                        $('retiro-selected').textContent=`${a.grado} · ${a.paralelo} · ${a.codigo_estudiante}`;
                        $('retiro-persona-modo').value=representanteRetiro()?'representante':'';
                        actualizarPersonaRetiro();
                        $('retiro-save').disabled=false;
                    });b.className='search-item';lista.append(b);
                }
            }catch(e){if(retiroVigente(r)&&t===retiroBusqueda)lista.replaceChildren(nodo('p',errorRetiro(e)));}
        },300);
    };
    $('retiro-form').onsubmit=async ev=>{
        ev.preventDefault();
        if(perfil?.rol!=='inspeccion'||!retiroAlumno)return;
        const modo=$('retiro-persona-modo').value;
        const persona=modo==='representante'?representanteRetiro():$('retiro-persona').value.trim();
        const motivo=$('retiro-motivo').value==='Otro motivo'?$('retiro-otro-motivo').value.trim():$('retiro-motivo').value;
        const obs=$('retiro-observaciones').value.trim();
        if(!['representante','otra'].includes(modo)||!persona||!motivo||(modo==='otra'&&!obs)){
            mensaje('retiro-message','Complete la persona autorizada, el motivo y la justificación cuando corresponda.','error');return;
        }
        await ejecutarRetiro('autorizar_retiro',{p_matricula_id:retiroAlumno.matricula_id,p_motivo:motivo,p_persona_autorizada:persona,p_observaciones:obs||null},$('retiro-save'),'Retiro autorizado correctamente.');
    };
}

// SIGIE v4.7: consultas restringidas y limpieza entre sesiones.
let misTurno46=0, waTurno46=0;
function limpiarPiloto46(){
 misTurno46++;waTurno46++;
 llenarSelect('docente-reporta',[],'Seleccione el docente que reporta');
 $('docente-reporta').required=false;$('docente-reporta-search').required=false;llenarSelect('subject',[],'Seleccione una asignatura');
 for(const id of ['mis-lista','wa-lista','wa-resumen'])$(id).replaceChildren();
 for(const id of ['mis-desde','mis-hasta','wa-desde','wa-hasta'])$(id).value='';
 for(const id of ['wa-tipo','wa-estado'])$(id).value='';
 for(const id of ['mis-message','wa-message'])mensaje(id,'');
 for(const id of ['mis-consultar','wa-consultar'])$(id).disabled=false;
}
async function autoresIncidencias46(ids){
 if(!ids.length)return new Map();
 const filas=comprobar(await db.rpc('consultar_autores_incidencias',{p_ids:ids}));
 return new Map(filas.map(x=>[x.incidencia_id,x]));
}
function fechasPiloto46(prefijo){
 const hoy=fechaHora().fecha;
 const a=$(prefijo+'-desde'),b=$(prefijo+'-hasta');
 a.max=hoy;b.max=hoy;if(!a.value)a.value=hoy;if(!b.value)b.value=hoy;
 if(a.value>b.value||b.value>hoy||Date.parse(b.value)-Date.parse(a.value)>365*86400000)throw Error('Seleccione un período válido, de hasta 366 días.');
 return {p_desde:a.value,p_hasta:b.value};
}
async function cargarMisRegistros(){
 if(perfil?.rol!=='registrador')return;
 const sesion=revision,t=++misTurno46, vigente=()=>sesion===revision&&t===misTurno46&&perfil?.rol==='registrador';
 $('mis-lista').replaceChildren();$('mis-consultar').disabled=true;
 try{
 const f=fechasPiloto46('mis');mensaje('mis-message','Consultando...');
 const rs=comprobar(await db.rpc('consultar_mis_incidencias',f));if(!vigente())return;
 if(!Array.isArray(rs))throw Error('Respuesta inválida');
 for(const r of rs){const c=tarjeta(r);c.append(nodo('p',`${r.estudiante} · ${r.grado} ${r.paralelo}`),nodo('p','Docente que reporta: '+(r.docente_reporta||'No registrado')),nodo('p','Funcionario que registra: '+r.funcionario_registra),r.tipo_incidencia==='Inasistencia durante toda la jornada'?boton('Ver en Asistencia',()=>asVerCaso(r)):botonWhatsApp(r.id,false));$('mis-lista').append(c);}
 mensaje('mis-message',rs.length?`${rs.length} registros propios (máximo 500).`:'No hay registros propios para el período.','success');
 }catch(e){if(vigente())mensaje('mis-message',errorTexto(),'error');}finally{if(vigente())$('mis-consultar').disabled=false;}
}
async function cargarNotificaciones46(){
 if(!['registrador','inspeccion','recepcion','autoridad'].includes(perfil?.rol))return;
 const sesion=revision,t=++waTurno46, vigente=()=>sesion===revision&&t===waTurno46&&!!perfil;
 const recepcion=perfil.rol==='recepcion',registrador=perfil.rol==='registrador';
 $('wa-lista').replaceChildren();$('wa-resumen').replaceChildren();$('wa-consultar').disabled=true;
 for(const id of ['wa-desde','wa-hasta']){$(id).disabled=recepcion;if(recepcion)$(id).value=fechaHora().fecha;}
 $('wa-tipo').disabled=recepcion||registrador;if(recepcion||registrador)$('wa-tipo').value=recepcion?'Retiro':'Incidencia';
 try{
 const f=fechasPiloto46('wa');mensaje('wa-message','Consultando...');
 const rs=comprobar(await db.rpc('consultar_notificaciones_whatsapp',{...f,p_tipo:$('wa-tipo').value||null,p_estado:$('wa-estado').value||null}));if(!vigente())return;
 if(!Array.isArray(rs))throw Error('Respuesta inválida');
 for(const [label,total] of [['Total',rs.length],['Pendientes / preparadas',rs.filter(x=>x.estado!=='Enviado manualmente').length],['Enviadas manualmente',rs.filter(x=>x.estado==='Enviado manualmente').length]]){const c=nodo('article',null,'stat-card');c.append(nodo('h3',label),nodo('strong',String(total)));$('wa-resumen').append(c);}
 for(const r of rs){const c=nodo('article',null,'incidence-card');c.append(nodo('h3',`${r.tipo} · ${r.codigo_incidencia}`),nodo('p',`${r.estudiante} · ${r.grado} ${r.paralelo}`),nodo('p',r.tipo_incidencia||''),nodo('p','Estado: '+r.estado),nodo('p','Preparada: '+fechaRetiro(r.fecha_creacion)+' · '+(r.preparado_por||'—')),nodo('p','Envío manual: '+fechaRetiro(r.fecha_envio)+' · '+(r.enviado_por||'—')));$('wa-lista').append(c);}
 mensaje('wa-message',rs.length?'Consulta actualizada. El registro manual no acredita entrega ni lectura.':'No hay notificaciones para los filtros seleccionados.','success');
 }catch(e){if(vigente())mensaje('wa-message',errorTexto(),'error');}finally{if(vigente())$('wa-consultar').disabled=false;}
}
for(const id of ['mis-desde','mis-hasta'])$(id).onchange=()=>{misTurno46++;$('mis-lista').replaceChildren();$('mis-consultar').disabled=false;mensaje('mis-message','Presione Consultar.');};
for(const id of ['wa-desde','wa-hasta','wa-tipo','wa-estado'])$(id).onchange=()=>{waTurno46++;$('wa-lista').replaceChildren();$('wa-resumen').replaceChildren();$('wa-consultar').disabled=false;mensaje('wa-message','Presione Consultar notificaciones.');};
$('mis-consultar').onclick=cargarMisRegistros;
$('wa-consultar').onclick=cargarNotificaciones46;

prepararAsistencia47();
prepararRetiros();
preparar();
prepararInformes();
prepararAdministracion();

$('report-excel').addEventListener(
    'click',
    exportarInformeExcel
);
