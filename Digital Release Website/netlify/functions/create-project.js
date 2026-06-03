const { getStore } = require('@netlify/blobs');
const { randomUUID } = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405 };

  let body;
  try { body = JSON.parse(event.body); } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const { businessName, producerName, adminPassword } = body;

  if (!adminPassword || adminPassword !== process.env.ADMIN_PASSWORD) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }
  if (!businessName || !producerName) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Business name and producer name required' }) };
  }

  const projectCode = generateCode();
  const project = {
    id: randomUUID(),
    business_name: businessName,
    producer_name: producerName,
    project_code: projectCode,
    created_at: new Date().toISOString(),
  };

  const store = getStore('projects');
  await store.setJSON(projectCode, project);

  const siteUrl = process.env.SITE_URL || `https://${event.headers.host}`;

  return {
    statusCode: 200,
    body: JSON.stringify({ project, signingUrl: `${siteUrl}/sign?p=${projectCode}` }),
  };
};

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
