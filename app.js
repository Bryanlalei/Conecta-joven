// app.js — ConectaJoven Cartagena

// ═══════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════
const state = {
  view: 'home',
  search: '',
  activeCategory: 'all',
  filters: { territory: '', urgent: false },
  saved:  JSON.parse(localStorage.getItem('cj_saved')  || '[]'),
  alerts: JSON.parse(localStorage.getItem('cj_alerts') || '[]'),
  alertForm: { categories: [], territory: '', email: '' },
  modal: null
};

// Publish wizard state
let _pubStep = 1;   // 1 = pick category, 2 = fill form
let _pubCat  = '';  // category selected in step 1

// ═══════════════════════════════════════════════
//  USER OPP STORAGE
// ═══════════════════════════════════════════════
const USER_OPPS_KEY = 'cj_user_opps';

function getUserOpps()    { return JSON.parse(localStorage.getItem(USER_OPPS_KEY) || '[]'); }
function saveUserOpp(opp) {
  const opps = getUserOpps(); opps.push(opp);
  localStorage.setItem(USER_OPPS_KEY, JSON.stringify(opps));
}
function deleteUserOpp(id) {
  const opps = getUserOpps().filter(o => String(o.id) !== String(id));
  localStorage.setItem(USER_OPPS_KEY, JSON.stringify(opps));
}
function getMyOpps() {
  const user = getCurrentUser();
  return user ? getUserOpps().filter(o => o.createdBy === user.id) : [];
}
function getAllOpportunities() { return [...DATA.opportunities, ...getUserOpps()]; }

// ═══════════════════════════════════════════════
//  UTILS
// ═══════════════════════════════════════════════
function daysUntil(d)   { return Math.ceil((new Date(d) - new Date()) / 86400000); }
function formatDate(d)  {
  return new Date(d + 'T00:00:00').toLocaleDateString('es-CO',
    { day: 'numeric', month: 'short', year: 'numeric' });
}
function getMonthAbbr(d) {
  return new Date(d + 'T00:00:00')
    .toLocaleDateString('es-CO', { month: 'short' }).toUpperCase().replace('.','');
}
function getDay(d) { return new Date(d + 'T00:00:00').getDate(); }
function isSaved(id) { return state.saved.includes(String(id)); }

function toggleSave(id, event) {
  if (event) event.stopPropagation();
  const sid = String(id);
  if (isSaved(sid)) { state.saved = state.saved.filter(s => s !== sid); showToast('Eliminado de guardados'); }
  else              { state.saved.push(sid); showToast('¡Guardado!'); }
  localStorage.setItem('cj_saved', JSON.stringify(state.saved));
  document.querySelectorAll('.save-btn').forEach(btn => {
    btn.classList.toggle('saved', isSaved(btn.dataset.id));
    btn.textContent = isSaved(btn.dataset.id) ? '★' : '☆';
  });
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function getCategoryInfo(cat) { return DATA.categories.find(c => c.id === cat) || DATA.categories[0]; }
function getOrg(id) { return DATA.organizations.find(o => o.id === id); }
function getOrgForOpp(opp) {
  const org = getOrg(opp.orgId);
  if (org) return { acronym: org.acronym, color: org.color };
  const words = (opp.organization || '').split(' ').filter(Boolean);
  return { acronym: words.slice(0,3).map(w => w[0]).join('').toUpperCase() || '?', color: '#6366F1' };
}

// ═══════════════════════════════════════════════
//  ROUTER
// ═══════════════════════════════════════════════
function navigate(view, params = {}) {
  // Limpiar búsqueda al navegar con el menú (no cuando el buscador dispara la navegación)
  if (params.search === undefined) {
    state.search = '';
    const inp = document.querySelector('.topnav-search input');
    if (inp) inp.value = '';
  }

  state.view = view;
  if (params.search   !== undefined) state.search = params.search;
  if (params.category !== undefined) state.activeCategory = params.category;
  if (view === 'publish') { _pubStep = 1; _pubCat = ''; }

  renderApp();
  document.querySelectorAll('.sidebar-nav-item, .bottom-nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === view);
  });
  window.scrollTo(0, 0);
  closeSidebar();
}

function resetAppState() {
  state.view = 'home'; state.search = ''; state.activeCategory = 'all';
  state.filters = { territory: '', urgent: false }; state.modal = null;
  _pubStep = 1; _pubCat = '';
}

// Llamado por authLogout() antes de mostrar la pantalla de auth
function cleanupApp() {
  // 1. Cerrar el dropdown del usuario
  _dropdownOpen = false;
  const dd = document.getElementById('user-dropdown');
  if (dd) dd.style.display = 'none';

  // 2. Destruir el mapa Leaflet si está activo (evita errores al volver a entrar)
  if (_map) { try { _map.remove(); } catch (_) {} _map = null; }
  _myMarker   = null;
  _orgMarkers = {};

  // 3. Limpiar el input de búsqueda
  state.search = '';
  const inp = document.querySelector('.topnav-search input');
  if (inp) inp.value = '';

  // 4. Cerrar modal si está abierto
  closeModal();
}

// ═══════════════════════════════════════════════
//  GLOBAL SEARCH
// ═══════════════════════════════════════════════
function searchAllContent(query) {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  const opps = getAllOpportunities().filter(o =>
    o.title.toLowerCase().includes(q) ||
    o.organization.toLowerCase().includes(q) ||
    o.description.toLowerCase().includes(q) ||
    o.territory.toLowerCase().includes(q) ||
    o.type.toLowerCase().includes(q) ||
    (o.tags && o.tags.some(t => t.toLowerCase().includes(q)))
  );

  const orgs = DATA.organizations.filter(o =>
    o.name.toLowerCase().includes(q) ||
    o.description.toLowerCase().includes(q) ||
    o.type.toLowerCase().includes(q) ||
    o.territory.toLowerCase().includes(q) ||
    o.focus.some(f => f.toLowerCase().includes(q))
  );

  const events = DATA.events.filter(e =>
    e.title.toLowerCase().includes(q) ||
    e.organizer.toLowerCase().includes(q) ||
    e.location.toLowerCase().includes(q) ||
    e.description.toLowerCase().includes(q) ||
    (e.tags && e.tags.some(t => t.toLowerCase().includes(q)))
  );

  const spaces = DATA.spaces.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.type.toLowerCase().includes(q) ||
    s.address.toLowerCase().includes(q) ||
    s.territory.toLowerCase().includes(q) ||
    s.services.some(sv => sv.toLowerCase().includes(q))
  );

  return {
    opps, orgs, events, spaces,
    total: opps.length + orgs.length + events.length + spaces.length
  };
}

// ═══════════════════════════════════════════════
//  FILTER (explore view only)
// ═══════════════════════════════════════════════
function filterOpportunities() {
  let list = getAllOpportunities();
  if (state.activeCategory !== 'all') list = list.filter(o => o.category === state.activeCategory);
  if (state.search.trim()) {
    const q = state.search.toLowerCase();
    list = list.filter(o =>
      o.title.toLowerCase().includes(q) ||
      o.organization.toLowerCase().includes(q) ||
      o.description.toLowerCase().includes(q) ||
      (o.tags && o.tags.some(t => t.toLowerCase().includes(q)))
    );
  }
  if (state.filters.territory)
    list = list.filter(o => o.territory === state.filters.territory || o.territory === 'Todos los territorios');
  if (state.filters.urgent)
    list = list.filter(o => o.urgent);
  list.sort((a, b) => {
    if (a.urgent && !b.urgent) return -1;
    if (!a.urgent && b.urgent) return 1;
    return new Date(a.deadline) - new Date(b.deadline);
  });
  return list;
}

// ═══════════════════════════════════════════════
//  COMPONENTS
// ═══════════════════════════════════════════════
function OpportunityCard(opp, compact = false) {
  const cat     = getCategoryInfo(opp.category);
  const orgInfo = getOrgForOpp(opp);
  const days    = daysUntil(opp.deadline);
  const dClass  = days <= 7 ? 'soon' : '';
  const dText   = days < 0 ? 'Cerrado' : days === 0 ? '¡Hoy!' : days === 1 ? '1 día' : `${days} días`;
  const saved   = isSaved(opp.id);
  return `
    <div class="opp-card ${opp.featured ? 'featured' : ''}" onclick="openModal('opportunity','${opp.id}')">
      <button class="save-btn ${saved?'saved':''}" data-id="${opp.id}"
        onclick="toggleSave('${opp.id}',event)">${saved?'★':'☆'}</button>
      <div class="opp-card-header">
        <div class="org-avatar" style="background:${orgInfo.color}">${orgInfo.acronym}</div>
        <div class="opp-card-meta">
          <div class="opp-card-title">${opp.title}</div>
          <div class="opp-card-org">${opp.organization}</div>
        </div>
      </div>
      ${compact ? '' : `<div class="opp-card-body">${opp.description}</div>`}
      <div class="opp-card-footer">
        <span class="tag cat-${opp.category}">${cat.icon} ${cat.label}</span>
        ${opp.type ? `<span class="tag">${opp.type}</span>` : ''}
        ${opp.urgent ? '<span class="tag urgent">🔥 Urgente</span>' : ''}
        <span class="deadline-tag ${dClass}">⏰ ${dText}</span>
      </div>
    </div>`;
}

function EventCard(ev) {
  const cat = getCategoryInfo(ev.category);
  return `
    <div class="event-card">
      <div class="event-date-box">
        <span class="month">${getMonthAbbr(ev.date)}</span>
        <span class="day">${getDay(ev.date)}</span>
      </div>
      <div class="event-info">
        <div class="event-title">${ev.title}</div>
        <div class="event-meta">
          <span>🕐 ${ev.time} · ${ev.duration}</span>
          <span>📍 ${ev.location}</span>
          <span>👤 ${ev.organizer}</span>
        </div>
        <div class="event-tags">
          <span class="tag cat-${ev.category}">${cat.icon} ${cat.label}</span>
          ${ev.free ? '<span class="tag" style="background:#D1FAE5;color:#065F46">✓ Gratis</span>' : ''}
          <span class="tag">👥 Cupo: ${ev.capacity.toLocaleString()}</span>
        </div>
      </div>
    </div>`;
}

function OrgCard(org) {
  return `
    <div class="org-card" onclick="openModal('org',${org.id})">
      <div class="org-logo" style="background:${org.color}">${org.acronym}</div>
      <div class="org-info">
        <div class="org-name">
          ${org.name}
          ${org.verified ? '<span class="verified-badge">✓ Verificada</span>' : ''}
        </div>
        <div class="org-type">${org.type} · ${org.territory}</div>
        <div class="org-desc">${org.description}</div>
        <div class="org-focus-tags">
          ${org.focus.map(f => `<span class="focus-tag">${f}</span>`).join('')}
        </div>
      </div>
    </div>`;
}

function SpaceRow(s) {
  return `
    <div class="map-space-item" onclick="openModal('space',${s.id})">
      <div class="space-type-icon">
        ${s.type==='Biblioteca'?'📚':s.type==='Centro Juvenil'?'🏠':s.type==='Laboratorio / Coworking'?'💻':'🏛️'}
      </div>
      <div class="space-info">
        <div class="space-name">${s.name}</div>
        <div class="space-address">📍 ${s.address}</div>
        <div class="space-badges">
          <span class="tag">${s.type}</span>
          ${s.free       ? '<span class="tag" style="background:#D1FAE5;color:#065F46">Gratuito</span>'   : ''}
          ${s.reservable ? '<span class="tag" style="background:#EEF2FF;color:#4F46E5">Reservable</span>': ''}
        </div>
      </div>
    </div>`;
}

// ═══════════════════════════════════════════════
//  VIEW: GLOBAL SEARCH
// ═══════════════════════════════════════════════
function renderGlobalSearch() {
  const q = state.search.trim();
  if (!q) return renderHome();

  const R = searchAllContent(q);

  const Section = (icon, label, count, html) => count === 0 ? '' : `
    <div class="search-section">
      <div class="search-section-hd">
        <span class="search-section-title">${icon} ${label}</span>
        <span class="search-section-badge">${count}</span>
      </div>
      ${html}
    </div>`;

  const moreOpps = R.opps.length > 4 ? `
    <button class="search-see-more" onclick="navigate('explore')">
      Ver los ${R.opps.length} resultados en Explorar →
    </button>` : '';

  return `
    <div class="search-results-header">
      <div class="page-title">Resultados para <em style="color:var(--primary)">"${q}"</em></div>
      <div class="page-subtitle">
        ${R.total} resultado${R.total !== 1 ? 's' : ''} en toda la plataforma
        <button class="search-clear-btn" onclick="clearSearch()">✕ Limpiar</button>
      </div>
    </div>

    ${R.total === 0 ? `
      <div class="empty-state" style="padding:60px 20px">
        <div class="empty-icon">🔍</div>
        <h3>Sin resultados para "${q}"</h3>
        <p>Intenta con otros términos: "liderazgo", "beca", "UTB", "Olaya"...</p>
        <button class="btn btn-blue" style="margin-top:16px" onclick="clearSearch()">
          Ver todo el contenido
        </button>
      </div>` : ''}

    ${Section('📋', 'Oportunidades', R.opps.length,
      `<div class="cards-grid">${R.opps.slice(0,4).map(o => OpportunityCard(o,true)).join('')}</div>${moreOpps}`)}

    ${Section('🏢', 'Organizaciones', R.orgs.length,
      `<div class="org-grid">${R.orgs.map(OrgCard).join('')}</div>`)}

    ${Section('📅', 'Eventos', R.events.length,
      `<div style="display:flex;flex-direction:column;gap:10px">${R.events.map(EventCard).join('')}</div>`)}

    ${Section('🗺️', 'Espacios juveniles', R.spaces.length,
      `<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r);overflow:hidden">
        ${R.spaces.map(SpaceRow).join('')}
       </div>`)}`;
}

function clearSearch() {
  state.search = '';
  const inp = document.querySelector('.topnav-search input');
  if (inp) inp.value = '';
  navigate('home');
}

// ═══════════════════════════════════════════════
//  VIEW: HOME
// ═══════════════════════════════════════════════
function renderHome() {
  const user     = getCurrentUser();
  const isAdmin  = user?.role === 'admin';
  const featured = getAllOpportunities().filter(o => o.featured).slice(0,4);

  return `
    <div class="hero-banner">
      <div class="hero-eyebrow">🌊 Cartagena · Colombia</div>
      <h1>${isAdmin
        ? `Bienvenido, <em>${user.orgName || user.name}</em>`
        : `Tu puerta a las <em>oportunidades</em> de Cartagena`}</h1>
      <p>${isAdmin
        ? 'Gestiona tus actividades y conecta con miles de jóvenes cartageneros.'
        : `Participación, empleo, formación y convocatorias — todo en un solo lugar para los ${DATA.stats.jovenes.toLocaleString()} jóvenes de la ciudad.`}</p>
      <div class="hero-actions">
        ${isAdmin
          ? `<button class="btn btn-primary" onclick="navigate('publish')">✚ Publicar convocatoria</button>
             <button class="btn btn-ghost"   onclick="navigate('admin-panel')">📊 Mi panel</button>`
          : `<button class="btn btn-primary" onclick="navigate('explore')">🔍 Explorar oportunidades</button>
             <button class="btn btn-ghost"   onclick="navigate('alerts')">🔔 Activar alertas</button>`}
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon" style="background:linear-gradient(135deg,#6366F1,#818CF8)">👥</div>
        <div class="stat-info"><div class="stat-value">245K</div><div class="stat-label">Jóvenes en Cartagena</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:linear-gradient(135deg,#10B981,#34D399)">🏢</div>
        <div class="stat-info"><div class="stat-value">${DATA.organizations.length}</div><div class="stat-label">Organizaciones activas</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:linear-gradient(135deg,#8B5CF6,#A78BFA)">📋</div>
        <div class="stat-info"><div class="stat-value">${getAllOpportunities().length}</div><div class="stat-label">Oportunidades abiertas</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:linear-gradient(135deg,#F97316,#FB923C)">📈</div>
        <div class="stat-info"><div class="stat-value">45%</div><div class="stat-label">Participación juvenil</div></div>
      </div>
    </div>

    <div class="category-scroll">
      ${DATA.categories.map(cat => `
        <button class="cat-chip" data-cat="${cat.id}" onclick="navigate('explore',{category:'${cat.id}'})">
          ${cat.icon} ${cat.label}
        </button>`).join('')}
    </div>

    <div class="section-header">
      <span class="section-title">⚡ Destacadas</span>
      <button class="section-link" onclick="navigate('explore')">Ver todas →</button>
    </div>
    <div class="cards-grid" style="margin-bottom:28px">
      ${featured.map(o => OpportunityCard(o,true)).join('')}
    </div>

    <div class="section-header">
      <span class="section-title">📅 Próximos eventos</span>
      <button class="section-link" onclick="navigate('agenda')">Ver agenda →</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:28px">
      ${DATA.events.slice(0,3).map(EventCard).join('')}
    </div>

    <div class="info-banner">
      <span class="info-icon">💡</span>
      <p><strong>¿Eres una organización?</strong> Regístrate como Administrador para publicar convocatorias de empleo, emprendimiento, becas y formación.</p>
    </div>`;
}

// ═══════════════════════════════════════════════
//  VIEW: EXPLORE
// ═══════════════════════════════════════════════
function renderExplore() {
  const results = filterOpportunities();
  return `
    <div class="page-header">
      <div class="page-title">Explorar oportunidades</div>
      <div class="page-subtitle">Empleo, convocatorias, participación, formación y emprendimiento</div>
    </div>
    <div class="category-scroll">
      ${DATA.categories.map(cat => `
        <button class="cat-chip ${state.activeCategory===cat.id?'active':''}"
          data-cat="${cat.id}" onclick="setCategory('${cat.id}')">
          ${cat.icon} ${cat.label}
        </button>`).join('')}
    </div>
    <div class="filters-bar">
      <select class="filter-select" onchange="setFilter('territory',this.value)">
        ${DATA.territories.map(t => `
          <option value="${t==='Todos los territorios'?'':t}"
            ${state.filters.territory===(t==='Todos los territorios'?'':t)?'selected':''}>
            ${t}
          </option>`).join('')}
      </select>
      <select class="filter-select" onchange="setFilter('urgent',this.value==='true')">
        <option value="">Todas las urgencias</option>
        <option value="true" ${state.filters.urgent?'selected':''}>🔥 Solo urgentes</option>
      </select>
      <span class="results-count">${results.length} resultado${results.length!==1?'s':''}</span>
    </div>
    <div class="cards-grid">
      ${results.length>0 ? results.map(o=>OpportunityCard(o)).join('') :
        `<div class="empty-state">
          <div class="empty-icon">🔍</div>
          <h3>Sin resultados</h3>
          <p>Intenta ajustar los filtros o la búsqueda.</p>
          <button class="btn btn-blue" style="margin-top:14px" onclick="clearFilters()">Limpiar filtros</button>
        </div>`}
    </div>`;
}

// ═══════════════════════════════════════════════
//  VIEW: ORGANIZATIONS
// ═══════════════════════════════════════════════
function renderOrganizations() {
  return `
    <div class="page-header">
      <div class="page-title">Directorio de organizaciones</div>
      <div class="page-subtitle">${DATA.organizations.length} organizaciones activas en Cartagena</div>
    </div>
    <div class="org-grid">${DATA.organizations.map(OrgCard).join('')}</div>`;
}

// ═══════════════════════════════════════════════
//  VIEW: MAP
// ═══════════════════════════════════════════════
// ── Mapa Leaflet ─────────────────────────────────────────────
let _map        = null;   // instancia Leaflet activa
let _myMarker   = null;   // marcador de mi ubicación
let _orgMarkers = {};     // marcadores de orgs guardadas por admin

const ORG_LOCS_KEY = 'cj_org_locs'; // { userId: {lat, lng, ts} }

function getOrgLocs()        { return JSON.parse(localStorage.getItem(ORG_LOCS_KEY) || '{}'); }
function saveOrgLoc(userId, lat, lng) {
  const locs = getOrgLocs();
  locs[userId] = { lat, lng, ts: Date.now() };
  localStorage.setItem(ORG_LOCS_KEY, JSON.stringify(locs));
}

function renderMap() {
  const user    = getCurrentUser();
  const isAdmin = user?.role === 'admin';
  const locs    = getOrgLocs();
  const hasLoc  = isAdmin && locs[user.id];

  return `
    <div class="page-header">
      <div class="page-title">Mapa juvenil de Cartagena</div>
      <div class="page-subtitle">Organizaciones, espacios y convocatorias geolocalizadas</div>
    </div>

    <!-- controles -->
    <div class="map-controls-bar">
      <div class="map-legend">
        <span class="legend-dot" style="background:#6366F1"></span> Organizaciones
        <span class="legend-dot" style="background:#10B981;margin-left:10px"></span> Espacios
        ${isAdmin ? `<span class="legend-dot live" style="margin-left:10px"></span> Mi org (en vivo)` : ''}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-outline btn-sm" onclick="locateMe()">📍 Mi ubicación</button>
        ${isAdmin ? `
        <button class="btn btn-blue btn-sm" onclick="markOrgLocation()" id="mark-org-btn">
          ${hasLoc ? '🔄 Actualizar ubicación' : '📌 Marcar mi organización'}
        </button>` : ''}
      </div>
    </div>

    <!-- mapa real -->
    <div id="leaflet-map"></div>

    <!-- leyenda de capas -->
    <div class="map-layers">
      <button class="map-layer-btn active" id="layer-orgs"    onclick="toggleLayer('orgs',this)">🏢 Organizaciones</button>
      <button class="map-layer-btn active" id="layer-spaces"  onclick="toggleLayer('spaces',this)">🏠 Espacios</button>
    </div>

    <!-- lista de espacios debajo del mapa -->
    <div class="section-header" style="margin-top:20px">
      <span class="section-title">📍 Espacios juveniles</span>
    </div>
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--r);overflow:hidden">
      ${DATA.spaces.map(SpaceRow).join('')}
    </div>
    <div class="info-banner" style="margin-top:14px">
      <span class="info-icon">ℹ️</span>
      <p>¿Conoces un espacio que no aparece? Escríbenos a <strong>mapa@conectajoven.co</strong></p>
    </div>`;
}

// Inicializa el mapa Leaflet — se llama después de insertar el HTML
function initLeafletMap() {
  if (typeof L === 'undefined') return;

  // Destruir instancia anterior para evitar errores de re-render
  if (_map) { _map.remove(); _map = null; }
  _myMarker   = null;
  _orgMarkers = {};

  const el = document.getElementById('leaflet-map');
  if (!el) return;

  // Centrar en Cartagena
  _map = L.map('leaflet-map', { zoomControl: true }).setView([10.4061, -75.5116], 12);

  // Tiles OpenStreetMap (sin API key)
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  }).addTo(_map);

  // ── Marcadores de organizaciones ─────────────────────────
  DATA.organizations.forEach(org => {
    if (!org.lat) return;

    const icon = L.divIcon({
      className: '',
      html: `<div class="map-org-pin" style="background:${org.color}">${org.acronym}</div>`,
      iconSize:   [40, 40],
      iconAnchor: [20, 40],
      popupAnchor:[0, -40]
    });

    const opps = getAllOpportunities().filter(o => o.orgId === org.id).length;

    const marker = L.marker([org.lat, org.lng], { icon })
      .addTo(_map)
      .bindPopup(_buildOrgPopup(org, opps), { maxWidth: 260 });

    _orgMarkers['org_' + org.id] = marker;
  });

  // ── Marcadores de espacios ────────────────────────────────
  DATA.spaces.forEach(sp => {
    if (!sp.lat) return;

    const icon = L.divIcon({
      className: '',
      html: `<div class="map-space-pin">${sp.type==='Biblioteca'?'📚':sp.type==='Centro Juvenil'?'🏠':sp.type==='Laboratorio / Coworking'?'💻':'🏛️'}</div>`,
      iconSize:   [36, 36],
      iconAnchor: [18, 36],
      popupAnchor:[0, -36]
    });

    L.marker([sp.lat, sp.lng], { icon })
      .addTo(_map)
      .bindPopup(_buildSpacePopup(sp), { maxWidth: 240 });
  });

  // ── Ubicación guardada del admin (en vivo) ────────────────
  const user = getCurrentUser();
  if (user?.role === 'admin') {
    const locs = getOrgLocs();
    const loc  = locs[user.id];
    if (loc) _addAdminPin(loc.lat, loc.lng, user);
  }
}

function _buildOrgPopup(org, opps) {
  return `
    <div style="font-family:-apple-system,sans-serif;padding:4px 2px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
        <div style="width:32px;height:32px;border-radius:8px;background:${org.color};color:white;
          display:flex;align-items:center;justify-content:center;font-size:.6rem;font-weight:800">${org.acronym}</div>
        <div>
          <div style="font-weight:800;font-size:.85rem;color:#0F172A">${org.name}</div>
          <div style="font-size:.7rem;color:#64748B">${org.type}</div>
        </div>
      </div>
      <div style="font-size:.75rem;color:#475569;margin-bottom:6px">📍 ${org.address || org.territory}</div>
      ${opps > 0 ? `<div style="font-size:.72rem;font-weight:700;color:#6366F1">📋 ${opps} oportunidad${opps!==1?'es':''} activa${opps!==1?'s':''}</div>` : ''}
      ${org.contact ? `<div style="font-size:.72rem;color:#475569;margin-top:4px">📧 ${org.contact}</div>` : ''}
    </div>`;
}

function _buildSpacePopup(sp) {
  return `
    <div style="font-family:-apple-system,sans-serif;padding:4px 2px">
      <div style="font-weight:800;font-size:.85rem;color:#0F172A;margin-bottom:4px">${sp.name}</div>
      <div style="font-size:.72rem;color:#64748B;margin-bottom:6px">${sp.type}</div>
      <div style="font-size:.75rem;color:#475569;margin-bottom:6px">📍 ${sp.address}</div>
      <div style="font-size:.72rem;color:#475569">🕐 ${sp.schedule}</div>
      ${sp.free ? `<div style="font-size:.72rem;font-weight:700;color:#059669;margin-top:4px">✓ Acceso gratuito</div>` : ''}
    </div>`;
}

function _addAdminPin(lat, lng, user) {
  if (!_map) return;
  const icon = L.divIcon({
    className: '',
    html: `<div class="map-live-pin">
             <span>${user.name.split(' ')[0][0]}${(user.name.split(' ')[1]||'')[0]||''}</span>
             <div class="live-ring"></div>
           </div>`,
    iconSize:   [44, 44],
    iconAnchor: [22, 44],
    popupAnchor:[0, -44]
  });

  if (_orgMarkers['admin_live']) {
    _orgMarkers['admin_live'].setLatLng([lat, lng]);
  } else {
    _orgMarkers['admin_live'] = L.marker([lat, lng], { icon })
      .addTo(_map)
      .bindPopup(`
        <div style="font-family:-apple-system,sans-serif;padding:4px 2px">
          <div style="font-weight:800;color:#F97316;font-size:.8rem;margin-bottom:4px">📌 Ubicación en vivo</div>
          <div style="font-weight:700;font-size:.85rem;color:#0F172A">${user.orgName || user.name}</div>
          <div style="font-size:.72rem;color:#64748B">Actualizada hace unos momentos</div>
        </div>`);
  }
  _map.setView([lat, lng], 15);
}

// Botón "Mi ubicación"
function locateMe() {
  if (!navigator.geolocation) { showToast('Tu navegador no permite geolocalización'); return; }
  showToast('🔍 Buscando tu ubicación...');

  navigator.geolocation.getCurrentPosition(pos => {
    if (!_map) return;
    const { latitude: lat, longitude: lng } = pos.coords;

    if (_myMarker) { _myMarker.setLatLng([lat, lng]); }
    else {
      const icon = L.divIcon({
        className: '',
        html: '<div class="map-me-pin"></div>',
        iconSize:   [20, 20],
        iconAnchor: [10, 10]
      });
      _myMarker = L.marker([lat, lng], { icon })
        .addTo(_map)
        .bindPopup('<b>📍 Estás aquí</b>').openPopup();
    }
    _map.setView([lat, lng], 15);
    showToast('📍 ¡Ubicación encontrada!');
  }, () => showToast('❌ No se pudo obtener la ubicación'));
}

// Botón "Marcar mi organización" (solo admin)
function markOrgLocation() {
  if (!navigator.geolocation) { showToast('Tu navegador no permite geolocalización'); return; }
  const btn = document.getElementById('mark-org-btn');
  if (btn) { btn.textContent = '⏳ Obteniendo GPS...'; btn.disabled = true; }

  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude: lat, longitude: lng } = pos.coords;
    const user = getCurrentUser();
    saveOrgLoc(user.id, lat, lng);
    _addAdminPin(lat, lng, user);
    showToast(`📌 Ubicación de ${user.orgName || user.name} marcada`);
    if (btn) { btn.textContent = '🔄 Actualizar ubicación'; btn.disabled = false; }
  }, () => {
    showToast('❌ No se pudo obtener la ubicación');
    if (btn) { btn.textContent = '📌 Marcar mi organización'; btn.disabled = false; }
  });
}

// Toggle de capas
function toggleLayer(layer, btn) {
  if (!_map) return;
  btn.classList.toggle('active');
  const active = btn.classList.contains('active');

  if (layer === 'orgs') {
    DATA.organizations.forEach(org => {
      const m = _orgMarkers['org_' + org.id];
      if (!m) return;
      active ? _map.addLayer(m) : _map.removeLayer(m);
    });
  }
  if (layer === 'spaces') {
    // Los markers de espacios no están en _orgMarkers, toggle su visibilidad
    _map.eachLayer(l => {
      if (l._isSpace) { active ? _map.addLayer(l) : _map.removeLayer(l); }
    });
  }
}

// ═══════════════════════════════════════════════
//  VIEW: AGENDA
// ═══════════════════════════════════════════════
function renderAgenda() {
  return `
    <div class="page-header">
      <div class="page-title">Agenda juvenil</div>
      <div class="page-subtitle">Eventos, talleres y encuentros próximos</div>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px">
      ${DATA.events.map(EventCard).join('')}
    </div>`;
}

// ═══════════════════════════════════════════════
//  VIEW: ALERTS
// ═══════════════════════════════════════════════
function renderAlerts() {
  const catOptions = DATA.categories.filter(c => c.id !== 'all');
  return `
    <div class="page-header">
      <div class="page-title">Mis alertas</div>
      <div class="page-subtitle">Recibe notificaciones de nuevas oportunidades según tus intereses</div>
    </div>
    <div class="alerts-form">
      <h3>🔔 Crear nueva alerta</h3>
      <p>Configura qué tipo de oportunidades te interesan y te avisaremos cuando haya novedades.</p>
      <div class="form-row">
        <div class="form-group" style="flex:2">
          <label>¿Qué te interesa?</label>
          <div class="checkbox-grid">
            ${catOptions.map(cat => `
              <label class="checkbox-item ${state.alertForm.categories.includes(cat.id)?'checked':''}"
                onclick="toggleAlertCat('${cat.id}',this)">
                <input type="checkbox" ${state.alertForm.categories.includes(cat.id)?'checked':''}>
                ${cat.icon} ${cat.label}
              </label>`).join('')}
          </div>
        </div>
      </div>
      <div class="form-row" style="margin-top:12px">
        <div class="form-group">
          <label>Territorio</label>
          <select class="form-control" onchange="state.alertForm.territory=this.value">
            ${DATA.territories.map(t=>`<option value="${t==='Todos los territorios'?'':t}">${t}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Correo electrónico</label>
          <input class="form-control" type="email" placeholder="tu@correo.com"
            onchange="state.alertForm.email=this.value" value="${state.alertForm.email}">
        </div>
      </div>
      <div style="margin-top:16px">
        <button class="btn btn-blue" style="width:100%;justify-content:center;padding:12px"
          onclick="createAlert()">✓ Activar esta alerta</button>
      </div>
    </div>
    <div class="section-header">
      <span class="section-title">Alertas activas (${state.alerts.length})</span>
    </div>
    ${state.alerts.length===0
      ? `<div class="empty-state" style="padding:32px">
          <div class="empty-icon">🔔</div>
          <h3>Sin alertas activas</h3>
          <p>Configura una alerta arriba para no perderte ninguna oportunidad.</p>
        </div>`
      : `<div class="alert-list">
          ${state.alerts.map((alert,i)=>`
            <div class="alert-item">
              <div class="alert-info">
                <div class="alert-title">
                  ${alert.categories.map(c=>getCategoryInfo(c).label).join(', ')||'Todas las categorías'}
                </div>
                <div class="alert-desc">${alert.territory||'Todo Cartagena'} · ${alert.email}</div>
              </div>
              <button class="alert-delete" onclick="deleteAlert(${i})">✕</button>
            </div>`).join('')}
        </div>`}`;
}

// ═══════════════════════════════════════════════
//  VIEW: MIS GUARDADOS
// ═══════════════════════════════════════════════
function renderSaved() {
  const savedOpps = getAllOpportunities().filter(o => isSaved(String(o.id)));
  return `
    <div class="page-header">
      <div class="page-title">Mis guardados</div>
      <div class="page-subtitle">${savedOpps.length} oportunidad${savedOpps.length!==1?'es':''} guardada${savedOpps.length!==1?'s':''}</div>
    </div>
    ${savedOpps.length === 0
      ? `<div class="empty-state">
          <div class="empty-icon">⭐</div>
          <h3>Nada guardado aún</h3>
          <p>Toca el ☆ en cualquier oportunidad para guardarla aquí y no perderla.</p>
          <button class="btn btn-blue" style="margin-top:16px" onclick="navigate('explore')">
            🔍 Explorar oportunidades
          </button>
        </div>`
      : `<div class="cards-grid">${savedOpps.map(o => OpportunityCard(o)).join('')}</div>`}`;
}

// ═══════════════════════════════════════════════
//  VIEW: MI CUENTA
// ═══════════════════════════════════════════════
function renderProfile() {
  const user    = getCurrentUser();
  const isAdmin = user.role === 'admin';
  const initials= user.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();

  return `
    <div class="page-header">
      <div class="page-title">Mi cuenta</div>
    </div>

    <!-- Avatar + info -->
    <div class="profile-card">
      <div class="profile-avatar">${initials}</div>
      <div class="profile-info">
        <div class="profile-name">${user.name}</div>
        <div class="profile-email">${user.email}</div>
        <div class="dd-role ${user.role}" style="display:inline-flex;margin-top:8px">
          ${isAdmin ? '🏢 Administrador' : '🙋 Aspirante'}
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-row" style="margin-bottom:24px">
      ${isAdmin ? `
        <div class="stat-card">
          <div class="stat-icon" style="background:linear-gradient(135deg,#6366F1,#818CF8)">📋</div>
          <div class="stat-info">
            <div class="stat-value">${getMyOpps().length}</div>
            <div class="stat-label">Publicaciones</div>
          </div>
        </div>` : `
        <div class="stat-card">
          <div class="stat-icon" style="background:linear-gradient(135deg,#F59E0B,#FCD34D)">⭐</div>
          <div class="stat-info">
            <div class="stat-value">${state.saved.length}</div>
            <div class="stat-label">Guardados</div>
          </div>
        </div>`}
      <div class="stat-card">
        <div class="stat-icon" style="background:linear-gradient(135deg,#EF4444,#FB923C)">🔔</div>
        <div class="stat-info">
          <div class="stat-value">${state.alerts.length}</div>
          <div class="stat-label">Alertas activas</div>
        </div>
      </div>
    </div>

    <!-- Detalle -->
    <div class="profile-section">
      <div class="modal-section-title">Información de la cuenta</div>
      <div class="profile-detail-list">
        <div class="profile-detail-item">
          <span class="profile-detail-label">Nombre completo</span>
          <span class="profile-detail-value">${user.name}</span>
        </div>
        <div class="profile-detail-item">
          <span class="profile-detail-label">Correo electrónico</span>
          <span class="profile-detail-value">${user.email}</span>
        </div>
        <div class="profile-detail-item">
          <span class="profile-detail-label">Teléfono</span>
          <span class="profile-detail-value">${user.phone}</span>
        </div>
        ${isAdmin && user.orgName ? `
        <div class="profile-detail-item">
          <span class="profile-detail-label">Organización</span>
          <span class="profile-detail-value">${user.orgName}</span>
        </div>` : ''}
        <div class="profile-detail-item">
          <span class="profile-detail-label">Rol</span>
          <span class="profile-detail-value">${isAdmin ? 'Administrador' : 'Aspirante'}</span>
        </div>
        <div class="profile-detail-item">
          <span class="profile-detail-label">Miembro desde</span>
          <span class="profile-detail-value">${formatDate(user.createdAt)}</span>
        </div>
      </div>
    </div>

    <!-- Acciones rápidas -->
    <div class="profile-section" style="margin-top:20px">
      <div class="modal-section-title">Accesos rápidos</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${isAdmin ? `
          <button class="profile-action-btn" onclick="navigate('publish')">
            <span>✚</span> Publicar nueva convocatoria
          </button>
          <button class="profile-action-btn" onclick="navigate('admin-panel')">
            <span>📊</span> Ver mis publicaciones
          </button>` : `
          <button class="profile-action-btn" onclick="navigate('saved')">
            <span>⭐</span> Ver mis guardados
          </button>
          <button class="profile-action-btn" onclick="navigate('alerts')">
            <span>🔔</span> Gestionar alertas
          </button>`}
      </div>
    </div>

    <div style="margin-top:24px">
      <button onclick="authLogout()"
        style="width:100%;padding:13px;border-radius:var(--r-sm);border:1.5px solid var(--red);
               color:var(--red);font-size:.875rem;font-weight:700;background:transparent;cursor:pointer;
               transition:all var(--ease)"
        onmouseover="this.style.background='var(--red)';this.style.color='white'"
        onmouseout="this.style.background='transparent';this.style.color='var(--red)'">
        🚪 Cerrar sesión
      </button>
    </div>`;
}

// ═══════════════════════════════════════════════
//  VIEW: ADMIN PANEL
// ═══════════════════════════════════════════════
function renderAdminPanel() {
  const user    = getCurrentUser();
  const myOpps  = getMyOpps();
  const pending = countPending();

  return `
    <div class="admin-header-card">
      <div class="admin-badge-top">🏢 Panel de Administrador</div>
      <h2>${user.orgName || user.name}</h2>
      <p>${myOpps.length} publicación${myOpps.length!==1?'es':''} · ${getAdminApplications().length} postulación${getAdminApplications().length!==1?'es':''} recibida${getAdminApplications().length!==1?'s':''}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;position:relative">
        <button class="btn btn-primary" onclick="navigate('publish')">✚ Publicar nueva convocatoria</button>
      </div>
    </div>

    <!-- ── POSTULACIONES RECIBIDAS ── -->
    <div class="section-header">
      <span class="section-title">
        📬 Postulaciones recibidas
        ${pending > 0 ? `<span class="pending-badge">${pending} pendiente${pending!==1?'s':''}</span>` : ''}
      </span>
    </div>
    <div style="margin-bottom:28px">${renderReceivedApplications()}</div>

    <!-- ── MIS PUBLICACIONES ── -->
    <div class="section-header">
      <span class="section-title">📋 Mis publicaciones</span>
    </div>
    ${myOpps.length===0
      ? `<div class="empty-state">
          <div class="empty-icon">📋</div>
          <h3>Aún no has publicado nada</h3>
          <p>Publica tu primera convocatoria y llega a miles de jóvenes.</p>
          <button class="btn btn-blue" style="margin-top:16px" onclick="navigate('publish')">✚ Publicar</button>
        </div>`
      : `<div style="display:flex;flex-direction:column;gap:10px">
          ${myOpps.map(opp => {
            const cat   = getCategoryInfo(opp.category);
            const days  = daysUntil(opp.deadline);
            const count = getApplications().filter(a => String(a.opportunityId) === String(opp.id)).length;
            return `
              <div class="admin-opp-card">
                <div class="admin-opp-info">
                  <div class="admin-opp-title">${opp.title}</div>
                  <div class="admin-opp-meta">
                    <span class="tag cat-${opp.category}" style="margin-right:6px">${cat.icon} ${cat.label}</span>
                    ${opp.territory} · Cierre: ${formatDate(opp.deadline)}
                    ${days<0 ? '<span style="color:var(--red);font-weight:700"> · Cerrada</span>' :
                      days<=7 ? `<span style="color:var(--red);font-weight:700"> · ${days}d</span>` : ''}
                    ${count > 0 ? `<span style="color:var(--primary);font-weight:700"> · 👥 ${count} postulación${count!==1?'es':''}</span>` : ''}
                  </div>
                </div>
                <div class="admin-opp-actions">
                  <button class="btn btn-outline btn-sm" onclick="openModal('opportunity','${opp.id}')">Ver</button>
                  <button class="admin-delete-btn" onclick="confirmDeleteOpp('${opp.id}')">Eliminar</button>
                </div>
              </div>`;
          }).join('')}
        </div>`}`;
}

// ═══════════════════════════════════════════════
//  VIEW: PUBLISH — WIZARD 2 PASOS
// ═══════════════════════════════════════════════

// Configuración de cada tipo de convocatoria
const PUB_TYPES = {
  empleabilidad: {
    label: 'Empleo',
    icon:  '💼',
    desc:  'Vacantes, pasantías, contratos, prácticas profesionales',
    color: '#0EA5E9',
    typeOptions: ['Pasantía','Práctica profesional','Tiempo completo','Medio tiempo','Prestación de servicios','Contrato a término fijo'],
    extraFields: `
      <div>
        <label class="publish-label">Modalidad de trabajo</label>
        <select class="publish-select" id="pub-modality">
          <option value="Presencial">Presencial</option>
          <option value="Remoto">Remoto</option>
          <option value="Híbrido">Híbrido</option>
        </select>
      </div>
      <div>
        <label class="publish-label">Salario o apoyo económico</label>
        <input class="publish-input" type="text" id="pub-stipend"
          placeholder="Ej: $1.200.000/mes, SMMLV, Sin remuneración...">
      </div>`,
    reqPlaceholder: '18-28 años\nResidencia en Cartagena\nEstudiante o egresado de...',
    benPlaceholder: 'Salario + prestaciones sociales\nBono de transporte\nCapacitación continua',
    descPlaceholder: 'Describe el cargo, las responsabilidades del día a día y el equipo de trabajo...'
  },
  emprendimiento: {
    label: 'Emprendimiento',
    icon:  '🚀',
    desc:  'Capital semilla, bootcamps, retos de innovación, mentorías',
    color: '#EF4444',
    typeOptions: ['Capital semilla','Bootcamp','Mentoría','Reto de innovación','Aceleradora','Rueda de negocios'],
    extraFields: `
      <div>
        <label class="publish-label">Monto del apoyo / capital semilla</label>
        <input class="publish-input" type="text" id="pub-stipend"
          placeholder="Ej: Hasta $8.000.000, Premio en especie...">
      </div>
      <div>
        <label class="publish-label">Participantes por equipo</label>
        <input class="publish-input" type="text" id="pub-team-size"
          placeholder="Ej: Individual, 2-5 personas, máx. 6 personas">
      </div>`,
    reqPlaceholder: '18-30 años\nTener una idea o emprendimiento activo\nResidencia en Cartagena o Bolívar',
    benPlaceholder: 'Capital semilla\nMentoría especializada\nConexión con inversores\nRed de emprendedores',
    descPlaceholder: 'Explica en qué consiste el programa, qué metodología usarás y qué lograrán los participantes...'
  },
  convocatoria: {
    label: 'Convocatoria',
    icon:  '📢',
    desc:  'Becas, intercambios, fondos, premios, programas de liderazgo',
    color: '#8B5CF6',
    typeOptions: ['Beca académica','Beca internacional','Intercambio','Fondo de financiación','Premio','Programa de liderazgo'],
    extraFields: `
      <div>
        <label class="publish-label">Beneficio económico / cobertura</label>
        <input class="publish-input" type="text" id="pub-stipend"
          placeholder="Ej: Beca completa, Hasta $5.000.000, 70% del costo...">
      </div>
      <div>
        <label class="publish-label">Entidad que financia / avalúa</label>
        <input class="publish-input" type="text" id="pub-funder"
          placeholder="Ej: OEI, Ministerio de Educación, ICETEX...">
      </div>`,
    reqPlaceholder: '18-30 años\nDemostrar liderazgo comunitario\nCarta de organización avalada\nSISBEN A o B (si aplica)',
    benPlaceholder: 'Beca 100% financiada\nRed nacional e internacional\nCertificación oficial\nMentoría posterior',
    descPlaceholder: 'Describe el programa, los objetivos de la convocatoria y el impacto esperado en los beneficiarios...'
  },
  formacion: {
    label: 'Formación',
    icon:  '📚',
    desc:  'Talleres, cursos, diplomados, escuelas de liderazgo, capacitaciones',
    color: '#D97706',
    typeOptions: ['Taller','Curso','Diplomado','Semillero','Escuela de formación','Webinar','Bootcamp formativo'],
    extraFields: `
      <div>
        <label class="publish-label">Modalidad</label>
        <select class="publish-select" id="pub-modality">
          <option value="Presencial">Presencial</option>
          <option value="Virtual">Virtual</option>
          <option value="Híbrido">Híbrido</option>
        </select>
      </div>
      <div>
        <label class="publish-label">Costo de participación</label>
        <input class="publish-input" type="text" id="pub-stipend"
          placeholder="Ej: Gratuito, $50.000, Beca disponible...">
      </div>`,
    reqPlaceholder: '15-30 años\nBachiller o más\nComprometerse con la asistencia\nSin requisitos previos',
    benPlaceholder: 'Certificado de participación\nMateriales incluidos\nAcceso a red de egresados\nGratuito',
    descPlaceholder: 'Describe los temas del programa, la metodología de enseñanza y qué habilidades desarrollarán...'
  }
};

function renderPublishForm() {
  if (_pubStep === 1) return _renderPublishStep1();
  return _renderPublishStep2();
}

function _renderPublishStep1() {
  return `
    <div class="page-header">
      <div class="page-title">Publicar convocatoria</div>
      <div class="page-subtitle">Paso 1 de 2 — Elige el tipo de convocatoria que quieres publicar</div>
    </div>

    <div class="pub-type-grid">
      ${Object.entries(PUB_TYPES).map(([key, cfg]) => `
        <button class="pub-type-card" onclick="selectPubCat('${key}')"
          style="--pub-color:${cfg.color}">
          <div class="pub-type-icon">${cfg.icon}</div>
          <div class="pub-type-label">${cfg.label}</div>
          <div class="pub-type-desc">${cfg.desc}</div>
          <div class="pub-type-arrow">→</div>
        </button>`).join('')}
    </div>

    <div class="info-banner" style="margin-top:20px">
      <span class="info-icon">💡</span>
      <p>Tu convocatoria aparecerá inmediatamente en el explorador y en los resultados de búsqueda para todos los jóvenes registrados.</p>
    </div>`;
}

function selectPubCat(cat) {
  _pubCat  = cat;
  _pubStep = 2;
  renderMainContent();
  window.scrollTo(0,0);
}

function _renderPublishStep2() {
  const cfg = PUB_TYPES[_pubCat];
  if (!cfg) { _pubStep = 1; return _renderPublishStep1(); }

  return `
    <div class="page-header">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">
        <button class="btn btn-outline btn-sm" onclick="_pubStep=1;renderMainContent()">← Volver</button>
        <span class="tag cat-${_pubCat}" style="font-size:.8rem;padding:5px 12px">
          ${cfg.icon} ${cfg.label}
        </span>
      </div>
      <div class="page-title">Detalle de la convocatoria</div>
      <div class="page-subtitle">Paso 2 de 2 — Completa la información. Los campos con * son obligatorios.</div>
    </div>

    <div class="publish-form-wrapper">
      <form onsubmit="handlePublishSubmit(event)" novalidate>
        <div class="publish-grid">

          <div class="full-col">
            <label class="publish-label">Título de la convocatoria *</label>
            <input class="publish-input" type="text" id="pub-title" required
              placeholder="Ej: ${cfg.label} — nombre descriptivo y atractivo">
          </div>

          <div>
            <label class="publish-label">Tipo específico *</label>
            <select class="publish-select" id="pub-type" required>
              <option value="">Seleccionar...</option>
              ${cfg.typeOptions.map(t=>`<option value="${t}">${t}</option>`).join('')}
            </select>
          </div>

          <div>
            <label class="publish-label">Territorio *</label>
            <select class="publish-select" id="pub-territory" required>
              <option value="">Seleccionar...</option>
              ${DATA.territories.filter(t=>t!=='Todos los territorios').map(t=>`<option value="${t}">${t}</option>`).join('')}
              <option value="Todos los territorios">Todos los territorios</option>
            </select>
          </div>

          <div>
            <label class="publish-label">Fecha de cierre *</label>
            <input class="publish-input" type="date" id="pub-deadline" required
              min="${new Date().toISOString().split('T')[0]}">
          </div>

          <div>
            <label class="publish-label">Duración del programa</label>
            <input class="publish-input" type="text" id="pub-duration"
              placeholder="Ej: 3 meses, 8 semanas, 1 día...">
          </div>

          <!-- Campos específicos por categoría -->
          ${cfg.extraFields}

          <div class="full-col">
            <label class="publish-label">Descripción completa *</label>
            <textarea class="publish-textarea" id="pub-description" required rows="4"
              placeholder="${cfg.descPlaceholder}"></textarea>
          </div>

          <div>
            <label class="publish-label">Requisitos (uno por línea) *</label>
            <textarea class="publish-textarea" id="pub-requirements" required rows="4"
              placeholder="${cfg.reqPlaceholder}"></textarea>
          </div>

          <div>
            <label class="publish-label">Beneficios (uno por línea) *</label>
            <textarea class="publish-textarea" id="pub-benefits" required rows="4"
              placeholder="${cfg.benPlaceholder}"></textarea>
          </div>

          <div class="full-col">
            <label class="publish-label">Correo de contacto *</label>
            <input class="publish-input" type="email" id="pub-contact" required
              placeholder="convocatoria@tuorganizacion.org">
          </div>

          <div class="full-col">
            <label class="publish-checkbox-row">
              <input type="checkbox" id="pub-urgent">
              🔥 Marcar como urgente (se mostrará con prioridad y badge destacado)
            </label>
          </div>

        </div>

        <div id="pub-error" style="display:none;color:var(--red);font-size:.82rem;font-weight:600;
          padding:12px 16px;background:var(--red-light);border-radius:8px;margin-top:12px"></div>

        <div class="publish-form-actions">
          <button type="button" class="btn btn-outline" onclick="navigate('admin-panel')">Cancelar</button>
          <button type="submit" class="btn btn-blue" id="pub-submit-btn">
            ${cfg.icon} Publicar convocatoria de ${cfg.label.toLowerCase()}
          </button>
        </div>
      </form>
    </div>`;
}

function handlePublishSubmit(e) {
  e.preventDefault();
  const errBox = document.getElementById('pub-error');
  errBox.style.display = 'none';
  const g = id => (document.getElementById(id)?.value||'').trim();

  const title       = g('pub-title');
  const type        = g('pub-type');
  const territory   = g('pub-territory');
  const deadline    = g('pub-deadline');
  const duration    = g('pub-duration') || 'A definir';
  const stipend     = g('pub-stipend') || 'A definir';
  const description = g('pub-description');
  const reqRaw      = g('pub-requirements');
  const benRaw      = g('pub-benefits');
  const contact     = g('pub-contact');
  const urgent      = document.getElementById('pub-urgent')?.checked || false;

  if (!title||!type||!territory||!deadline||!description||!reqRaw||!benRaw||!contact) {
    errBox.textContent = 'Por favor completa todos los campos obligatorios (*).';
    errBox.style.display = 'block';
    errBox.scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }

  const user = getCurrentUser();
  const btn  = document.getElementById('pub-submit-btn');
  btn.textContent = 'Publicando...'; btn.disabled = true;

  setTimeout(() => {
    saveUserOpp({
      id:           Date.now(),
      category:     _pubCat,
      title, type, territory, duration, stipend, description,
      organization: user.orgName || user.name,
      orgId:        null,
      deadline,
      postedDate:   new Date().toISOString().split('T')[0],
      requirements: reqRaw.split('\n').map(s=>s.trim()).filter(Boolean),
      benefits:     benRaw.split('\n').map(s=>s.trim()).filter(Boolean),
      contact,  urgent,
      featured: false, tags: [],
      createdBy: user.id
    });
    showToast(`✓ Convocatoria de ${PUB_TYPES[_pubCat]?.label||''} publicada`);
    navigate('admin-panel');
  }, 400);
}

function confirmDeleteOpp(id) {
  if (!confirm('¿Eliminar esta publicación? No se puede deshacer.')) return;
  deleteUserOpp(id);
  showToast('Publicación eliminada');
  renderApp();
}

// ═══════════════════════════════════════════════
//  APPLICATIONS — POSTULACIONES
// ═══════════════════════════════════════════════
const APPS_KEY = 'cj_applications';

function getApplications()   { return JSON.parse(localStorage.getItem(APPS_KEY) || '[]'); }
function saveApplications(a) { localStorage.setItem(APPS_KEY, JSON.stringify(a)); }

function getMyApplications() {
  const u = getCurrentUser();
  return u ? getApplications().filter(a => a.applicantId === u.id) : [];
}
function getAdminApplications() {
  const myIds = getMyOpps().map(o => String(o.id));
  return getApplications().filter(a => myIds.includes(String(a.opportunityId)));
}
function countPending() { return getAdminApplications().filter(a => a.status === 'pending').length; }

function getAdminEmailForOpp(opp) {
  if (opp.createdBy) {
    const u = getUsers().find(u => u.id === opp.createdBy);
    return u?.email || opp.contact;
  }
  return getOrg(opp.orgId)?.contact || opp.contact;
}

// ── Formulario de postulación (reemplaza cuerpo del modal) ───
function showPostulationForm(oppId) {
  const user = getCurrentUser();
  const opp  = getAllOpportunities().find(o => String(o.id) === String(oppId));
  if (!opp) return;

  const existing = getApplications().find(
    a => a.applicantId === user.id && String(a.opportunityId) === String(oppId)
  );
  const cat  = getCategoryInfo(opp.category);
  const body = document.getElementById('modal-body');

  if (existing) {
    // Ya aplicó — mostrar estado
    const statusCfg = {
      pending:  { icon:'⏳', label:'Postulación en revisión',           bg:'var(--amber-light)',  color:'var(--amber)' },
      accepted: { icon:'✅', label:'¡Tu postulación fue aceptada!',     bg:'var(--green-light)',  color:'var(--green)' },
      rejected: { icon:'❌', label:'Tu postulación no fue seleccionada', bg:'var(--red-light)',    color:'var(--red)'   },
    };
    const s = statusCfg[existing.status];
    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
        <button class="btn btn-outline btn-sm" onclick="openModal('opportunity','${oppId}')">← Volver</button>
        <span class="modal-cat-badge tag cat-${opp.category}">${cat.icon} ${cat.label}</span>
      </div>
      <div class="modal-title" style="font-size:1rem">${opp.title}</div>
      <div class="modal-org" style="margin-bottom:18px">${opp.organization}</div>
      <div style="background:${s.bg};border-radius:14px;padding:24px;text-align:center">
        <div style="font-size:2rem;margin-bottom:8px">${s.icon}</div>
        <div style="font-weight:800;font-size:.95rem;color:${s.color};margin-bottom:4px">${s.label}</div>
        <div style="font-size:.75rem;color:var(--text-secondary)">
          Aplicaste el ${formatDate(existing.appliedAt.split('T')[0])}
        </div>
        ${existing.adminNote
          ? `<div style="margin-top:12px;font-size:.82rem;font-style:italic;color:var(--text-secondary);
              background:rgba(255,255,255,.6);border-radius:8px;padding:10px">
              💬 "${existing.adminNote}"
            </div>` : ''}
      </div>`;
    document.getElementById('modal').classList.add('open');
    return;
  }

  // Primera postulación
  body.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px">
      <button class="btn btn-outline btn-sm" onclick="openModal('opportunity','${oppId}')">← Volver</button>
      <span class="modal-cat-badge tag cat-${opp.category}">${cat.icon} ${cat.label}</span>
    </div>
    <div class="modal-title" style="font-size:1rem">Postularte a esta oportunidad</div>
    <div class="modal-org" style="margin-bottom:18px">${opp.title} · ${opp.organization}</div>

    <div class="modal-section">
      <div class="modal-section-title">Tus datos de contacto</div>
      <div class="modal-info-grid">
        <div class="modal-info-item">
          <div class="info-label">Nombre</div>
          <div class="info-value">${user.name}</div>
        </div>
        <div class="modal-info-item">
          <div class="info-label">Teléfono</div>
          <div class="info-value">${user.phone}</div>
        </div>
        <div class="modal-info-item" style="grid-column:1/-1">
          <div class="info-label">Correo electrónico</div>
          <div class="info-value">${user.email}</div>
        </div>
      </div>
    </div>

    <div class="modal-section">
      <div class="modal-section-title">
        Mensaje para la organización
        <span style="font-weight:400;text-transform:none;font-size:.75rem"> — opcional</span>
      </div>
      <textarea id="app-message" class="publish-textarea" rows="3"
        placeholder="Cuéntales tu motivación, experiencia relevante o por qué eres el candidato ideal..."></textarea>
    </div>

    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-blue" id="submit-app-btn" onclick="submitApplication('${oppId}')">
        📩 Enviar postulación
      </button>
    </div>`;

  document.getElementById('modal').classList.add('open');
}

async function submitApplication(oppId) {
  const user = getCurrentUser();
  const opp  = getAllOpportunities().find(o => String(o.id) === String(oppId));
  if (!opp) return;

  const btn     = document.getElementById('submit-app-btn');
  const message = document.getElementById('app-message')?.value?.trim() || '';
  if (btn) { btn.textContent = 'Enviando...'; btn.disabled = true; }

  const app = {
    id:                  'app_' + Date.now(),
    opportunityId:       String(opp.id),
    opportunityTitle:    opp.title,
    opportunityOrg:      opp.organization,
    opportunityCategory: opp.category,
    applicantId:         user.id,
    applicantName:       user.name,
    applicantEmail:      user.email,
    applicantPhone:      user.phone,
    message,
    appliedAt:           new Date().toISOString(),
    status:              'pending',
    adminNote:           '',
    createdBy:           opp.createdBy || null
  };

  const apps = getApplications();
  apps.push(app);
  saveApplications(apps);

  // Email al responsable de la convocatoria
  const adminEmail = getAdminEmailForOpp(opp);
  if (adminEmail) sendAppEmail({ type: 'new_application', app, opp, to: adminEmail });

  // Email de confirmación al aspirante
  sendAppEmail({ type: 'application_sent', app, opp, to: user.email });

  setTimeout(() => {
    closeModal();
    showToast('✓ ¡Postulación enviada! Recibirás respuesta por correo.');
    updateTopnav(getCurrentUser());
  }, 500);
}

// ── Modal de revisión (admin) ─────────────────────────────────
function openReviewModal(appId, suggested) {
  const app  = getApplications().find(a => a.id === appId);
  if (!app) return;

  const isAccept = suggested === 'accepted';
  const body     = document.getElementById('modal-body');

  body.innerHTML = `
    <div class="modal-title" style="font-size:1rem">
      ${isAccept ? '✅ Aceptar postulación' : '❌ Rechazar postulación'}
    </div>
    <div class="modal-org" style="margin-bottom:16px">${app.opportunityTitle}</div>

    <div class="modal-info-grid" style="margin-bottom:18px">
      <div class="modal-info-item">
        <div class="info-label">Aspirante</div>
        <div class="info-value">${app.applicantName}</div>
      </div>
      <div class="modal-info-item">
        <div class="info-label">Teléfono</div>
        <div class="info-value">${app.applicantPhone}</div>
      </div>
      <div class="modal-info-item" style="grid-column:1/-1">
        <div class="info-label">Correo</div>
        <div class="info-value">${app.applicantEmail}</div>
      </div>
    </div>

    ${app.message ? `
      <div class="modal-section">
        <div class="modal-section-title">Mensaje del aspirante</div>
        <div class="modal-desc" style="font-style:italic">"${app.message}"</div>
      </div>` : ''}

    <div class="modal-section">
      <div class="modal-section-title">
        ${isAccept ? 'Mensaje de bienvenida' : 'Razón del rechazo'}
        <span style="font-weight:400;text-transform:none;font-size:.75rem"> — opcional</span>
      </div>
      <textarea id="review-note" class="publish-textarea" rows="3"
        placeholder="${isAccept
          ? 'Ej: ¡Bienvenido/a! Te contactaremos esta semana para los siguientes pasos...'
          : 'Ej: En esta ocasión buscamos un perfil con más experiencia en...'}"></textarea>
    </div>

    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal()">Cancelar</button>
      <button class="btn" id="confirm-review-btn"
        style="background:${isAccept ? 'var(--grad-primary)' : 'var(--red)'};color:white;box-shadow:${isAccept ? 'var(--shadow-col)' : '0 4px 12px rgba(239,68,68,.35)'}"
        onclick="confirmReview('${appId}','${suggested}')">
        ${isAccept ? '✅ Confirmar aceptación' : '❌ Confirmar rechazo'}
      </button>
    </div>`;

  document.getElementById('modal').classList.add('open');
}

function confirmReview(appId, status) {
  const note = document.getElementById('review-note')?.value?.trim() || '';
  const btn  = document.getElementById('confirm-review-btn');
  if (btn) { btn.textContent = 'Guardando...'; btn.disabled = true; }

  const apps = getApplications();
  const app  = apps.find(a => a.id === appId);
  if (!app) return;

  app.status     = status;
  app.adminNote  = note;
  app.reviewedAt = new Date().toISOString();
  saveApplications(apps);

  // Email al aspirante
  sendAppEmail({ type: 'status_update', app, status, note, to: app.applicantEmail });

  setTimeout(() => {
    closeModal();
    const msg = status === 'accepted'
      ? '✅ Aceptada — el aspirante fue notificado por correo'
      : '❌ Rechazada — el aspirante fue notificado por correo';
    showToast(msg);
    updateTopnav(getCurrentUser());
    renderApp();
  }, 400);
}

// ── Vista: Mis postulaciones (aspirante) ─────────────────────
function renderMyApplications() {
  const apps = getMyApplications().sort((a,b) => new Date(b.appliedAt) - new Date(a.appliedAt));
  const withResponse = apps.filter(a => a.status !== 'pending').length;

  return `
    <div class="page-header">
      <div class="page-title">Mis postulaciones</div>
      <div class="page-subtitle">
        ${apps.length} postulación${apps.length!==1?'es':''} enviada${apps.length!==1?'s':''}
        ${withResponse > 0
          ? ` · <span style="color:var(--green);font-weight:700">${withResponse} con respuesta</span>`
          : ''}
      </div>
    </div>

    ${apps.length === 0 ? `
      <div class="empty-state">
        <div class="empty-icon">📩</div>
        <h3>Aún no te has postulado</h3>
        <p>Explora las oportunidades y presiona <strong>"Postularme"</strong> para aplicar.</p>
        <button class="btn btn-blue" style="margin-top:16px" onclick="navigate('explore')">
          🔍 Explorar oportunidades
        </button>
      </div>` : `
    <div style="display:flex;flex-direction:column;gap:12px">
      ${apps.map(app => {
        const statusMap = {
          pending:  { icon:'⏳', label:'En revisión',    cls:'pending'  },
          accepted: { icon:'✅', label:'Aceptada',       cls:'accepted' },
          rejected: { icon:'❌', label:'No seleccionada',cls:'rejected' },
        };
        const s = statusMap[app.status];
        return `
          <div class="app-card app-${s.cls}">
            <div class="app-card-head">
              <span class="app-status-badge status-${s.cls}">${s.icon} ${s.label}</span>
              <span class="app-date">${formatDate(app.appliedAt.split('T')[0])}</span>
            </div>
            <div class="app-opp-title">${app.opportunityTitle}</div>
            <div class="app-opp-org">📍 ${app.opportunityOrg}</div>
            ${app.message ? `<div class="app-my-message">"${app.message}"</div>` : ''}
            ${app.adminNote ? `
              <div class="app-admin-note">
                <strong>Respuesta:</strong> "${app.adminNote}"
              </div>` : ''}
          </div>`;
      }).join('')}
    </div>`}`;
}

// ── Vista: Postulaciones recibidas (admin) ───────────────────
function renderReceivedApplications() {
  const apps = getAdminApplications().sort((a,b) => new Date(b.appliedAt) - new Date(a.appliedAt));
  const pending = apps.filter(a => a.status === 'pending').length;

  if (apps.length === 0) return `
    <div class="empty-state" style="padding:32px">
      <div class="empty-icon">📬</div>
      <h3>Sin postulaciones aún</h3>
      <p>Cuando alguien se postule a tus convocatorias, aparecerá aquí.</p>
    </div>`;

  // Agrupar por oportunidad
  const byOpp = {};
  apps.forEach(a => {
    if (!byOpp[a.opportunityId]) byOpp[a.opportunityId] = { title: a.opportunityTitle, apps: [] };
    byOpp[a.opportunityId].apps.push(a);
  });

  return Object.values(byOpp).map(group => `
    <div class="app-group">
      <div class="app-group-header">
        <span>${group.title}</span>
        <span class="app-group-badge">${group.apps.length} postulación${group.apps.length!==1?'es':''}</span>
      </div>
      ${group.apps.map(app => `
        <div class="applicant-card">
          <div class="applicant-avatar">${app.applicantName.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}</div>
          <div class="applicant-info">
            <div class="applicant-name">${app.applicantName}</div>
            <div class="applicant-contact">📧 ${app.applicantEmail} · 📞 ${app.applicantPhone}</div>
            ${app.message ? `<div class="applicant-message">"${app.message}"</div>` : ''}
          </div>
          <div class="applicant-actions">
            ${app.status === 'pending' ? `
              <button class="applicant-btn accept" onclick="openReviewModal('${app.id}','accepted')">✓ Aceptar</button>
              <button class="applicant-btn reject" onclick="openReviewModal('${app.id}','rejected')">✗ Rechazar</button>
            ` : `
              <span class="app-status-badge status-${app.status}">
                ${app.status==='accepted'?'✅ Aceptado':'❌ Rechazado'}
              </span>
            `}
          </div>
        </div>`).join('')}
    </div>`).join('');
}

async function sendAppEmail(data) {
  try {
    await fetch('/api/send-application-email', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(data)
    });
  } catch (e) { console.warn('📧 Email no enviado:', e.message); }
}

// ═══════════════════════════════════════════════
//  ALERT ACTIONS
// ═══════════════════════════════════════════════
function toggleAlertCat(catId, el) {
  const idx = state.alertForm.categories.indexOf(catId);
  if (idx > -1) { state.alertForm.categories.splice(idx,1); el.classList.remove('checked'); }
  else          { state.alertForm.categories.push(catId);   el.classList.add('checked'); }
}
function createAlert() {
  if (!state.alertForm.email)                  { showToast('Ingresa tu correo'); return; }
  if (state.alertForm.categories.length === 0) { showToast('Selecciona al menos una categoría'); return; }
  state.alerts.push({...state.alertForm, categories:[...state.alertForm.categories]});
  localStorage.setItem('cj_alerts', JSON.stringify(state.alerts));
  state.alertForm = {categories:[], territory:'', email:state.alertForm.email};
  renderApp();
  showToast('✓ ¡Alerta activada!');
}
function deleteAlert(idx) {
  state.alerts.splice(idx,1);
  localStorage.setItem('cj_alerts', JSON.stringify(state.alerts));
  renderApp();
  showToast('Alerta eliminada');
}

// ═══════════════════════════════════════════════
//  FILTER ACTIONS
// ═══════════════════════════════════════════════
function setCategory(cat) {
  state.activeCategory = cat;
  if (state.view !== 'explore') state.view = 'explore';
  renderApp();
}
function setFilter(key, value) { state.filters[key] = value; renderApp(); }
function clearFilters() {
  state.activeCategory = 'all'; state.filters = {territory:'', urgent:false}; state.search = '';
  const inp = document.querySelector('.topnav-search input');
  if (inp) inp.value = '';
  renderApp();
}

// ═══════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════
function openModal(type, id) {
  const overlay = document.getElementById('modal');
  const body    = document.getElementById('modal-body');
  const user    = getCurrentUser();

  if (type === 'opportunity') {
    const opp = getAllOpportunities().find(o => String(o.id) === String(id));
    if (!opp) return;
    const cat     = getCategoryInfo(opp.category);
    const orgInfo = getOrgForOpp(opp);
    const days    = daysUntil(opp.deadline);
    const isOwner = user?.role === 'admin' && opp.createdBy === user.id;

    body.innerHTML = `
      <span class="modal-cat-badge tag cat-${opp.category}">${cat.icon} ${cat.label}</span>
      ${opp.urgent?'<span class="tag urgent" style="margin-left:6px">🔥 Urgente</span>':''}
      <div class="modal-title">${opp.title}</div>
      <div class="modal-org">
        <span style="display:inline-flex;align-items:center;gap:6px">
          <span class="org-avatar" style="background:${orgInfo.color};width:22px;height:22px;border-radius:5px;font-size:.55rem">
            ${orgInfo.acronym}
          </span>
          ${opp.organization}
        </span> · ${opp.territory}
      </div>
      <div class="modal-info-grid">
        <div class="modal-info-item">
          <div class="info-label">Cierre</div>
          <div class="info-value" style="${days<=7&&days>=0?'color:var(--red)':''}">
            ${formatDate(opp.deadline)} · ${days>0?days+' días':days===0?'¡Hoy!':'Cerrado'}
          </div>
        </div>
        <div class="modal-info-item"><div class="info-label">Tipo</div><div class="info-value">${opp.type}</div></div>
        <div class="modal-info-item"><div class="info-label">Duración</div><div class="info-value">${opp.duration}</div></div>
        <div class="modal-info-item"><div class="info-label">Apoyo económico</div><div class="info-value">${opp.stipend}</div></div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Descripción</div>
        <div class="modal-desc">${opp.description}</div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Requisitos</div>
        <div class="modal-list">${opp.requirements.map(r=>`<div class="modal-list-item">${r}</div>`).join('')}</div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Beneficios</div>
        <div class="modal-list">${opp.benefits.map(b=>`<div class="modal-list-item">${b}</div>`).join('')}</div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Contacto</div>
        <div class="modal-desc">📧 ${opp.contact}</div>
      </div>
      <div class="modal-actions">
        ${isOwner
          ? `<button class="btn btn-outline" style="color:var(--red);border-color:var(--red)"
               onclick="closeModal();confirmDeleteOpp('${opp.id}')">🗑 Eliminar</button>`
          : `<button class="btn btn-blue"
               onclick="showPostulationForm('${opp.id}')">📩 Postularme</button>`}
        <button class="btn btn-outline save-btn ${isSaved(opp.id)?'saved':''}"
          data-id="${opp.id}" onclick="toggleSave('${opp.id}',event)">
          ${isSaved(opp.id)?'★ Guardado':'☆ Guardar'}
        </button>
      </div>`;
  }

  if (type === 'org') {
    const org = DATA.organizations.find(o => o.id === parseInt(id));
    if (!org) return;
    const orgOpps = getAllOpportunities().filter(o => o.orgId === parseInt(id)).length;
    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px">
        <div class="org-logo" style="background:${org.color};width:56px;height:56px;border-radius:14px;font-size:1rem">${org.acronym}</div>
        <div>
          <div class="modal-title" style="margin-bottom:3px">${org.name}</div>
          <div style="font-size:.8rem;color:var(--text-secondary)">
            ${org.type} ${org.verified?'<span class="verified-badge" style="margin-left:6px">✓ Verificada</span>':''}
          </div>
        </div>
      </div>
      <div class="modal-info-grid">
        <div class="modal-info-item"><div class="info-label">Territorio</div><div class="info-value">${org.territory}</div></div>
        <div class="modal-info-item"><div class="info-label">Oportunidades activas</div><div class="info-value">${orgOpps} publicadas</div></div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Sobre la organización</div>
        <div class="modal-desc">${org.description}</div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Áreas de trabajo</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${org.focus.map(f=>`<span class="focus-tag">${f}</span>`).join('')}</div>
      </div>
      <div class="modal-section">
        <div class="modal-section-title">Contacto</div>
        <div class="modal-list">
          ${org.contact ?`<div class="modal-list-item">📧 ${org.contact}</div>`:''}
          ${org.phone   ?`<div class="modal-list-item">📞 ${org.phone}</div>`  :''}
          ${org.address ?`<div class="modal-list-item">📍 ${org.address}</div>`:''}
          ${org.website ?`<div class="modal-list-item">🌐 ${org.website}</div>`:''}
        </div>
      </div>`;
  }

  if (type === 'space') {
    const sp = DATA.spaces.find(s => s.id === parseInt(id));
    if (!sp) return;
    body.innerHTML = `
      <div class="modal-title">${sp.name}</div>
      <div class="modal-org">📍 ${sp.address} · ${sp.territory}</div>
      <div class="modal-info-grid">
        <div class="modal-info-item"><div class="info-label">Tipo</div><div class="info-value">${sp.type}</div></div>
        <div class="modal-info-item"><div class="info-label">Capacidad</div><div class="info-value">${sp.capacity} personas</div></div>
        <div class="modal-info-item"><div class="info-label">Acceso</div><div class="info-value" style="${sp.free?'color:var(--green)':''}">${sp.free?'✓ Gratuito':'Con costo'}</div></div>
        <div class="modal-info-item"><div class="info-label">Reservas</div><div class="info-value">${sp.reservable?'✓ Disponible':'Sin reservas'}</div></div>
      </div>
      <div class="modal-section"><div class="modal-section-title">Horario</div><div class="modal-desc">🕐 ${sp.schedule}</div></div>
      <div class="modal-section">
        <div class="modal-section-title">Servicios</div>
        <div class="modal-list">${sp.services.map(s=>`<div class="modal-list-item">${s}</div>`).join('')}</div>
      </div>
      <div class="modal-actions">
        ${sp.reservable?`<button class="btn btn-blue" onclick="showToast('📧 ${sp.contact}');closeModal()">📅 Reservar</button>`:''}
        <button class="btn btn-outline" onclick="showToast('📍 Abriendo Google Maps...');closeModal()">🗺️ Cómo llegar</button>
      </div>`;
  }

  overlay.classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  state.modal = null;
}

// ═══════════════════════════════════════════════
//  SIDEBAR / DROPDOWN
// ═══════════════════════════════════════════════
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-overlay').classList.add('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('show');
}

let _dropdownOpen = false;
function toggleUserDropdown() {
  _dropdownOpen = !_dropdownOpen;
  document.getElementById('user-dropdown').style.display = _dropdownOpen ? 'block' : 'none';
}
document.addEventListener('click', e => {
  if (_dropdownOpen && !e.target.closest('#user-menu-btn') && !e.target.closest('#user-dropdown')) {
    _dropdownOpen = false;
    document.getElementById('user-dropdown').style.display = 'none';
  }
});

// ═══════════════════════════════════════════════
//  SEARCH HANDLER
// ═══════════════════════════════════════════════
function handleSearch(query) {
  state.search = query.trim();

  if (!state.search) {
    // Query vacía → volver al inicio y activar el item de nav correcto
    state.view = 'home';
    renderApp();
    document.querySelectorAll('.sidebar-nav-item, .bottom-nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.view === 'home');
    });
    return;
  }

  // Hay query → ir a vista de resultados globales
  state.view = 'search';
  renderMainContent();
  // Desactivar todos los items de nav (ninguna sección corresponde a "search")
  document.querySelectorAll('.sidebar-nav-item, .bottom-nav-item').forEach(el =>
    el.classList.remove('active'));
}

// ═══════════════════════════════════════════════
//  TOPNAV USER
// ═══════════════════════════════════════════════
function updateTopnav(user) {
  const isAdmin   = user.role === 'admin';
  const initials  = user.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const shortName = user.name.split(' ')[0];

  // ── Avatar btn (topnav) ──────────────────────
  document.getElementById('user-menu-btn').innerHTML = `
    <button class="user-avatar-btn" onclick="toggleUserDropdown()">
      <div class="user-avatar">${initials}</div>
      <span class="user-name-short">${shortName}</span>
      ${isAdmin ? '<span class="admin-chip">Admin</span>' : ''}
    </button>`;

  // ── Dropdown info ────────────────────────────
  document.getElementById('user-dropdown-info').innerHTML = `
    <div class="dd-name">${user.name}</div>
    <div class="dd-email">${user.email}</div>
    <div class="dd-role ${user.role}">
      ${isAdmin ? '🏢 Administrador' : '🙋 Aspirante'}
    </div>`;

  // ── Sidebar: sección Personal (ambos roles) ──
  const appsBadge = !isAdmin
    ? getMyApplications().filter(a => a.status !== 'pending').length
    : 0;
  const pendingBadge = isAdmin ? countPending() : 0;

  document.getElementById('personal-sidebar-section').innerHTML = `
    <p class="sidebar-section-title">Personal</p>
    ${!isAdmin ? `
    <button class="sidebar-nav-item" data-view="applications" onclick="navigate('applications')">
      <span class="nav-icon">📩</span> Mis postulaciones
      ${appsBadge > 0 ? `<span class="nav-badge">${appsBadge}</span>` : ''}
    </button>
    <button class="sidebar-nav-item" data-view="saved" onclick="navigate('saved')">
      <span class="nav-icon">⭐</span> Mis guardados
    </button>` : ''}
    <button class="sidebar-nav-item" data-view="alerts" onclick="navigate('alerts')">
      <span class="nav-icon">🔔</span> Mis alertas
    </button>
    <button class="sidebar-nav-item" data-view="profile" onclick="navigate('profile')">
      <span class="nav-icon">👤</span> Mi cuenta
    </button>`;

  // ── Sidebar: sección Admin (solo admins) ─────
  document.getElementById('admin-sidebar-section').innerHTML = isAdmin ? `
    <p class="sidebar-section-title">Administrador</p>
    <button class="sidebar-nav-item" data-view="admin-panel" onclick="navigate('admin-panel')">
      <span class="nav-icon">📊</span> Mi panel
    </button>
    <button class="sidebar-nav-item" data-view="publish" onclick="navigate('publish')">
      <span class="nav-icon">✚</span> Publicar convocatoria
    </button>` : '';

  // ── Botón cerrar sesión al fondo del sidebar ──
  document.getElementById('sidebar-logout').innerHTML = `
    <button class="sidebar-logout-btn" onclick="authLogout()">
      🚪 Cerrar sesión
    </button>`;

  // ── Bottom nav por rol ───────────────────────
  document.getElementById('bottom-nav').innerHTML = isAdmin ? `
    <button class="bottom-nav-item" data-view="home"        onclick="navigate('home')">
      <span class="nav-icon">🏠</span> Inicio
    </button>
    <button class="bottom-nav-item" data-view="explore"     onclick="navigate('explore')">
      <span class="nav-icon">🔍</span> Explorar
    </button>
    <button class="bottom-nav-item pub-nav-btn" data-view="publish" onclick="navigate('publish')">
      <span class="nav-icon">✚</span> Publicar
    </button>
    <button class="bottom-nav-item" data-view="admin-panel" onclick="navigate('admin-panel')" style="position:relative">
      <span class="nav-icon">📊</span> Panel
      ${pendingBadge > 0 ? `<span class="bottom-badge">${pendingBadge}</span>` : ''}
    </button>
    <button class="bottom-nav-item" data-view="profile"     onclick="navigate('profile')">
      <span class="nav-icon">👤</span> Cuenta
    </button>` : `
    <button class="bottom-nav-item" data-view="home"         onclick="navigate('home')">
      <span class="nav-icon">🏠</span> Inicio
    </button>
    <button class="bottom-nav-item" data-view="explore"      onclick="navigate('explore')">
      <span class="nav-icon">🔍</span> Explorar
    </button>
    <button class="bottom-nav-item" data-view="applications" onclick="navigate('applications')" style="position:relative">
      <span class="nav-icon">📩</span> Postulac.
      ${appsBadge > 0 ? `<span class="bottom-badge">${appsBadge}</span>` : ''}
    </button>
    <button class="bottom-nav-item" data-view="alerts"       onclick="navigate('alerts')">
      <span class="nav-icon">🔔</span> Alertas
    </button>
    <button class="bottom-nav-item" data-view="profile"      onclick="navigate('profile')">
      <span class="nav-icon">👤</span> Cuenta
    </button>`;
}

// ═══════════════════════════════════════════════
//  RENDER
// ═══════════════════════════════════════════════
function getViewContent() {
  const isAdmin = getCurrentUser()?.role === 'admin';

  // Vistas exclusivas de administrador — redirige aspirantes al inicio
  if (!isAdmin && (state.view === 'admin-panel' || state.view === 'publish')) {
    state.view = 'home';
  }
  // Vistas exclusivas de aspirante — redirige admins al panel
  if (isAdmin && (state.view === 'saved' || state.view === 'applications')) {
    state.view = 'admin-panel';
  }
  // applications solo para aspirantes
  if (!isAdmin && state.view === 'applications') {
    // ok — es para aspirantes
  }

  switch (state.view) {
    case 'home':          return renderHome();
    case 'search':        return renderGlobalSearch();
    case 'explore':       return renderExplore();
    case 'organizations': return renderOrganizations();
    case 'map':           return renderMap();
    case 'agenda':        return renderAgenda();
    case 'alerts':        return renderAlerts();
    case 'saved':         return renderSaved();
    case 'applications':  return renderMyApplications();
    case 'profile':       return renderProfile();
    case 'admin-panel':   return renderAdminPanel();
    case 'publish':       return renderPublishForm();
    default:              return renderHome();
  }
}

function renderMainContent() {
  document.getElementById('main-content').innerHTML = getViewContent();
  if (state.view === 'map') requestAnimationFrame(initLeafletMap);
}

function renderApp() {
  renderMainContent();
  document.querySelectorAll('.sidebar-nav-item, .bottom-nav-item').forEach(el =>
    el.classList.toggle('active', el.dataset.view === state.view));
}

// ═══════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════
function initApp() {
  const user = getCurrentUser();
  if (!user) return;
  updateTopnav(user);

  const searchInput = document.querySelector('.topnav-search input');
  if (searchInput && !searchInput._bound) {
    let timer;
    searchInput.addEventListener('input', e => {
      clearTimeout(timer);
      timer = setTimeout(() => handleSearch(e.target.value), 220);
    });
    searchInput._bound = true;
  }

  const modal = document.getElementById('modal');
  if (modal && !modal._bound) {
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    modal._bound = true;
  }

  state.view = 'home';
  renderApp();
}

// Bootstrap
(function() {
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', initAuth);
  else
    initAuth();
})();
