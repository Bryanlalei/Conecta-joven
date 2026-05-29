// server.js — ConectaJoven Cartagena
const http       = require('http');
const fs         = require('fs');
const path       = require('path');
const nodemailer = require('nodemailer');

// ── Cargar .env manualmente (sin dependencia extra) ──────────
function loadEnv() {
  try {
    fs.readFileSync(path.join(__dirname, '.env'), 'utf8')
      .split('\n')
      .forEach(line => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return;
        const idx = trimmed.indexOf('=');
        if (idx < 0) return;
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        if (key && val) process.env[key] = val;
      });
  } catch { /* .env no existe, no pasa nada */ }
}
loadEnv();

// ── Config ───────────────────────────────────────────────────
const PORT    = process.env.PORT || 3000;          // Render asigna PORT dinámico
const ROOT    = __dirname;
const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;

const MIME = {
  '.html':  'text/html; charset=utf-8',
  '.css':   'text/css',
  '.js':    'application/javascript',
  '.json':  'application/json',
  '.png':   'image/png',
  '.jpg':   'image/jpeg',
  '.jpeg':  'image/jpeg',
  '.svg':   'image/svg+xml',
  '.ico':   'image/x-icon',
  '.woff':  'font/woff',
  '.woff2': 'font/woff2',
  '.ttf':   'font/ttf',
  '.webp':  'image/webp',
};

// ── Email transporter ────────────────────────────────────────
const GMAIL_USER = process.env.GMAIL_USER || '';
const GMAIL_PASS = process.env.GMAIL_PASS || '';

let transporter = null;
if (GMAIL_USER && GMAIL_PASS &&
    GMAIL_USER !== 'tucorreo@gmail.com' &&
    GMAIL_PASS !== 'xxxx xxxx xxxx xxxx') {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_PASS }
  });
  console.log(`📧  Email listo → ${GMAIL_USER}`);
} else {
  console.warn('⚠️   Email no configurado — edita el archivo .env con tus credenciales de Gmail');
}

// ── Plantilla HTML del correo de bienvenida ──────────────────
function buildWelcomeEmail({ name, email, role, orgName }) {
  const isAdmin   = role === 'admin';
  const roleLabel = isAdmin ? 'Administrador / Organización' : 'Joven Aspirante';
  const roleIcon  = isAdmin ? '🏢' : '🙋';
  const roleColor = isAdmin ? '#F97316' : '#6366F1';
  const roleDesc  = isAdmin
    ? `Puedes publicar convocatorias de empleo, emprendimiento, formación y becas para jóvenes de Cartagena.`
    : `Puedes explorar oportunidades de empleo, becas, participación y formación adaptadas a tus intereses.`;
  const orgLine   = isAdmin && orgName
    ? `<tr><td style="padding:0 0 10px"><span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8">Organización</span><br><span style="font-size:.9rem;font-weight:700;color:#1E293B">${orgName}</span></td></tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Bienvenido a ConectaJoven</title>
</head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,sans-serif;-webkit-font-smoothing:antialiased">

  <div style="max-width:600px;margin:0 auto;padding:28px 16px 40px">

    <!-- HEADER HERO -->
    <div style="background:linear-gradient(135deg,#312E81 0%,#6D28D9 45%,#BE185D 100%);border-radius:24px;padding:44px 32px 36px;text-align:center;margin-bottom:14px;position:relative;overflow:hidden">

      <!-- Logo -->
      <div style="display:inline-flex;align-items:center;gap:10px;margin-bottom:24px">
        <div style="width:44px;height:44px;background:rgba(255,255,255,.15);border-radius:12px;display:inline-flex;align-items:center;justify-content:center;font-size:1.2rem;border:1px solid rgba(255,255,255,.25)">
          ⚡
        </div>
        <span style="font-size:1.25rem;font-weight:900;color:white;letter-spacing:-.03em">ConectaJoven</span>
      </div>

      <!-- Eyebrow -->
      <div style="display:inline-block;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-radius:50px;padding:5px 16px;font-size:.68rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.85);margin-bottom:16px">
        🌊 Cartagena · Colombia
      </div>

      <h1 style="color:white;font-size:1.7rem;font-weight:900;margin:0 0 10px;letter-spacing:-.03em;line-height:1.2">
        ¡Bienvenido/a,<br>
        <span style="background:linear-gradient(90deg,#FCD34D,#FB923C);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${name}!</span>
      </h1>
      <p style="color:rgba(255,255,255,.8);font-size:.875rem;margin:0;line-height:1.6">
        Tu cuenta fue creada exitosamente.<br>
        Ya formas parte de la red juvenil de Cartagena.
      </p>
    </div>

    <!-- MAIN CARD -->
    <div style="background:white;border-radius:20px;padding:32px;margin-bottom:12px;border:1px solid #E2E8F0;box-shadow:0 4px 16px rgba(0,0,0,.06)">

      <p style="font-size:.95rem;font-weight:600;color:#1E293B;margin:0 0 6px">Hola ${name},</p>
      <p style="font-size:.875rem;color:#475569;line-height:1.65;margin:0 0 24px">
        Gracias por registrarte en <strong>ConectaJoven Cartagena</strong>, la plataforma que centraliza
        las oportunidades de participación, empleo, formación y emprendimiento para los jóvenes de la ciudad.
      </p>

      <!-- Datos de la cuenta -->
      <div style="background:#F8FAFC;border-radius:12px;padding:20px 20px 10px;margin-bottom:24px;border:1px solid #E2E8F0">
        <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#94A3B8;margin-bottom:14px">
          Tu cuenta
        </div>
        <table style="width:100%;border-collapse:collapse">
          <tr>
            <td style="padding:0 0 10px">
              <span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8">Nombre</span><br>
              <span style="font-size:.9rem;font-weight:700;color:#1E293B">${name}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:0 0 10px">
              <span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8">Correo</span><br>
              <span style="font-size:.9rem;font-weight:700;color:#1E293B">${email}</span>
            </td>
          </tr>
          ${orgLine}
        </table>
      </div>

      <!-- Rol badge -->
      <div style="background:#F1F5F9;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid ${roleColor}">
        <div style="font-size:.68rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8;margin-bottom:6px">
          Tu rol en la plataforma
        </div>
        <div style="font-size:1rem;font-weight:800;color:#1E293B;margin-bottom:4px">
          ${roleIcon} ${roleLabel}
        </div>
        <div style="font-size:.8rem;color:#475569;line-height:1.5">${roleDesc}</div>
      </div>

      <!-- Stats row -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:28px">
        <tr>
          <td style="width:33%;text-align:center;padding:14px 8px;background:#EEF2FF;border-radius:12px;margin:2px">
            <div style="font-size:1.3rem;font-weight:900;color:#4F46E5;letter-spacing:-.03em">21+</div>
            <div style="font-size:.68rem;font-weight:600;color:#6366F1;margin-top:2px">Oportunidades</div>
          </td>
          <td style="width:4%"></td>
          <td style="width:33%;text-align:center;padding:14px 8px;background:#D1FAE5;border-radius:12px">
            <div style="font-size:1.3rem;font-weight:900;color:#065F46;letter-spacing:-.03em">8</div>
            <div style="font-size:.68rem;font-weight:600;color:#059669;margin-top:2px">Organizaciones</div>
          </td>
          <td style="width:4%"></td>
          <td style="width:33%;text-align:center;padding:14px 8px;background:#FFF7ED;border-radius:12px">
            <div style="font-size:1.3rem;font-weight:900;color:#C2410C;letter-spacing:-.03em">245K</div>
            <div style="font-size:.68rem;font-weight:600;color:#F97316;margin-top:2px">Jóvenes</div>
          </td>
        </tr>
      </table>

      <!-- CTA Button -->
      <div style="text-align:center">
        <a href="${APP_URL}"
          style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:white;padding:15px 36px;border-radius:50px;font-size:.9rem;font-weight:800;text-decoration:none;letter-spacing:-.01em;box-shadow:0 8px 24px rgba(99,102,241,.35)">
          Ir a ConectaJoven →
        </a>
      </div>
    </div>

    <!-- WHAT'S NEXT (aspirante only) -->
    ${!isAdmin ? `
    <div style="background:white;border-radius:20px;padding:24px 28px;margin-bottom:12px;border:1px solid #E2E8F0">
      <div style="font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8;margin-bottom:14px">
        ¿Qué puedes hacer ahora?
      </div>
      ${[
        ['🔍', 'Explorar oportunidades', 'Empleo, becas, convocatorias y formación filtradas por territorio.'],
        ['🗳️', 'Participar en la ciudad', 'Únete a Consejos de Juventud, mesas temáticas y veedurías.'],
        ['🔔', 'Activar alertas', 'Recibe notificaciones cuando lleguen oportunidades según tus intereses.'],
      ].map(([icon, title, desc]) => `
        <div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:14px">
          <div style="width:36px;height:36px;background:#EEF2FF;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:1rem;flex-shrink:0">${icon}</div>
          <div>
            <div style="font-size:.85rem;font-weight:700;color:#1E293B;margin-bottom:2px">${title}</div>
            <div style="font-size:.78rem;color:#475569;line-height:1.4">${desc}</div>
          </div>
        </div>`).join('')}
    </div>` : `
    <div style="background:white;border-radius:20px;padding:24px 28px;margin-bottom:12px;border:1px solid #E2E8F0">
      <div style="font-size:.8rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8;margin-bottom:14px">
        Primeros pasos como organización
      </div>
      ${[
        ['✚', 'Publicar convocatorias', 'Crea convocatorias de empleo, emprendimiento, becas o formación.'],
        ['📊', 'Gestionar tu panel', 'Monitorea tus publicaciones activas y su alcance.'],
        ['👥', 'Llegar a jóvenes', 'Tus convocatorias llegarán a miles de jóvenes en Cartagena.'],
      ].map(([icon, title, desc]) => `
        <div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:14px">
          <div style="width:36px;height:36px;background:#FFF7ED;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:1rem;flex-shrink:0">${icon}</div>
          <div>
            <div style="font-size:.85rem;font-weight:700;color:#1E293B;margin-bottom:2px">${title}</div>
            <div style="font-size:.78rem;color:#475569;line-height:1.4">${desc}</div>
          </div>
        </div>`).join('')}
    </div>`}

    <!-- FOOTER -->
    <div style="text-align:center;padding:8px 16px 0">
      <p style="font-size:.72rem;color:#94A3B8;margin:0 0 4px;line-height:1.5">
        <strong style="color:#64748B">ConectaJoven Cartagena</strong> · Cartagena de Indias, Bolívar, Colombia
      </p>
      <p style="font-size:.68rem;color:#CBD5E1;margin:0">
        Este correo fue enviado porque te registraste en la plataforma.<br>
        Si no fuiste tú, ignora este mensaje.
      </p>
    </div>

  </div>
</body>
</html>`;
}

// ── Email: nueva postulación → al admin ─────────────────────
function buildNewApplicationEmail({ app, opp }) {
  return `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,sans-serif">
  <div style="max-width:600px;margin:0 auto;padding:28px 16px">
    <div style="background:linear-gradient(135deg,#312E81,#6D28D9,#BE185D);border-radius:20px;padding:32px;text-align:center;margin-bottom:14px;color:white">
      <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;background:rgba(255,255,255,.15);display:inline-block;padding:4px 14px;border-radius:50px;margin-bottom:14px">📬 Nueva postulación</div>
      <h1 style="font-size:1.5rem;font-weight:900;margin:0 0 8px;letter-spacing:-.03em">¡Alguien se postuló!</h1>
      <p style="opacity:.8;font-size:.875rem;margin:0">${app.applicantName} aplicó a tu convocatoria</p>
    </div>
    <div style="background:white;border-radius:16px;padding:28px;margin-bottom:12px;border:1px solid #E2E8F0">
      <div style="background:#EEF2FF;border-radius:10px;padding:16px;margin-bottom:20px;border-left:4px solid #6366F1">
        <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;color:#6366F1;margin-bottom:4px">Convocatoria</div>
        <div style="font-weight:800;font-size:.95rem;color:#0F172A">${opp.title}</div>
      </div>
      <table style="width:100%;border-collapse:collapse">
        ${[['Aspirante', app.applicantName],['Correo',app.applicantEmail],['Teléfono',app.applicantPhone],['Fecha',new Date(app.appliedAt).toLocaleDateString('es-CO')]].map(([l,v])=>`
        <tr><td style="padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:.72rem;font-weight:800;text-transform:uppercase;color:#94A3B8;width:30%">${l}</td>
            <td style="padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:.85rem;font-weight:600;color:#1E293B">${v}</td></tr>`).join('')}
      </table>
      ${app.message ? `<div style="margin-top:16px;background:#F8FAFC;border-radius:8px;padding:14px"><div style="font-size:.7rem;font-weight:800;color:#94A3B8;text-transform:uppercase;margin-bottom:6px">Mensaje del aspirante</div><div style="font-size:.83rem;color:#475569;font-style:italic">"${app.message}"</div></div>` : ''}
      <div style="text-align:center;margin-top:24px"><p style="font-size:.78rem;color:#94A3B8;margin:0">Ingresa a tu panel en ConectaJoven para <strong>aceptar o rechazar</strong> esta postulación.</p></div>
    </div>
    <div style="text-align:center;font-size:.7rem;color:#94A3B8"><strong>ConectaJoven Cartagena</strong></div>
  </div></body></html>`;
}

// ── Email: confirmación al aspirante ────────────────────────
function buildApplicationSentEmail({ app, opp }) {
  return `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,sans-serif">
  <div style="max-width:600px;margin:0 auto;padding:28px 16px">
    <div style="background:linear-gradient(135deg,#312E81,#6D28D9,#BE185D);border-radius:20px;padding:32px;text-align:center;margin-bottom:14px;color:white">
      <div style="font-size:2.5rem;margin-bottom:10px">📩</div>
      <h1 style="font-size:1.4rem;font-weight:900;margin:0 0 8px">¡Postulación enviada!</h1>
      <p style="opacity:.8;font-size:.875rem;margin:0">Tu solicitud llegó correctamente a la organización</p>
    </div>
    <div style="background:white;border-radius:16px;padding:28px;border:1px solid #E2E8F0">
      <p style="font-weight:600;color:#1E293B;margin:0 0 6px">Hola ${app.applicantName},</p>
      <p style="font-size:.875rem;color:#475569;line-height:1.65;margin:0 0 20px">Tu postulación para <strong>${opp.title}</strong> de <strong>${opp.organization}</strong> fue enviada exitosamente. La organización la revisará y te notificará su decisión.</p>
      <div style="background:#F0FDF4;border-radius:10px;padding:14px;border-left:4px solid #10B981">
        <div style="font-size:.7rem;font-weight:800;color:#059669;margin-bottom:4px;text-transform:uppercase">Estado actual</div>
        <div style="font-weight:700;color:#065F46">⏳ En revisión</div>
      </div>
    </div>
    <div style="text-align:center;font-size:.7rem;color:#94A3B8;margin-top:12px"><strong>ConectaJoven Cartagena</strong></div>
  </div></body></html>`;
}

// ── Email: resultado al aspirante (aceptado/rechazado) ───────
function buildStatusUpdateEmail({ app, status, note }) {
  const accepted = status === 'accepted';
  const gradient = accepted ? 'linear-gradient(135deg,#059669,#10B981)' : 'linear-gradient(135deg,#DC2626,#EF4444)';
  const icon     = accepted ? '🎉' : '📋';
  const headline = accepted ? '¡Tu postulación fue aceptada!' : 'Resultado de tu postulación';
  const body     = accepted
    ? `¡Felicidades! La organización <strong>${app.opportunityOrg}</strong> aceptó tu postulación para <strong>${app.opportunityTitle}</strong>. Pronto recibirás más detalles sobre los próximos pasos.`
    : `Agradecemos tu interés en <strong>${app.opportunityTitle}</strong>. En esta ocasión tu perfil no fue seleccionado. No te desanimes, hay muchas más oportunidades esperándote.`;

  return `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,sans-serif">
  <div style="max-width:600px;margin:0 auto;padding:28px 16px">
    <div style="background:${gradient};border-radius:20px;padding:32px;text-align:center;margin-bottom:14px;color:white">
      <div style="font-size:2.5rem;margin-bottom:10px">${icon}</div>
      <h1 style="font-size:1.4rem;font-weight:900;margin:0 0 8px">${headline}</h1>
      <p style="opacity:.8;font-size:.875rem;margin:0">${app.opportunityTitle}</p>
    </div>
    <div style="background:white;border-radius:16px;padding:28px;border:1px solid #E2E8F0">
      <p style="font-weight:600;color:#1E293B;margin:0 0 6px">Hola ${app.applicantName},</p>
      <p style="font-size:.875rem;color:#475569;line-height:1.65;margin:0 0 20px">${body}</p>
      ${note ? `<div style="background:#F8FAFC;border-radius:10px;padding:14px;border-left:4px solid ${accepted?'#10B981':'#94A3B8'}"><div style="font-size:.7rem;font-weight:800;color:#94A3B8;margin-bottom:6px;text-transform:uppercase">Mensaje de la organización</div><div style="font-size:.83rem;color:#475569;font-style:italic">"${note}"</div></div>` : ''}
      ${accepted ? `<div style="text-align:center;margin-top:20px"><a href="${APP_URL}" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:white;padding:12px 28px;border-radius:50px;font-size:.875rem;font-weight:700;text-decoration:none">Ir a ConectaJoven →</a></div>` : ''}
    </div>
    <div style="text-align:center;font-size:.7rem;color:#94A3B8;margin-top:12px"><strong>ConectaJoven Cartagena</strong></div>
  </div></body></html>`;
}

// ── Servidor HTTP ────────────────────────────────────────────
const server = http.createServer((req, res) => {

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // ── POST /api/send-welcome-email ─────────────────────────
  if (req.method === 'POST' && req.url === '/api/send-welcome-email') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      res.setHeader('Content-Type', 'application/json');

      if (!transporter) {
        console.log('📧  (simulado) Email no enviado — configura .env con credenciales reales');
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, simulated: true }));
        return;
      }

      let data;
      try { data = JSON.parse(body); }
      catch {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: 'JSON inválido' }));
        return;
      }

      try {
        const info = await transporter.sendMail({
          from:    `"ConectaJoven Cartagena" <${GMAIL_USER}>`,
          to:      data.email,
          subject: `¡Bienvenido/a a ConectaJoven Cartagena, ${data.name}! 🌊`,
          html:    buildWelcomeEmail(data)
        });
        console.log(`📧  Correo enviado a ${data.email} — ID: ${info.messageId}`);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, messageId: info.messageId }));
      } catch (err) {
        console.error('❌  Error enviando email:', err.message);
        res.writeHead(500);
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  // ── POST /api/send-application-email ─────────────────────
  if (req.method === 'POST' && req.url === '/api/send-application-email') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      res.setHeader('Content-Type', 'application/json');

      if (!transporter) {
        console.log('📧  (simulado) Application email — configura .env para envíos reales');
        res.writeHead(200); res.end(JSON.stringify({ ok: true, simulated: true })); return;
      }

      let d;
      try { d = JSON.parse(body); } catch {
        res.writeHead(400); res.end(JSON.stringify({ ok: false, error: 'JSON inválido' })); return;
      }

      try {
        let mailOpts;
        if (d.type === 'new_application') {
          mailOpts = {
            from:    `"ConectaJoven Cartagena" <${GMAIL_USER}>`,
            to:      d.to,
            subject: `📬 Nueva postulación: ${d.app.applicantName} → ${d.opp.title}`,
            html:    buildNewApplicationEmail(d)
          };
        } else if (d.type === 'application_sent') {
          mailOpts = {
            from:    `"ConectaJoven Cartagena" <${GMAIL_USER}>`,
            to:      d.to,
            subject: `✓ Postulación enviada: ${d.opp.title}`,
            html:    buildApplicationSentEmail(d)
          };
        } else if (d.type === 'status_update') {
          const emoji = d.status === 'accepted' ? '✅' : '❌';
          const word  = d.status === 'accepted' ? 'aceptada' : 'rechazada';
          mailOpts = {
            from:    `"ConectaJoven Cartagena" <${GMAIL_USER}>`,
            to:      d.app.applicantEmail,
            subject: `${emoji} Tu postulación fue ${word} — ${d.app.opportunityTitle}`,
            html:    buildStatusUpdateEmail(d)
          };
        } else {
          res.writeHead(400); res.end(JSON.stringify({ ok: false, error: 'tipo desconocido' })); return;
        }

        const info = await transporter.sendMail(mailOpts);
        console.log(`📧  [${d.type}] → ${mailOpts.to} — ${info.messageId}`);
        res.writeHead(200); res.end(JSON.stringify({ ok: true, messageId: info.messageId }));
      } catch (err) {
        console.error('❌  Error email:', err.message);
        res.writeHead(500); res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  // ── Archivos estáticos ────────────────────────────────────
  let urlPath = req.url.split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';

  const filePath    = path.join(ROOT, urlPath);
  const ext         = path.extname(filePath);
  const contentType = MIME[ext] || 'text/plain';

  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    // Assets estáticos con caché agresiva, HTML siempre fresco
    const isHtml = ext === '.html';
    res.writeHead(200, {
      'Content-Type':  contentType,
      'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000',
    });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀  ConectaJoven corriendo en http://localhost:${PORT}`);
  console.log(`📁  Sirviendo: ${ROOT}\n`);
});
