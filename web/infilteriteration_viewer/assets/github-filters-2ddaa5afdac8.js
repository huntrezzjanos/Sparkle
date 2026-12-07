// The browser reads the export from its owner's public GitHub repository.
// No upload, API token, proxy, or server-side fetch is involved.
const maximumBytes = 100 * 1024 * 1024;
const fileHint = 'Paste the link to an .arexport file in a public GitHub repository.';

export function githubFile(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error(fileHint); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) throw new Error(fileHint);
  const parts = url.pathname.slice(1).split('/');
  const [owner, repo] = parts;
  if (!/^[a-z\d-]+$/i.test(owner) || !/^[\w.-]+$/.test(repo)) throw new Error(fileHint);
  let refAndPath;
  if (url.hostname === 'github.com' && ['blob', 'raw'].includes(parts[2])) refAndPath = parts.slice(3);
  else if (url.hostname === 'raw.githubusercontent.com') refAndPath = parts.slice(2);
  else throw new Error(fileHint);
  let name;
  try {
    if (refAndPath.length < 2 || refAndPath.some(part => !part || /[\\/\u0000-\u001f]/.test(decodeURIComponent(part)))) throw new Error();
    name = decodeURIComponent(refAndPath.at(-1));
  } catch { throw new Error(fileHint); }
  if (!/\.arexport$/i.test(name)) throw new Error(fileHint);
  const path = [owner, repo, ...refAndPath].join('/');
  const rawURL = 'https://raw.githubusercontent.com/' + path;
  return {name, rawURL, sourceURL: 'https://github.com/' + [owner, repo, 'blob', ...refAndPath].join('/')};
}

export function playerURL(file, viewer = 'https://huntrezz.com/infilteriteration_viewer/') {
  const url = new URL(viewer);
  url.hash = new URLSearchParams({github: file.sourceURL}).toString();
  return url.href;
}

export async function downloadFilter(file, signal, progress) {
  const response = await fetch(file.rawURL, {
    mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal
  });
  if (!response.ok) throw new Error('GitHub could not open that file. Check that the file and repository are public and that the link still works.');
  const size = Number(response.headers.get('content-length')) || 0;
  if (size > maximumBytes) throw new Error('Choose a filter smaller than 100 MiB.');
  const reader = response.body.getReader();
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maximumBytes) {
        await reader.cancel();
        throw new Error('Choose a filter smaller than 100 MiB.');
      }
      chunks.push(chunk.value);
      progress('Opening ' + file.name + ' from GitHub · ' + (bytes / 1048576).toFixed(1) + ' MiB');
    }
  } finally { reader.releaseLock(); }
  const result = new File(chunks, file.name, {type: 'application/zip'});
  const prefix = new Uint8Array(await result.slice(0, 4).arrayBuffer());
  if (prefix[0] !== 0x50 || prefix[1] !== 0x4b || prefix[2] !== 3 || prefix[3] !== 4) {
    throw new Error('That GitHub file is not a Spark export archive. Upload the .arexport itself and copy its file link.');
  }
  return result;
}

export function installGitHubPublishing({openFile, showStatus, getRevision, repositoryURL}) {
  const dialog = document.getElementById('github-filter-dialog');
  const form = dialog.querySelector('form');
  const input = dialog.querySelector('input[type=url]');
  const message = dialog.querySelector('[role=status]');
  const copy = dialog.querySelector('[data-copy]');
  const result = dialog.querySelector('[data-result]');
  const header = document.getElementById('github-filter-button');
  const welcome = document.getElementById('github-filter-welcome');
  const viewer = new URL('/infilteriteration_viewer/', location.origin).href;
  let active, remoteFile, remoteSource;

  function showDialog() {
    input.value = remoteSource?.sourceURL || input.value;
    message.textContent = '';
    result.hidden = true;
    if (!dialog.open) dialog.showModal();
    input.focus();
  }
  dialog.querySelector('[data-repository]').href = repositoryURL;
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  header.hidden = welcome.hidden = false;
  header.onclick = welcome.onclick = showDialog;
  input.oninput = () => { result.hidden = true; message.textContent = ''; };
  copy.onclick = async () => {
    try {
      const link = playerURL(githubFile(input.value.trim()));
      result.value = link;
      try {
        await navigator.clipboard.writeText(link);
        message.textContent = 'Playable link copied. Anyone can open it.';
      } catch {
        result.hidden = false;
        result.focus();
        result.select();
        message.textContent = 'Copy the selected playable link.';
      }
    } catch (error) { message.textContent = error.message; input.focus(); }
  };
  async function load(value) {
    active?.abort();
    const controller = new AbortController();
    active = controller;
    const revision = getRevision();
    try {
      const source = githubFile(value);
      showStatus('Opening ' + source.name + ' from GitHub…');
      const file = await downloadFilter(source, controller.signal, text => {
        if (getRevision() === revision) showStatus(text);
      });
      if (controller.signal.aborted || getRevision() !== revision) return;
      remoteFile = file;
      remoteSource = source;
      await openFile(file);
    } catch (error) {
      if (!controller.signal.aborted && getRevision() === revision) showStatus(error.message);
    }
  }
  form.onsubmit = event => {
    event.preventDefault();
    try {
      const file = githubFile(input.value.trim());
      const link = playerURL(file, viewer);
      dialog.close();
      history.pushState(null, '', link);
      void load(file.sourceURL);
    } catch (error) { message.textContent = error.message; input.focus(); }
  };
  function loadLocation() {
    const value = new URLSearchParams(location.hash.slice(1)).get('github');
    if (value) void load(value);
    else active?.abort();
  }
  window.addEventListener('hashchange', loadLocation);
  window.addEventListener('pagehide', () => active?.abort(), {once: true});
  loadLocation();
  if (!location.hash && new URLSearchParams(location.search).get('publish') === '1') showDialog();
  return {
    opening(file) {
      if (file === remoteFile) return;
      active?.abort();
      remoteFile = remoteSource = undefined;
      if (new URLSearchParams(location.hash.slice(1)).has('github')) {
        history.replaceState(null, '', location.pathname + location.search);
      }
    }
  };
}
