// api/send-welcome-email.js — Vercel Serverless Function
const nodemailer = require('nodemailer');

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_PASS;
  if (!user || !pass || user === 'tucorreo@gmail.com') return null;
  return nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
}

function buildWelcomeEmail({ name, email, role, orgName }) {
  const isAdmin   = role === 'admin';
  const roleLabel = isAdmin ? 'Administrador / Organización' : 'Joven Aspirante';
  const roleColor = isAdmin ? '#F97316' : '#6366F1';
  const appUrl    = process.env.APP_URL || 'https://conectajoven-cartagena.vercel.app';
  const orgLine   = isAdmin && orgName
    ? `<tr><td style="padding:0 0 10px"><span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8">Organización</span><br><span style="font-size:.9rem;font-weight:700;color:#1E293B">${orgName}</span></td></tr>`
    : '';

  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
<div style="max-width:600px;margin:0 auto;padding:28px 16px 40px">
  <div style="background:linear-gradient(135deg,#312E81 0%,#6D28D9 45%,#BE185D 100%);border-radius:24px;padding:44px 32px 36px;text-align:center;margin-bottom:14px">
    <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-radius:50px;padding:5px 16px;display:inline-block;color:rgba(255,255,255,.85);margin-bottom:16px">🌊 Cartagena · Colombia</div>
    <h1 style="color:white;font-size:1.7rem;font-weight:900;margin:0 0 10px;letter-spacing:-.03em">¡Bienvenido/a,<br><span style="background:linear-gradient(90deg,#FCD34D,#FB923C);-webkit-background-clip:text;-webkit-text-fill-color:transparent">${name}!</span></h1>
    <p style="color:rgba(255,255,255,.8);font-size:.875rem;margin:0">Tu cuenta fue creada exitosamente en ConectaJoven.</p>
  </div>
  <div style="background:white;border-radius:20px;padding:32px;margin-bottom:12px;border:1px solid #E2E8F0;box-shadow:0 4px 16px rgba(0,0,0,.06)">
    <p style="font-size:.95rem;font-weight:600;color:#1E293B;margin:0 0 6px">Hola ${name},</p>
    <p style="font-size:.875rem;color:#475569;line-height:1.65;margin:0 0 24px">Gracias por registrarte en <strong>ConectaJoven Cartagena</strong>. Ya formas parte de la red juvenil de la ciudad.</p>
    <table style="width:100%;border-collapse:collapse;background:#F8FAFC;border-radius:12px;padding:20px;border:1px solid #E2E8F0;margin-bottom:20px">
      <tr><td colspan="2" style="padding:14px 16px 6px;font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:#94A3B8">Tu cuenta</td></tr>
      <tr><td style="padding:0 16px 10px;font-size:.72rem;font-weight:800;color:#94A3B8;width:35%">Nombre</td><td style="padding:0 16px 10px;font-size:.85rem;font-weight:600;color:#1E293B">${name}</td></tr>
      <tr><td style="padding:0 16px 10px;font-size:.72rem;font-weight:800;color:#94A3B8">Correo</td><td style="padding:0 16px 10px;font-size:.85rem;font-weight:600;color:#1E293B">${email}</td></tr>
      ${orgLine}
    </table>
    <div style="background:#F1F5F9;border-radius:12px;padding:18px 20px;margin-bottom:24px;border-left:4px solid ${roleColor}">
      <div style="font-size:.68rem;font-weight:800;text-transform:uppercase;color:#94A3B8;margin-bottom:6px">Tu rol</div>
      <div style="font-size:1rem;font-weight:800;color:#1E293B">${isAdmin ? '🏢' : '🙋'} ${roleLabel}</div>
    </div>
    <div style="text-align:center">
      <a href="${appUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:white;padding:15px 36px;border-radius:50px;font-size:.9rem;font-weight:800;text-decoration:none;box-shadow:0 8px 24px rgba(99,102,241,.35)">Ir a ConectaJoven →</a>
    </div>
  </div>
  <div style="text-align:center;font-size:.7rem;color:#94A3B8"><strong>ConectaJoven Cartagena</strong> · Cartagena de Indias, Colombia</div>
</div></body></html>`;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin',  '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST')   return res.status(405).json({ error: 'Method not allowed' });

  const transporter = getTransporter();
  if (!transporter) {
    return res.status(200).json({ ok: true, simulated: true });
  }

  try {
    const data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const info = await transporter.sendMail({
      from:    `"ConectaJoven Cartagena" <${process.env.GMAIL_USER}>`,
      to:      data.email,
      subject: `¡Bienvenido/a a ConectaJoven Cartagena, ${data.name}! 🌊`,
      html:    buildWelcomeEmail(data)
    });
    res.status(200).json({ ok: true, messageId: info.messageId });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};
