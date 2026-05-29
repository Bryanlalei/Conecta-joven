// api/send-application-email.js — Vercel Serverless Function
const nodemailer = require('nodemailer');

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_PASS;
  if (!user || !pass || user === 'tucorreo@gmail.com') return null;
  return nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
}

const APP_URL = process.env.APP_URL || 'https://conectajoven-cartagena.vercel.app';

function buildNewApplicationEmail({ app, opp }) {
  return `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,sans-serif">
<div style="max-width:600px;margin:0 auto;padding:28px 16px">
  <div style="background:linear-gradient(135deg,#312E81,#6D28D9,#BE185D);border-radius:20px;padding:32px;text-align:center;margin-bottom:14px;color:white">
    <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.1em;background:rgba(255,255,255,.15);display:inline-block;padding:4px 14px;border-radius:50px;margin-bottom:14px">📬 Nueva postulación</div>
    <h1 style="font-size:1.5rem;font-weight:900;margin:0 0 8px">¡Alguien se postuló!</h1>
    <p style="opacity:.8;font-size:.875rem;margin:0">${app.applicantName} aplicó a tu convocatoria</p>
  </div>
  <div style="background:white;border-radius:16px;padding:28px;border:1px solid #E2E8F0">
    <div style="background:#EEF2FF;border-radius:10px;padding:16px;margin-bottom:20px;border-left:4px solid #6366F1">
      <div style="font-size:.7rem;font-weight:800;text-transform:uppercase;color:#6366F1;margin-bottom:4px">Convocatoria</div>
      <div style="font-weight:800;font-size:.95rem;color:#0F172A">${opp.title}</div>
    </div>
    <table style="width:100%;border-collapse:collapse">
      ${[['Aspirante',app.applicantName],['Correo',app.applicantEmail],['Teléfono',app.applicantPhone],['Fecha',new Date(app.appliedAt).toLocaleDateString('es-CO')]].map(([l,v])=>`
      <tr><td style="padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:.72rem;font-weight:800;text-transform:uppercase;color:#94A3B8;width:30%">${l}</td>
          <td style="padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:.85rem;font-weight:600;color:#1E293B">${v}</td></tr>`).join('')}
    </table>
    ${app.message ? `<div style="margin-top:16px;background:#F8FAFC;border-radius:8px;padding:14px"><div style="font-size:.7rem;font-weight:800;color:#94A3B8;text-transform:uppercase;margin-bottom:6px">Mensaje del aspirante</div><div style="font-size:.83rem;color:#475569;font-style:italic">"${app.message}"</div></div>` : ''}
    <div style="text-align:center;margin-top:20px"><p style="font-size:.78rem;color:#94A3B8">Ingresa a tu panel en ConectaJoven para aceptar o rechazar.</p></div>
  </div>
</div></body></html>`;
}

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
    <p style="font-size:.875rem;color:#475569;line-height:1.65;margin:0 0 20px">Tu postulación para <strong>${opp.title}</strong> de <strong>${opp.organization}</strong> fue enviada. La organización la revisará y te notificará su decisión.</p>
    <div style="background:#F0FDF4;border-radius:10px;padding:14px;border-left:4px solid #10B981">
      <div style="font-size:.7rem;font-weight:800;color:#059669;margin-bottom:4px;text-transform:uppercase">Estado actual</div>
      <div style="font-weight:700;color:#065F46">⏳ En revisión</div>
    </div>
    <div style="text-align:center;margin-top:20px">
      <a href="${APP_URL}" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:white;padding:12px 28px;border-radius:50px;font-size:.875rem;font-weight:700;text-decoration:none">Ver mi postulación →</a>
    </div>
  </div>
</div></body></html>`;
}

function buildStatusUpdateEmail({ app, status, note }) {
  const accepted = status === 'accepted';
  const gradient = accepted ? 'linear-gradient(135deg,#059669,#10B981)' : 'linear-gradient(135deg,#DC2626,#EF4444)';
  const icon     = accepted ? '🎉' : '📋';
  const headline = accepted ? '¡Tu postulación fue aceptada!' : 'Resultado de tu postulación';
  const body     = accepted
    ? `¡Felicidades! <strong>${app.opportunityOrg}</strong> aceptó tu postulación para <strong>${app.opportunityTitle}</strong>.`
    : `Agradecemos tu interés en <strong>${app.opportunityTitle}</strong>. En esta ocasión tu perfil no fue seleccionado.`;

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
    <div style="text-align:center;margin-top:20px">
      <a href="${APP_URL}" style="display:inline-block;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:white;padding:12px 28px;border-radius:50px;font-size:.875rem;font-weight:700;text-decoration:none">Ir a ConectaJoven →</a>
    </div>
  </div>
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
    const d = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    let mailOpts;

    if (d.type === 'new_application') {
      mailOpts = { from: `"ConectaJoven Cartagena" <${process.env.GMAIL_USER}>`, to: d.to,
        subject: `📬 Nueva postulación: ${d.app.applicantName} → ${d.opp.title}`,
        html: buildNewApplicationEmail(d) };
    } else if (d.type === 'application_sent') {
      mailOpts = { from: `"ConectaJoven Cartagena" <${process.env.GMAIL_USER}>`, to: d.to,
        subject: `✓ Postulación enviada: ${d.opp.title}`,
        html: buildApplicationSentEmail(d) };
    } else if (d.type === 'status_update') {
      const emoji = d.status === 'accepted' ? '✅' : '❌';
      const word  = d.status === 'accepted' ? 'aceptada' : 'rechazada';
      mailOpts = { from: `"ConectaJoven Cartagena" <${process.env.GMAIL_USER}>`, to: d.app.applicantEmail,
        subject: `${emoji} Tu postulación fue ${word} — ${d.app.opportunityTitle}`,
        html: buildStatusUpdateEmail(d) };
    } else {
      return res.status(400).json({ error: 'tipo desconocido' });
    }

    const info = await transporter.sendMail(mailOpts);
    res.status(200).json({ ok: true, messageId: info.messageId });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
};
