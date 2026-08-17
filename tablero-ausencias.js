/* =========================================================
   DATOS BASE
   ========================================================= */
const AREAS = ["Producción","Calidad","Logística","Administración","General"];

const AREA_COLOR = {
  "Producción":"#BD5B45",
  "Calidad":"#3F8F7A",
  "Logística":"#3E6491",
  "Administración":"#E0972F",
  "General":"#1F3B36"
};

const MOTIVOS = {
  "Enfermedad":"motivo-enfermedad",
  "Vacaciones":"motivo-vacaciones",
  "Personal":"motivo-personal",
  "Sin motivo":"motivo-sinmotivo",
  "Trámite":"motivo-tramite"
};

// Usuarios de acceso: cada uno ligado a un área. "General" ve todas las áreas.
const USERS = [
  { id:"susana",   nombre:"Susana",   rol:"Jefa de Producción", area:"Producción" },
  { id:"pablo",    nombre:"Pablo",    rol:"Responsable de Calidad", area:"Calidad" },
  { id:"cristian", nombre:"Cristian", rol:"Coordinador de Logística", area:"Logística" },
  { id:"adriana",  nombre:"Adriana",  rol:"Jefa de Administración", area:"Administración" },
  { id:"guillermo",nombre:"Guillermo",rol:"Gerencia General", area:"General" },
];

// Contacto del responsable de cada área, para simular el envío de alertas.
const CONTACTOS = {
  "Producción":   { email:"produccion@planta.com.ar", whatsapp:"+54 9 11 5555-0101" },
  "Calidad":      { email:"calidad@planta.com.ar",     whatsapp:"+54 9 11 5555-0102" },
  "Logística":    { email:"logistica@planta.com.ar",   whatsapp:"+54 9 11 5555-0103" },
  "Administración": { email:"administracion@planta.com.ar", whatsapp:"+54 9 11 5555-0104" },
  "General":      { email:"direccion@planta.com.ar",   whatsapp:"+54 9 11 5555-0100" },
};

function todayStr(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}
function addDays(dateStr, n){
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate()+n);
  return d.toISOString().slice(0,10);
}
const TODAY = todayStr();

// Semilla de ausencias (empleado, área, motivo, inicio relativo a hoy, duración)
const SEED_DEFS = [
  ["Diego Fernández","Producción","Enfermedad",-2,6],
  ["Marcela Ríos","Producción","Vacaciones",0,14],
  ["Hugo Paz","Producción","Personal",1,1],
  ["Nadia Ortiz","Producción","Sin motivo",0,1],
  ["Ramiro Castro","Producción","Vacaciones",5,10],
  ["Lucía Gómez Jr.","Calidad","Vacaciones",-1,9],
  ["Martín Suárez","Calidad","Enfermedad",0,3],
  ["Paula Weiss","Calidad","Trámite",3,1],
  ["Carla Medina Jr.","Logística","Personal",0,2],
  ["Rodrigo Ibáñez","Logística","Vacaciones",10,15],
  ["Sabrina Luna","Logística","Enfermedad",-3,5],
  ["Valeria Cruz Jr.","Administración","Trámite",0,1],
  ["Esteban Molina","Administración","Vacaciones",20,12],
  ["Noelia Bravo","Administración","Sin motivo",2,1],
  ["Federico Roldán","General","Enfermedad",0,4],
  ["Ayelén Duarte","General","Personal",6,1],
  ["Bruno Aguirre","Producción","Enfermedad",0,7],
  ["Camila Sosa","Calidad","Vacaciones",45,15],
  ["Ezequiel Torres","Logística","Personal",0,1],
  ["Milagros Vega","Administración","Enfermedad",-5,4],
  ["Julián Peralta","Producción","Vacaciones",55,10],
  ["Ornella Chávez","Calidad","Sin motivo",7,1],
];

function buildSeed(){
  return SEED_DEFS.map((d,i)=>{
    const [empleado, area, motivo, offsetInicio, dur] = d;
    const fechaAusencia = addDays(TODAY, offsetInicio);
    const fechaReincorporacion = addDays(fechaAusencia, dur);
    return {
      id: "aus_"+i,
      empleado, area, motivo,
      fechaAusencia, fechaReincorporacion
    };
  });
}

/* =========================================================
   ALMACENAMIENTO WEB (localStorage)
   ========================================================= */
function loadAusencias(){
  try{
    const value = localStorage.getItem("ausencias:data");
    if(value) return JSON.parse(value);
  }catch(e){}
  const seed = buildSeed();
  saveAusencias(seed);
  return seed;
}
function saveAusencias(list){
  try{ localStorage.setItem("ausencias:data", JSON.stringify(list)); }catch(e){}
}
function loadLog(){
  try{
    const value = localStorage.getItem("ausencias:log");
    if(value) return JSON.parse(value);
  }catch(e){}
  return [];
}
function saveLog(list){
  try{ localStorage.setItem("ausencias:log", JSON.stringify(list)); }catch(e){}
}

/* =========================================================
   ESTADO
   ========================================================= */
let state = {
  user: null,
  range: "hoy",        // hoy | 7dias | 60dias | todas
  viewMode: "continuo", // 'continuo' (listado único) o 'rango' (por pestaña)
  areaFilter: "propia", // 'propia' o nombre de área (solo General puede cambiar)
  ausencias: [],
  log: [],
  loading: true
};

const root = document.getElementById("app");

/* =========================================================
   LÓGICA
   ========================================================= */
function estadoDe(a){
  if(a.fechaReincorporacion < TODAY) return {k:"finalizada", label:"Finalizada"};
  if(a.fechaAusencia > TODAY) return {k:"programada", label:"Programada"};
  return {k:"en-curso", label:"En curso"};
}

function motivoClass(m){
  return MOTIVOS[m] || "motivo-sinmotivo";
}

function areasVisibles(){
  if(state.user.area === "General") return AREAS;
  return [state.user.area];
}

function filtrarPorArea(list){
  if(state.user.area === "General"){
    if(state.areaFilter === "propia" || state.areaFilter === "Todas") return list;
    return list.filter(a=>a.area===state.areaFilter);
  }
  return list.filter(a=>a.area===state.user.area);
}

function filtrarPorRango(list){
  if(state.range==="hoy") return list.filter(a=> a.fechaAusencia<=TODAY && a.fechaReincorporacion>=TODAY);
  if(state.range==="7dias") return list.filter(a=> a.fechaAusencia<=addDays(TODAY,7) && a.fechaReincorporacion>=TODAY);
  if(state.range==="60dias") return list.filter(a=> a.fechaAusencia<=addDays(TODAY,60) && a.fechaReincorporacion>=TODAY);
  return list;
}

function listaFiltrada(){
  let l = filtrarPorArea(state.ausencias);
  l = filtrarPorRango(l);
  return l.slice().sort((a,b)=> a.fechaAusencia.localeCompare(b.fechaAusencia));
}

function ausenciasQueEmpiezanHoy(){
  const base = state.user.area==="General" ? state.ausencias : state.ausencias.filter(a=>a.area===state.user.area);
  return base.filter(a=> a.fechaAusencia===TODAY);
}

function fmtFecha(f){
  const [y,m,d] = f.split("-");
  return `${d}/${m}`;
}

/* =========================================================
   RENDER: LOGIN
   ========================================================= */
function renderLogin(){
  root.innerHTML = `
    <div class="topbar">
      <div class="brand">
        <div class="brand-mark">TA</div>
        <div class="brand-text">
          <h1>Tablero de Ausencias</h1>
          <span>Gestión de personal</span>
        </div>
      </div>
    </div>
    <div id="login-screen">
      <div class="login-card">
        <span class="eyebrow">Ingreso por usuario</span>
        <h2>¿Quién ingresa?</h2>
        <p>Cada usuario ve únicamente los datos de su sector. El acceso "Gerencia General" ve todas las áreas.</p>
        <div class="user-list" id="user-list"></div>
      </div>
    </div>
  `;
  const ul = document.getElementById("user-list");
  USERS.forEach(u=>{
    const btn = document.createElement("button");
    btn.className = "user-option";
    btn.innerHTML = `
      <div>
        <div class="u-name"><span class="u-area-dot" style="background:${AREA_COLOR[u.area]}"></span>${u.nombre}</div>
        <div class="u-meta">${u.rol} · ${u.area}</div>
      </div>
      <div class="u-arrow">→</div>
    `;
    btn.onclick = ()=>{
      state.user = u;
      state.areaFilter = "propia";
      render();
    };
    ul.appendChild(btn);
  });
}

/* =========================================================
   RENDER: BOARD
   ========================================================= */
function renderBoard(){
  const areas = areasVisibles();
  const cells = areas.map(area=>{
    const deArea = state.ausencias.filter(a=>a.area===area);
    const hoy = deArea.filter(a=> a.fechaAusencia<=TODAY && a.fechaReincorporacion>=TODAY).length;
    const prox7 = deArea.filter(a=> a.fechaAusencia<=addDays(TODAY,7) && a.fechaReincorporacion>=TODAY).length;
    const isActive = state.user.area==="General" && state.areaFilter===area;
    return `
      <button class="board-cell ${isActive?'active':''}" data-area="${area}">
        <div class="b-label">${area}</div>
        <div class="b-num">${String(hoy).padStart(2,"0")}</div>
        <div class="b-sub">HOY · ${prox7} EN 7D</div>
      </button>
    `;
  }).join("");
  return `<div class="board">${cells}</div>`;
}

/* =========================================================
   RENDER: TABLA
   ========================================================= */
function renderTabla(){
  const lista = listaFiltrada();
  const rangeLabel = {hoy:"hoy", "7dias":"próximos 7 días", "60dias":"próximos 60 días", todas:"todas las fechas"}[state.range];

  const rows = lista.map(a=>{
    const est = estadoDe(a);
    return `
      <tr>
        <td data-label="Empleado">
          <div class="emp-name">${a.empleado}</div>
          <div class="emp-area">${a.area}</div>
        </td>
        <td data-label="Motivo"><span class="badge ${motivoClass(a.motivo)}">${a.motivo}</span></td>
        <td data-label="Ausencia" class="date-cell">${fmtFecha(a.fechaAusencia)}</td>
        <td data-label="Reincorporación" class="date-cell">${fmtFecha(a.fechaReincorporacion)}</td>
        <td data-label="Estado"><span class="status ${est.k}">${est.label}</span></td>
      </tr>
    `;
  }).join("");

  return `
    <div class="panel">
      <div class="panel-head">
        <h3>Ausencias — ${rangeLabel}</h3>
        <span class="count">${lista.length} registro${lista.length===1?"":"s"}</span>
      </div>
      ${ lista.length ? `
      <div class="table-scroll">
      <table>
        <thead><tr><th>Empleado</th><th>Motivo</th><th>Ausencia</th><th>Reincorporación</th><th>Estado</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      </div>` : `<div class="empty-state">No hay ausencias registradas en este rango.</div>` }
    </div>
  `;
}

/* =========================================================
   RENDER: LISTADO CONTINUO
   ========================================================= */
function categoriaDe(a){
  if(a.fechaReincorporacion < TODAY) return { k:"anteriores", label:"Anteriores" };
  if(a.fechaAusencia <= TODAY) return { k:"hoy", label:"Hoy" };
  if(a.fechaAusencia <= addDays(TODAY,7)) return { k:"7dias", label:"Próximos 7 días" };
  if(a.fechaAusencia <= addDays(TODAY,60)) return { k:"60dias", label:"Próximos 60 días" };
  return { k:"resto", label:"Más adelante" };
}

function renderListadoContinuo(){
  const base = filtrarPorArea(state.ausencias);
  // orden cronológico único, de más reciente/pasado a más futuro
  const lista = base.slice().sort((a,b)=> a.fechaAusencia.localeCompare(b.fechaAusencia));

  let lastCat = null;
  const items = lista.map(a=>{
    const cat = categoriaDe(a);
    const est = estadoDe(a);
    const divider = cat.k !== lastCat ? `<div class="cl-divider" data-cat="${cat.k}">${cat.label}</div>` : "";
    lastCat = cat.k;
    return `
      ${divider}
      <div class="cl-row">
        <div class="cl-date">
          <div class="cl-date-main mono">${fmtFecha(a.fechaAusencia)}</div>
          <div class="cl-date-sub mono">→ ${fmtFecha(a.fechaReincorporacion)}</div>
        </div>
        <div class="cl-mid">
          <div class="emp-name">${a.empleado}</div>
          <div class="emp-area">${a.area}</div>
        </div>
        <div class="cl-right">
          <span class="badge ${motivoClass(a.motivo)}">${a.motivo}</span>
          <span class="status ${est.k}">${est.label}</span>
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="panel">
      <div class="panel-head">
        <h3>Listado continuo</h3>
        <span class="count">${lista.length} registro${lista.length===1?"":"s"}</span>
      </div>
      <div class="cl-wrap">
        ${ lista.length ? items : `<div class="empty-state">No hay ausencias registradas para tu sector.</div>` }
      </div>
    </div>
  `;
}

/* =========================================================
   RENDER: ALERTAS
   ========================================================= */
function renderAlertas(){
  const hoy = ausenciasQueEmpiezanHoy();
  const rows = hoy.map(a=>{
    const sentMail = state.log.some(l=>l.id===a.id && l.canal==="email");
    const sentWa = state.log.some(l=>l.id===a.id && l.canal==="whatsapp");
    return `
      <div class="alert-row">
        <div>
          <div class="alert-who">${a.empleado} <span style="color:var(--ink-faint); font-weight:500;">· ${a.area}</span></div>
          <div class="alert-detail">${a.motivo} · vuelve ${fmtFecha(a.fechaReincorporacion)}</div>
        </div>
        <div class="alert-actions">
          <button class="btn-chan ${sentMail?'sent':''}" data-act="mail" data-id="${a.id}">${sentMail?'✓ Mail':'✉ Mail'}</button>
          <button class="btn-chan ${sentWa?'sent':''}" data-act="wa" data-id="${a.id}">${sentWa?'✓ WhatsApp':'💬 WhatsApp'}</button>
        </div>
      </div>
    `;
  }).join("");

  const logEntries = state.log.slice(-6).reverse().map(l=>
    `<div class="log-entry">[${l.hora}] ${l.canal==="email"?"Mail":"WhatsApp"} → ${CONTACTOS[l.area][l.canal]} — ${l.empleado} (${l.area})</div>`
  ).join("");

  return `
    <div class="panel alert-panel">
      <div class="panel-head">
        <h3>Alertas del día</h3>
        <span class="count">${hoy.length} pendiente${hoy.length===1?"":"s"}</span>
      </div>
      <div class="alert-body">
        ${ hoy.length ? `<div class="alert-list-scroll">${rows}</div>` : `<div class="alert-empty">No hay ausencias que comiencen hoy en tu sector.</div>` }
        ${ hoy.length ? `<div style="margin-top:12px; display:flex; justify-content:flex-end;">
              <button class="btn-send-all" id="send-all">Enviar todas las alertas</button>
           </div>` : "" }
        <div class="note">
          <b>Simulación:</b> este entorno de demostración registra el envío pero no despacha mails ni mensajes reales.
          Para producción, este botón se conecta a un servicio de correo (SMTP / SendGrid) y a la API de WhatsApp
          Business (o Twilio) desde un backend.
        </div>
        ${ state.log.length ? `
        <div class="alert-log">
          <div class="alert-log-title">Historial reciente</div>
          ${logEntries}
        </div>` : "" }
      </div>
    </div>
  `;
}

/* =========================================================
   RENDER: PRINCIPAL
   ========================================================= */
function renderApp(){
  const u = state.user;
  const isGeneral = u.area === "General";

  root.innerHTML = `
    <div class="topbar">
      <div class="brand">
        <div class="brand-mark">TA</div>
        <div class="brand-text">
          <h1>Tablero de Ausencias</h1>
          <span>${TODAY.split("-").reverse().join("/")}</span>
        </div>
      </div>
      <div class="user-chip">
        <div>
          <div class="who">${u.nombre}</div>
          <div class="role">${u.rol}</div>
        </div>
        <button id="logout">Salir</button>
      </div>
    </div>

    ${renderBoard()}

    <div class="controls">
      <div class="tabs" id="viewmode-tabs">
        <button class="tab" data-view="continuo">Listado continuo</button>
        <button class="tab" data-view="rango">Por rango</button>
      </div>
      ${ isGeneral ? `
        <div class="area-select">
          <span>Área:</span>
          <select id="area-select">
            <option value="propia">Todas las áreas</option>
            ${AREAS.filter(a=>a!=="General").map(a=>`<option value="${a}">${a}</option>`).join("")}
            <option value="General">General</option>
          </select>
        </div>
      ` : `
        <div class="locked-area">
          <span class="u-area-dot" style="background:${AREA_COLOR[u.area]}"></span>
          Sector: <b>${u.area}</b>
        </div>
      `}
    </div>

    ${ state.viewMode==="continuo" ? renderListadoContinuo() : `
      <div class="tabs" id="tabs" style="margin-bottom:16px;">
        <button class="tab" data-range="hoy">Hoy</button>
        <button class="tab" data-range="7dias">Próx. 7 días</button>
        <button class="tab" data-range="60dias">Próx. 60 días</button>
        <button class="tab" data-range="todas">Todas</button>
      </div>
      ${renderTabla()}
    `}
    ${renderAlertas()}

    <footer class="app-footer">Prototipo funcional · datos de ejemplo almacenados localmente para esta demo</footer>
  `;

  // eventos
  document.getElementById("logout").onclick = ()=>{ state.user=null; render(); };

  document.querySelectorAll("#viewmode-tabs .tab").forEach(b=>{
    if(b.dataset.view===state.viewMode) b.classList.add("active");
    b.onclick = ()=>{ state.viewMode=b.dataset.view; render(); };
  });

  const rangeTabs = document.getElementById("tabs");
  if(rangeTabs){
    rangeTabs.querySelectorAll(".tab").forEach(b=>{
      if(b.dataset.range===state.range) b.classList.add("active");
      b.onclick = ()=>{ state.range=b.dataset.range; render(); };
    });
  }

  if(isGeneral){
    const sel = document.getElementById("area-select");
    sel.value = state.areaFilter;
    sel.onchange = ()=>{ state.areaFilter = sel.value; render(); };
    document.querySelectorAll(".board-cell").forEach(c=>{
      c.onclick = ()=>{ state.areaFilter = c.dataset.area; render(); };
    });
  }

  const sendAllBtn = document.getElementById("send-all");
  if(sendAllBtn){
    sendAllBtn.onclick = async ()=>{
      const hoy = ausenciasQueEmpiezanHoy();
      for(const a of hoy){
        await registrarEnvio(a,"email");
        await registrarEnvio(a,"whatsapp");
      }
      render();
    };
  }

  document.querySelectorAll(".btn-chan").forEach(btn=>{
    btn.onclick = async ()=>{
      const id = btn.dataset.id;
      const canal = btn.dataset.act==="mail" ? "email" : "whatsapp";
      const a = state.ausencias.find(x=>x.id===id);
      await registrarEnvio(a, canal);
      render();
    };
  });
}

async function registrarEnvio(ausencia, canal){
  const yaEnviado = state.log.some(l=>l.id===ausencia.id && l.canal===canal);
  if(yaEnviado) return;
  const entry = {
    id: ausencia.id,
    empleado: ausencia.empleado,
    area: ausencia.area,
    canal,
    hora: new Date().toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit"})
  };
  state.log.push(entry);
  await saveLog(state.log);
}

function render(){
  if(!state.user){ renderLogin(); return; }
  renderApp();
}

/* =========================================================
   INIT
   ========================================================= */
(async function init(){
  root.innerHTML = `<div style="padding:60px; text-align:center; color:#8B9A94; font-family:Inter,sans-serif;">Cargando…</div>`;
  state.ausencias = await loadAusencias();
  state.log = await loadLog();
  render();
})();
