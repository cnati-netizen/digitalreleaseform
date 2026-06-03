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

  const projectStore = getStore('projects');
  const releaseStore = getStore('releases');

  const { blobs: projectBlobs } = await projectStore.list();

  const projects = await Promise.all(
    projectBlobs.map(async (blob) => {
      const project = await projectStore.get(blob.key, { type: 'json' });
      const { blobs: relBlobs } = await releaseStore.list({ prefix: `${blob.key}/` });
      return { ...project, releases: [{ count: relBlobs.length }] };
    })
  );

  // Sort newest first
  projects.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return { statusCode: 200, body: JSON.stringify(projects) };
};
