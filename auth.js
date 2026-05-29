// auth.js — Sistema de autenticación ConectaJoven Cartagena

// ── SEED USERS (cuentas demo precargadas) ────────────────────
const SEED_USERS = [
  {
    id: 'seed_admin_1',
    name: 'Fundación Mi Sangre',
    email: 'admin@misangre.org',
    password: 'admin123',
    phone: '3001234567',
    role: 'admin',
    orgName: 'Fundación Mi Sangre',
    createdAt: '2026-01-01'
  },
  {
    id: 'seed_joven_1',
    name: 'Carlos Ruiz González',
    email: 'carlos@email.com',
    password: 'joven123',
    phone: '3009876543',
    role: 'aspirante',
    orgName: '',
    createdAt: '2026-02-15'
  }
];

// ── STORAGE ──────────────────────────────────────────────────
const USERS_KEY   = 'cj_users';
const SESSION_KEY = 'cj_session';

function getUsers() {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) {
    localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    return [...SEED_USERS];
  }
  return JSON.parse(raw);
}
function saveUsers(u) { localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

function getCurrentUser() {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}
function setSession(user)  { localStorage.setItem(SESSION_KEY, JSON.stringify(user)); }
function clearSession()    { localStorage.removeItem(SESSION_KEY); }

// ── AUTH ACTIONS ─────────────────────────────────────────────
function authLogin(email, password) {
  const user = getUsers().find(
    u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password
  );
  if (!user) return { ok: false, field: 'password', error: 'Correo o contraseña incorrectos.' };
  setSession(user);
  return { ok: true, user };
}

function authRegister(data) {
  const users = getUsers();
  if (users.find(u => u.email.toLowerCase() === data.email.toLowerCase())) {
    return { ok: false, field: 'email', error: 'Ya existe una cuenta con ese correo electrónico.' };
  }
  const newUser = {
    id: 'u_' + Date.now(),
    name: data.name.trim(),
    email: data.email.trim().toLowerCase(),
    password: data.password,
    phone: data.phone.trim(),
    role: data.role,
    orgName: (data.orgName || '').trim(),
    createdAt: new Date().toISOString().split('T')[0]
  };
  users.push(newUser);
  saveUsers(users);
  setSession(newUser);
  return { ok: true, user: newUser };
}

function authLogout() {
  clearSession();
  _authTab = 'login';                                        // siempre volver al login
  if (typeof cleanupApp    === 'function') cleanupApp();     // cierra dropdown, destruye mapa
  if (typeof resetAppState === 'function') resetAppState();
  showAuthScreen();
}

// ── SCREEN CONTROL ───────────────────────────────────────────
function showAuthScreen() {
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-wrapper').style.display = 'none';
  renderAuthScreen('login');                                 // siempre login, nunca register
}

function hideAuthScreen() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-wrapper').style.display = 'block';
}

// ── STATE ────────────────────────────────────────────────────
let _authTab      = 'login';
let _selectedRole = 'aspirante';

// ── RENDER AUTH SCREEN ───────────────────────────────────────
function renderAuthScreen(tab) {
  _authTab = tab || 'login';
  _selectedRole = 'aspirante';

  document.getElementById('auth-screen').innerHTML = `
    <div class="auth-left">
      <div class="auth-brand">
        <svg width="42" height="42" viewBox="0 0 36 36" fill="none">
          <rect width="36" height="36" rx="10" fill="url(#alg1)"/>
          <circle cx="18" cy="10" r="3" fill="white"/>
          <circle cx="9"  cy="25" r="3" fill="rgba(255,255,255,.85)"/>
          <circle cx="27" cy="25" r="3" fill="rgba(255,255,255,.85)"/>
          <line x1="18" y1="10" x2="9"  y2="25" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="18" y1="10" x2="27" y2="25" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="9"  y1="25" x2="27" y2="25" stroke="rgba(255,255,255,.5)" stroke-width="1.5" stroke-linecap="round"/>
          <defs>
            <linearGradient id="alg1" x1="0" y1="0" x2="36" y2="36">
              <stop stop-color="#6366F1"/><stop offset="1" stop-color="#F97316"/>
            </linearGradient>
          </defs>
        </svg>
        <span>ConectaJoven</span>
      </div>

      <div class="auth-hero-text">
        <div class="auth-eyebrow">🌊 Cartagena · Colombia</div>
        <h2>El lugar donde<br>la juventud<br><em>conecta y actúa</em></h2>
        <p>Más de 245.000 jóvenes en Cartagena necesitan una plataforma que centralice sus oportunidades de participación, empleo y formación.</p>
      </div>

      <div class="auth-feature-pills">
        <div class="auth-pill">💼 21 oportunidades activas</div>
        <div class="auth-pill">🏢 8 organizaciones verificadas</div>
        <div class="auth-pill">📅 6 eventos próximos</div>
      </div>
    </div>

    <div class="auth-right">
      <div class="auth-card">
        <div class="auth-tabs">
          <button class="auth-tab ${_authTab === 'login'    ? 'active' : ''}" onclick="renderAuthScreen('login')">Iniciar sesión</button>
          <button class="auth-tab ${_authTab === 'register' ? 'active' : ''}" onclick="renderAuthScreen('register')">Registrarse</button>
        </div>
        <div id="auth-form-body">
          ${_authTab === 'login' ? _loginFormHTML() : _registerFormHTML()}
        </div>
      </div>
    </div>`;
}

// ── FORMULARIO LOGIN ─────────────────────────────────────────
function _loginFormHTML() {
  return `
    <form class="auth-form" onsubmit="handleLoginSubmit(event)" novalidate>
      <div class="form-field">
        <label class="field-label">Correo electrónico</label>
        <input class="auth-input" type="email" id="login-email"
          placeholder="tu@correo.com" autocomplete="email">
        <span class="field-error" id="err-login-email"></span>
      </div>

      <div class="form-field">
        <label class="field-label">Contraseña</label>
        <div class="input-with-toggle">
          <input class="auth-input" type="password" id="login-password"
            placeholder="Tu contraseña" autocomplete="current-password">
          <button type="button" class="toggle-pw" onclick="togglePw('login-password',this)" tabindex="-1">👁</button>
        </div>
        <span class="field-error" id="err-login-password"></span>
      </div>

      <button type="submit" class="auth-submit-btn" id="login-btn">
        Iniciar sesión
      </button>

      <p class="auth-switch-text">
        ¿No tienes cuenta?
        <button type="button" class="auth-switch-link" onclick="renderAuthScreen('register')">
          Regístrate gratis
        </button>
      </p>
    </form>`;
}

// ── FORMULARIO REGISTRO ──────────────────────────────────────
function _registerFormHTML() {
  return `
    <form class="auth-form" onsubmit="handleRegisterSubmit(event)" novalidate>

      <div class="form-field">
        <label class="field-label">¿Cómo usarás la plataforma?</label>
        <div class="role-selector">
          <div class="role-card ${_selectedRole === 'aspirante' ? 'selected' : ''}"
            onclick="selectRole('aspirante', this)">
            <div class="role-icon">🙋</div>
            <div class="role-label">Soy joven</div>
            <div class="role-desc">Busco oportunidades</div>
          </div>
          <div class="role-card ${_selectedRole === 'admin' ? 'selected' : ''}"
            onclick="selectRole('admin', this)">
            <div class="role-icon">🏢</div>
            <div class="role-label">Soy organización</div>
            <div class="role-desc">Publico actividades</div>
          </div>
        </div>
        <input type="hidden" id="reg-role" value="${_selectedRole}">
      </div>

      <div class="form-field">
        <label class="field-label">Nombre completo</label>
        <input class="auth-input" type="text" id="reg-name"
          placeholder="Tu nombre y apellidos" autocomplete="name">
        <span class="field-error" id="err-reg-name"></span>
      </div>

      <div class="form-field" id="org-name-field" style="display:${_selectedRole === 'admin' ? 'flex' : 'none'}">
        <label class="field-label">Nombre de la organización</label>
        <input class="auth-input" type="text" id="reg-orgname"
          placeholder="Ej: Fundación XYZ, Alcaldía de...">
        <span class="field-error" id="err-reg-orgname"></span>
      </div>

      <div class="form-row-auth">
        <div class="form-field">
          <label class="field-label">Número de teléfono</label>
          <input class="auth-input" type="tel" id="reg-phone"
            placeholder="300 123 4567" autocomplete="tel">
          <span class="field-error" id="err-reg-phone"></span>
        </div>
        <div class="form-field">
          <label class="field-label">Correo electrónico</label>
          <input class="auth-input" type="email" id="reg-email"
            placeholder="tu@correo.com" autocomplete="email">
          <span class="field-error" id="err-reg-email"></span>
        </div>
      </div>

      <div class="form-field">
        <label class="field-label">Contraseña</label>
        <div class="input-with-toggle">
          <input class="auth-input" type="password" id="reg-password"
            placeholder="Mínimo 6 caracteres" autocomplete="new-password">
          <button type="button" class="toggle-pw" onclick="togglePw('reg-password',this)" tabindex="-1">👁</button>
        </div>
        <span class="field-error" id="err-reg-password"></span>
      </div>

      <button type="submit" class="auth-submit-btn" id="reg-btn">
        Crear cuenta gratis
      </button>

      <p class="auth-switch-text">
        ¿Ya tienes cuenta?
        <button type="button" class="auth-switch-link" onclick="renderAuthScreen('login')">
          Inicia sesión
        </button>
      </p>
    </form>`;
}

// ── HANDLERS ─────────────────────────────────────────────────
function handleLoginSubmit(e) {
  e.preventDefault();
  clearAuthErrors();

  const email    = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  if (!email)    { showAuthError('err-login-email',    'Ingresa tu correo electrónico'); return; }
  if (!password) { showAuthError('err-login-password', 'Ingresa tu contraseña');          return; }

  const btn = document.getElementById('login-btn');
  btn.textContent = 'Verificando...';
  btn.disabled = true;

  setTimeout(() => {
    const res = authLogin(email, password);
    if (!res.ok) {
      showAuthError('err-login-' + res.field, res.error);
      btn.textContent = 'Iniciar sesión';
      btn.disabled = false;
      return;
    }
    hideAuthScreen();
    if (typeof initApp === 'function') initApp();
  }, 380);
}

function handleRegisterSubmit(e) {
  e.preventDefault();
  clearAuthErrors();

  const role    = document.getElementById('reg-role').value;
  const name    = document.getElementById('reg-name').value;
  const orgName = document.getElementById('reg-orgname')?.value || '';
  const phone   = document.getElementById('reg-phone').value;
  const email   = document.getElementById('reg-email').value;
  const password= document.getElementById('reg-password').value;

  let hasErr = false;
  const err = (id, msg) => { showAuthError(id, msg); hasErr = true; };

  if (!name.trim())   err('err-reg-name', 'Ingresa tu nombre completo');
  if (role === 'admin' && !orgName.trim()) err('err-reg-orgname', 'Ingresa el nombre de tu organización');
  if (!phone.trim() || phone.replace(/\D/g,'').length < 7) err('err-reg-phone', 'Número de teléfono inválido');
  if (!email.trim() || !email.includes('@'))               err('err-reg-email', 'Correo electrónico inválido');
  if (!password || password.length < 6)                    err('err-reg-password', 'Mínimo 6 caracteres');

  if (hasErr) return;

  const btn = document.getElementById('reg-btn');
  btn.textContent = 'Creando cuenta...';
  btn.disabled = true;

  setTimeout(async () => {
    const res = authRegister({ name, email, password, phone, role, orgName });
    if (!res.ok) {
      showAuthError('err-reg-' + (res.field || 'email'), res.error);
      btn.textContent = 'Crear cuenta gratis';
      btn.disabled = false;
      return;
    }

    // Enviar correo de bienvenida en background (no bloquea el login)
    sendWelcomeEmail({ name: res.user.name, email: res.user.email,
                       role: res.user.role, orgName: res.user.orgName });

    hideAuthScreen();
    if (typeof initApp === 'function') initApp();
  }, 380);
}

// ── EMAIL DE BIENVENIDA ───────────────────────────────────────
async function sendWelcomeEmail(userData) {
  try {
    const response = await fetch('/api/send-welcome-email', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(userData)
    });
    const data = await response.json();
    if (data.ok && !data.simulated) {
      console.log('📧 Correo de bienvenida enviado a', userData.email);
    } else if (data.simulated) {
      console.warn('📧 (simulado) Email no enviado — configura el .env con tus credenciales de Gmail');
    }
  } catch (err) {
    // No interrumpir el flujo si el email falla
    console.warn('📧 No se pudo enviar el correo:', err.message);
  }
}

// ── HELPERS ──────────────────────────────────────────────────
function selectRole(role, el) {
  _selectedRole = role;
  document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  document.getElementById('reg-role').value = role;
  const orgField = document.getElementById('org-name-field');
  if (orgField) orgField.style.display = role === 'admin' ? 'flex' : 'none';
}

function togglePw(id, btn) {
  const inp = document.getElementById(id);
  if (inp.type === 'password') { inp.type = 'text';     btn.textContent = '🙈'; }
  else                         { inp.type = 'password'; btn.textContent = '👁'; }
}

function fillDemo(email, password) {
  const e = document.getElementById('login-email');
  const p = document.getElementById('login-password');
  if (e) e.value = email;
  if (p) p.value = password;
}

function showAuthError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = 'block'; }
  // Also highlight the input
  const inputId = id.replace('err-', '').replace('login-', 'login-').replace('reg-', 'reg-');
  const inp = document.getElementById(inputId);
  if (inp) inp.classList.add('input-error');
}

function clearAuthErrors() {
  document.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; el.style.display = 'none'; });
  document.querySelectorAll('.auth-input').forEach(inp => inp.classList.remove('input-error'));
}

// ── INIT ─────────────────────────────────────────────────────
function initAuth() {
  const user = getCurrentUser();
  if (user) {
    hideAuthScreen();
  } else {
    showAuthScreen();
  }
}
