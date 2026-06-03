const { getStore } = require('@netlify/blobs');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405 };

  let body;
  try { body = JSON.parse(event.body); } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  if (!body.adminPassword || body.adminPassword !== process.env.ADMIN_PASSWORD) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  if (!body.projectCode) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Project code required' }) };
  }

  const store = getStore('releases');
  const { blobs } = await store.list({ prefix: `${body.projectCode}/` });

  const releases = await Promise.all(
    blobs.map((blob) => store.get(blob.key, { type: 'json' }))
  );

  // Sort newest first
  releases.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return { statusCode: 200, body: JSON.stringify(releases) };
};
