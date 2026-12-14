const form = document.querySelector('#link-form');
const notice = document.querySelector('#notice');
const search = document.querySelector('#search');
const list = document.querySelector('#link-list');
const empty = document.querySelector('#empty-state');
let links = [];

async function requestJson(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'The request could not be completed.');
  return data;
}

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('error', isError);
  notice.hidden = false;
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderSummary() {
  document.querySelector('#total-links').textContent = String(links.length);
  document.querySelector('#total-clicks').textContent = String(links.reduce((sum, link) => sum + link.clicks, 0));
  document.querySelector('#active-links').textContent = String(links.filter(link => !link.expired).length);
}

async function copyLink(link) {
  try {
    await navigator.clipboard.writeText(link.shortUrl);
    showNotice('Short link copied to your clipboard.');
  } catch {
    showNotice(`Copy this short link: ${link.shortUrl}`);
  }
}

function renderLink(link) {
  const card = element('article', 'link-card');
  const details = element('div', 'link-details');
  const shortLink = element('a', 'short-link', link.shortUrl);
  shortLink.href = link.shortUrl;
  shortLink.target = '_blank';
  shortLink.rel = 'noopener noreferrer';
  shortLink.setAttribute('aria-label', `Open short link ${link.code} in a new tab`);
  const destination = element('p', 'destination', link.url);
  destination.title = link.url;
  const metadata = element('div', 'link-meta');
  metadata.append(element('span', link.expired ? 'status expired' : 'status', link.expired ? 'Expired' : 'Active'));
  metadata.append(element('span', '', `${link.clicks} ${link.clicks === 1 ? 'click' : 'clicks'}`));
  metadata.append(element('span', '', link.expiresAt ? `Expires ${formatDate(link.expiresAt)}` : 'No expiration'));
  details.append(shortLink, destination, metadata);
  const copy = element('button', 'copy-button', 'Copy link');
  copy.type = 'button';
  copy.setAttribute('aria-label', `Copy short link ${link.code}`);
  copy.addEventListener('click', () => copyLink(link));
  card.append(details, copy);
  return card;
}

function renderLinks() {
  const term = search.value.trim().toLowerCase();
  const filtered = links.filter(link => `${link.code} ${link.url}`.toLowerCase().includes(term));
  list.replaceChildren(...filtered.map(renderLink));
  empty.hidden = filtered.length > 0;
  empty.querySelector('h3').textContent = term ? 'No links match that search.' : 'Your next good link starts here.';
  empty.querySelector('p').textContent = term ? 'Try another destination or alias.' : 'Create your first short link using the form above.';
  renderSummary();
}

async function loadLinks() {
  const refresh = document.querySelector('#refresh-button');
  refresh.disabled = true;
  try {
    links = await requestJson('/api/links');
    renderLinks();
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    refresh.disabled = false;
  }
}

function readPayload() {
  const data = new FormData(form);
  const expiration = data.get('expiresAt');
  const expiresAt = expiration ? new Date(expiration).toISOString() : null;
  return { url: data.get('url').trim(), alias: data.get('alias').trim() || null, expiresAt };
}

async function handleCreate(event) {
  event.preventDefault();
  const button = document.querySelector('#create-button');
  button.disabled = true;
  try {
    const result = await requestJson('/api/links', { method: 'POST', body: JSON.stringify(readPayload()) });
    form.reset();
    search.value = '';
    showNotice(`Ready to share: ${result.shortUrl}`);
    await loadLinks();
  } catch (error) {
    showNotice(error.message, true);
  } finally {
    button.disabled = false;
  }
}

form.addEventListener('submit', handleCreate);
search.addEventListener('input', renderLinks);
document.querySelector('#refresh-button').addEventListener('click', loadLinks);
loadLinks();
