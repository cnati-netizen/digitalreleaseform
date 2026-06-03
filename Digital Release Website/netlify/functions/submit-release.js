const { getStore } = require('@netlify/blobs');
const { randomUUID } = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405 };

  let data;
  try { data = JSON.parse(event.body); } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const {
    projectId, projectCode, businessName,
    talentName, talentEmail, talentPhone,
    talentDate, talentAddress,
    isMinor, guardianName,
    signatureDataUrl,
  } = data;

  if (!talentName || !talentEmail || !projectCode) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }) };
  }

  const release = {
    id: randomUUID(),
    project_id: projectId,
    project_code: projectCode,
    business_name: businessName,
    talent_name: talentName,
    talent_email: talentEmail,
    talent_phone: talentPhone,
    talent_address: talentAddress,
    signed_date: talentDate,
    is_minor: isMinor || false,
    guardian_name: guardianName || null,
    signature_data_url: signatureDataUrl,
    created_at: new Date().toISOString(),
  };

  // Store in Netlify Blobs under releases/{projectCode}/{releaseId}
  const store = getStore('releases');
  await store.setJSON(`${projectCode}/${release.id}`, release);

  // Email talent (optional — only if RESEND_API_KEY is configured)
  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = process.env.FROM_EMAIL || 'onboarding@resend.dev';

  if (apiKey) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `CGI Digital Releases <${fromAddress}>`,
          to: [talentEmail],
          subject: `Your Signed Release — ${businessName}`,
          html: buildEmailHtml(release),
        }),
      });
    } catch (emailErr) {
      // Non-fatal: release is already saved even if email fails
      console.error('Email error (non-fatal):', emailErr);
    }
  }

  return { statusCode: 200, body: JSON.stringify({ success: true, emailSent: !!apiKey }) };
};

function buildEmailHtml(r) {
  const guardianRow = r.is_minor && r.guardian_name
    ? `<tr><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;width:160px;">Parent/Guardian</td><td style="padding:8px 12px;color:#333;">${esc(r.guardian_name)}</td></tr>`
    : '';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:32px 16px;">
<tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fff;border-radius:12px;box-shadow:0 4px 24px rgba(10,47,94,.10);overflow:hidden;">
  <tr><td style="background:#0a2f5e;padding:28px 32px;text-align:center;">
    <p style="color:#fff;font-size:20px;font-weight:700;letter-spacing:2px;text-transform:uppercase;margin:0;">CGI Digital / HelloNation</p>
    <p style="color:#7fb3d3;font-size:13px;margin:6px 0 0;">Photo &amp; Video Release — Signed Copy</p>
  </td></tr>
  <tr><td style="padding:20px 32px 0;text-align:center;">
    <span style="display:inline-block;background:#e6f7ec;color:#1a8a3a;font-size:13px;font-weight:700;padding:6px 18px;border-radius:20px;">&#10003; SIGNED &amp; SUBMITTED</span>
  </td></tr>
  <tr><td style="padding:20px 32px 0;">
    <p style="font-size:11px;font-weight:700;color:#0a7cbf;text-transform:uppercase;letter-spacing:1px;margin:0 0 10px;">Talent Information</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #c8d8ee;border-radius:8px;overflow:hidden;font-size:13px;">
      <tr style="background:#f7f9fc;"><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;width:160px;">Name</td><td style="padding:8px 12px;color:#333;">${esc(r.talent_name)}</td></tr>
      <tr><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;">Email</td><td style="padding:8px 12px;color:#333;">${esc(r.talent_email)}</td></tr>
      <tr style="background:#f7f9fc;"><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;">Phone</td><td style="padding:8px 12px;color:#333;">${esc(r.talent_phone)}</td></tr>
      <tr><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;">Address</td><td style="padding:8px 12px;color:#333;">${esc(r.talent_address)}</td></tr>
      <tr style="background:#f7f9fc;"><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;">Date Signed</td><td style="padding:8px 12px;color:#333;">${esc(r.signed_date)}</td></tr>
      ${guardianRow}
      <tr><td style="padding:8px 12px;font-weight:700;color:#0a2f5e;">Project</td><td style="padding:8px 12px;color:#333;">${esc(r.business_name)}</td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:16px 32px 0;">
    <p style="font-size:11px;font-weight:700;color:#0a7cbf;text-transform:uppercase;letter-spacing:1px;margin:0 0 10px;">Release Agreement</p>
    <div style="background:#f7f9fc;border:1px solid #c8d8ee;border-radius:8px;padding:14px 16px;font-size:11.5px;color:#555;line-height:1.75;">
      In consideration of the engagement as a model of the individual named below, and for other valuable consideration received, with respect to video or still imagery of me, individually, or in which I may be included with others, I hereby grant to CGI Digital, Inc. (CGI) and HelloNation, its agents and assigns and those for whom CGI is acting, and those acting with CGI's authority and permission, the absolute right and permission to use and publish the same, in whole or in part, in any and all media, now or hereafter known, for any purpose, including but not limited to, illustration, promotion, art, editorial, advertising and trade, participation in a community video program or for any reasonably related business purpose of CGI, which shall retain all rights to the produced content.<br><br>
      I hereby release, discharge, and agree to save harmless and defend CGI Digital and HelloNation, its legal representatives, assigns, and all persons acting under permission or authority, or those for whom CGI is acting, from any liability, whether intentional or otherwise, that may occur or be produced in the taking of said imagery or in any subsequent processing thereof, as well as any publication thereof, including without limitation any claims for libel, copyright or trademark infringement or violation of any right of publicity or privacy.<br><br>
      I hereby warrant that I am of full age and, if signing on behalf of a minor, have every right to contract for the minor in the above regard. I state further that I have read the above authorization, release and agreement prior to its execution, and that I am fully familiar with the contents thereof. This release shall be binding upon me and, if applicable, the minor and me, and my/our respective heirs, legal representatives and assigns.
    </div>
  </td></tr>
  <tr><td style="padding:16px 32px 0;">
    <p style="font-size:11px;font-weight:700;color:#0a7cbf;text-transform:uppercase;letter-spacing:1px;margin:0 0 10px;">Signature</p>
    <div style="border:1px solid #c8d8ee;border-radius:8px;background:#f7f9fc;padding:8px;text-align:center;">
      <img src="${r.signature_data_url}" alt="Signature" style="max-width:100%;max-height:120px;display:block;margin:0 auto;">
    </div>
    <p style="font-size:11px;color:#aaa;margin:6px 0 0;">Signed electronically on ${esc(r.signed_date)}</p>
  </td></tr>
  <tr><td style="padding:24px 32px;text-align:center;border-top:1px solid #e3eaf4;">
    <p style="font-size:11px;color:#aaa;margin:0;">Official signed copy — CGI Digital / HelloNation Photo &amp; Video Release.</p>
    <p style="font-size:11px;color:#aaa;margin:4px 0 0;">Please retain this email for your records.</p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
