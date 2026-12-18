// src/app.js

import { signIn, signOut, getUser } from './auth';

import {
  getUserFragments,
  createFragment,
  getFragment,
  getFragmentMetadata,
  updateFragment,
  deleteFragment,
} from './api';

// Supported formats from the fragment specification
const IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
];

const CONVERSIONS = {
  'text/plain': ['text/plain'],

  'text/markdown': [
    'text/markdown',
    'text/html',
    'text/plain',
  ],

  'text/html': ['text/html', 'text/plain'],

  'text/csv': [
    'text/csv',
    'text/plain',
    'application/json',
  ],

  'application/json': [
    'application/json',
    'application/yaml',
    'text/plain',
  ],

  'application/yaml': [
    'application/yaml',
    'text/plain',
  ],
};

for (const type of IMAGE_TYPES) {
  CONVERSIONS[type] = [
    type,
    ...IMAGE_TYPES.filter((item) => item !== type),
  ];
}

function mimeType(type) {
  return type.split(';')[0].trim().toLowerCase();
}

function charset(type) {
  const match = type.match(
    /;\s*charset\s*=\s*"?([^";\s]+)"?/i
  );

  return match ? match[1].toLowerCase() : 'utf-8';
}

function validateContent(content, type) {
  if (!content.trim()) {
    throw new Error('Fragment content cannot be empty.');
  }

  if (mimeType(type) === 'application/json') {
    JSON.parse(content);
  }
}

function validateFile(file, type) {
  if (!file || file.size === 0) {
    throw new Error('Please select a non-empty file.');
  }

  if (
    mimeType(type).startsWith('image/') &&
    file.type &&
    file.type !== mimeType(type)
  ) {
    throw new Error(`Please select a ${mimeType(type)} image.`);
  }
}

async function init() {
  const $ = (id) => document.getElementById(id);

  const status = $('status');
  const workspace = $('workspace');

  function setStatus(message, error = false) {
    status.textContent = message;
    status.style.color = error ? '#ef4444' : '#16a34a';
  }

  $('login').onclick = async () => {
    try {
      await signIn();
    } catch (err) {
      setStatus(err.message, true);
    }
  };

  $('logout').onclick = async () => {
    await signOut();
    window.location.reload();
  };

  let user;

  try {
    user = await getUser();
  } catch (err) {
    setStatus(`Authentication error: ${err.message}`, true);
    return;
  }

  if (!user) {
    return;
  }

  $('user').hidden = false;
  $('login').hidden = true;
  $('logout').hidden = false;

  document.querySelector('.username').textContent =
    user.username || user.email;

  let fragments = [];
  let previewUrl = null;

  function selectedFragment() {
    return fragments.find(
      (fragment) => fragment.id === $('fragment-list').value
    );
  }

  function clearPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }

    $('preview-image').hidden = true;
    $('preview-image').removeAttribute('src');

    $('preview-text').hidden = true;
    $('preview-text').textContent = '';

    $('response-type').textContent = '';

    $('download').hidden = true;
    $('download').removeAttribute('href');
  }

  async function run(action) {
    workspace.disabled = true;

    try {
      await action();
    } catch (err) {
      setStatus(`Error: ${err.message}`, true);
    } finally {
      workspace.disabled = false;
    }
  }

  function renderSelection() {
    const fragment = selectedFragment();

    clearPreview();

    $('update-content').value = '';
    $('update-file').value = '';

    $('fragment-actions').hidden = !fragment;

    if (!fragment) {
      $('selected-metadata').textContent =
        'No fragment selected.';

      return;
    }

    $('selected-metadata').textContent =
      JSON.stringify(fragment, null, 2);

    $('update-type').textContent =
      `Original type: ${fragment.type}`;

    const type = mimeType(fragment.type);
    const isImage = type.startsWith('image/');

    $('update-content').hidden = isImage;

    $('update-file').accept = isImage ? type : '';

    const formats = CONVERSIONS[type] || [type];

    $('conversion-type').replaceChildren();

    for (const format of formats) {
      const option = document.createElement('option');

      option.value = format;
      option.textContent = format;

      $('conversion-type').appendChild(option);
    }
  }

  async function refreshFragments(preferredId) {
    const previousId =
      preferredId || $('fragment-list').value;

    const data = await getUserFragments(user);

    fragments = data.fragments || [];

    $('all-metadata').textContent =
      JSON.stringify(fragments, null, 2);

    $('fragment-list').replaceChildren();

    if (fragments.length === 0) {
      const option = document.createElement('option');

      option.textContent = 'No fragments found';
      option.value = '';

      $('fragment-list').appendChild(option);
    }

    for (const fragment of fragments) {
      const option = document.createElement('option');

      option.value = fragment.id;

      option.textContent =
        `${fragment.type} | ${fragment.size} bytes | ${fragment.id}`;

      $('fragment-list').appendChild(option);
    }

    if (fragments.some((item) => item.id === previousId)) {
      $('fragment-list').value = previousId;
    }

    renderSelection();
  }

  function updateCreateForm() {
    const type = $('fragment-type').value;
    const isImage = type.startsWith('image/');

    $('create-text-section').hidden = isImage;
    $('create-image-section').hidden = !isImage;

    $('fragment-file').accept = isImage ? type : '';
    $('fragment-file').value = '';
  }

  $('fragment-type').onchange = updateCreateForm;

  updateCreateForm();

  // Create a new fragment
  $('create-form').onsubmit = (event) => {
    event.preventDefault();

    run(async () => {
      const type = $('fragment-type').value;

      let content;

      if (type.startsWith('image/')) {
        content = $('fragment-file').files[0];

        validateFile(content, type);
      } else {
        content = $('fragment-content').value;

        validateContent(content, type);
      }

      setStatus('Creating fragment...');

      const created = await createFragment(
        user,
        content,
        type
      );

      $('fragment-content').value = '';
      $('fragment-file').value = '';

      await refreshFragments(created.fragment.id);

      setStatus(
        `Fragment created successfully: ${created.fragment.id}`
      );
    });
  };

  // Refresh fragment metadata
  $('refresh').onclick = () => {
    run(async () => {
      await refreshFragments();
      setStatus('Fragments refreshed.');
    });
  };

  $('fragment-list').onchange = renderSelection;

  // Display original or converted data
  async function displayFragment(targetType, original = false) {
    const fragment = selectedFragment();

    if (!fragment) {
      throw new Error('Select a fragment first.');
    }

    clearPreview();

    const response = await getFragment(
      user,
      fragment.id,
      targetType
    );

    const responseType =
      response.contentType || targetType;

    $('response-type').textContent =
      `Content-Type: ${responseType} | ` +
      `Size: ${response.blob.size} bytes`;

    previewUrl = URL.createObjectURL(response.blob);

    if (mimeType(responseType).startsWith('image/')) {
      $('preview-image').src = previewUrl;
      $('preview-image').hidden = false;
    } else {
      const decoder = new TextDecoder(charset(responseType));

      const content = decoder.decode(
        await response.blob.arrayBuffer()
      );

      $('preview-text').textContent = content;
      $('preview-text').hidden = false;

      // Original text can be loaded into the update editor
      if (original) {
        $('update-content').value = content;
      }
    }

    const extensions = {
      'text/plain': 'txt',
      'text/markdown': 'md',
      'text/html': 'html',
      'text/csv': 'csv',
      'application/json': 'json',
      'application/yaml': 'yaml',
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/avif': 'avif',
    };

    $('download').href = previewUrl;

    $('download').download =
      `${fragment.id}.${extensions[mimeType(responseType)] || 'bin'}`;

    $('download').hidden = false;

    // Fetch original stored metadata after conversion
    const metadata = await getFragmentMetadata(
      user,
      fragment.id
    );

    $('selected-metadata').textContent =
      JSON.stringify(metadata.fragment, null, 2);

    setStatus(
      original
        ? 'Original fragment retrieved.'
        : `Fragment returned as ${responseType}.`
    );
  }

  $('view-original').onclick = () => {
    run(() => displayFragment('*/*', true));
  };

  $('convert').onclick = () => {
    run(() =>
      displayFragment($('conversion-type').value)
    );
  };

  // Update an existing fragment
  $('update').onclick = () => {
    run(async () => {
      const fragment = selectedFragment();

      if (!fragment) {
        throw new Error('Select a fragment first.');
      }

      const type = mimeType(fragment.type);
      const file = $('update-file').files[0];

      let content;

      if (file) {
        validateFile(file, fragment.type);
        content = file;
      } else if (type.startsWith('image/')) {
        throw new Error('Select a replacement image.');
      } else {
        // Browser text request bodies are UTF-8 encoded
        if (
          !['utf-8', 'utf8'].includes(charset(fragment.type))
        ) {
          throw new Error(
            'Upload a replacement file using the original charset.'
          );
        }

        content = $('update-content').value;

        validateContent(content, fragment.type);
      }

      await updateFragment(
        user,
        fragment.id,
        content,
        fragment.type
      );

      await refreshFragments(fragment.id);

      setStatus('Fragment updated successfully.');
    });
  };

  // Delete an existing fragment
  $('delete').onclick = () => {
    run(async () => {
      const fragment = selectedFragment();

      if (!fragment) {
        throw new Error('Select a fragment first.');
      }

      const confirmed = window.confirm(
        `Permanently delete fragment ${fragment.id}?`
      );

      if (!confirmed) {
        return;
      }

      await deleteFragment(user, fragment.id);

      await refreshFragments();

      setStatus('Fragment deleted successfully.');
    });
  };

  window.addEventListener('beforeunload', () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
  });

  await run(async () => {
    await refreshFragments();
    setStatus('Signed in successfully. Fragments loaded.');
  });
}

addEventListener('DOMContentLoaded', init);