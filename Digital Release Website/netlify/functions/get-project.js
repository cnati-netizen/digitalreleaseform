const { getStore } = require('@netlify/blobs');

// Public endpoint — returns minimal project info for the signing page
exports.handler = async (event) => {
  if (event.httpMethod !== 'GET') return { statusCode: 405 };

  const code = event.queryStringParameters?.code;
  if (!code) return { statusCode: 400, body: JSON.stringify({ error: 'Project code required' }) };

  const store = getStore('projects');
  const project = await store.get(code, { type: 'json' });

  if (!project) return { statusCode: 404, body: JSON.stringify({ error: 'Project not found' }) };

  // Only return non-sensitive fields to the public signing page
  return {
    statusCode: 200,
    body: JSON.stringify({
      id: project.id,
      business_name: project.business_name,
      producer_name: project.producer_name,
    }),
  };
};
