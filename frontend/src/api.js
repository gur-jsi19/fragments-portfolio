// src/api.js

const apiUrl = process.env.API_URL || 'http://localhost:8080';

async function apiRequest(user, path, options = {}) {
  const url = new URL(path, apiUrl);

  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${user.idToken}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);

    throw new Error(
      data?.error?.message || `${res.status} ${res.statusText}`
    );
  }

  return res;
}

// Retrieve all expanded fragment metadata
export async function getUserFragments(user) {
  const res = await apiRequest(user, '/v1/fragments?expand=1');

  return res.json();
}

// Create a new fragment
export async function createFragment(user, content, type) {
  const res = await apiRequest(user, '/v1/fragments', {
    method: 'POST',
    headers: {
      'Content-Type': type,
    },
    body: content,
  });

  return res.json();
}

// Retrieve original or converted fragment data
export async function getFragment(user, id, accept = '*/*') {
  const res = await apiRequest(
    user,
    `/v1/fragments/${encodeURIComponent(id)}`,
    {
      headers: {
        Accept: accept,
      },
    }
  );

  return {
    blob: await res.blob(),
    contentType: res.headers.get('Content-Type'),
  };
}

// Retrieve individual fragment metadata
export async function getFragmentMetadata(user, id) {
  const res = await apiRequest(
    user,
    `/v1/fragments/${encodeURIComponent(id)}/metadata`
  );

  return res.json();
}

// Update an existing fragment
export async function updateFragment(user, id, content, type) {
  const res = await apiRequest(
    user,
    `/v1/fragments/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': type,
      },
      body: content,
    }
  );

  return res.json();
}

// Delete an existing fragment
export async function deleteFragment(user, id) {
  await apiRequest(
    user,
    `/v1/fragments/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}