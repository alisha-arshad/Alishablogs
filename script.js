// ── DATA ──
let posts = JSON.parse(localStorage.getItem('inkwell_v2') || '[]');
let editingId = null;
let currentId = null;

// Default post for first-time visitors
if (!posts.length) {
  posts = [{
    id: Date.now() - 900000,
    title: 'Welcome to Inkwell',
    author: 'Inkwell Team',
    category: 'General',
    body: 'This is your modern blogging space.\n\nYou can write posts in Urdu or English — or mix both freely. Each post can be edited or deleted anytime.\n\nClick "+ Write" in the top right corner to create your first real post.\n\nHappy writing!',
    date: new Date(Date.now() - 900000).toISOString()
  }];
  savePosts();
}

// ── STORAGE ──
function savePosts() {
  localStorage.setItem('inkwell_v2', JSON.stringify(posts));
  updateBadge();
}

function updateBadge() {
  const badge = document.getElementById('nbadge');
  badge.textContent = posts.length + ' post' + (posts.length !== 1 ? 's' : '');
}

// ── SCREEN NAVIGATION ──
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
  window.scrollTo(0, 0);
}

// ── HELPERS ──
function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function readTime(text) {
  const words = (text || '').trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 180)) + ' min read';
}

function ini(name) {
  return (name || '?').charAt(0).toUpperCase();
}

function esc(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fmtBody(text) {
  return text.split('\n').map(line => {
    if (!line.trim()) return '<br>';
    line = line
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/_(.*?)_/g, '<em>$1</em>');
    if (line.startsWith('> ')) return `<blockquote>${line.slice(2)}</blockquote>`;
    if (line.trim() === '---') return '<hr>';
    return `<p>${line}</p>`;
  }).join('');
}

// ── HOME ──
function showHome() {
  renderPosts();
  showScreen('home');
}

function renderPosts() {
  const list = document.getElementById('plist');
  const meta = document.getElementById('pmeta');

  if (!posts.length) {
    meta.textContent = '';
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke="#6C47FF" stroke-width="1.5"
            stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20h9"/>
            <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
          </svg>
        </div>
        <h3>No posts yet</h3>
        <p>Hit "+ Write" to publish your first post.</p>
        <button class="btn pri" onclick="newPost()">+ Start writing</button>
      </div>`;
    return;
  }

  const sorted = [...posts].sort((a, b) => new Date(b.date) - new Date(a.date));
  meta.textContent = sorted.length + ' post' + (sorted.length !== 1 ? 's' : '');

  list.innerHTML = sorted.map(p => `
    <div class="pcard" onclick="readPost(${p.id})">
      <div class="pcard-top">
        <span class="cat-pill">${esc(p.category)}</span>
        <span class="pcard-date">${fmtDate(p.date)}</span>
      </div>
      <h2>${esc(p.title)}</h2>
      <div class="ex">${esc(p.body)}</div>
      <div class="pcard-foot">
        <div class="author-line">
          <div class="av">${ini(p.author)}</div>
          <span>${esc(p.author)}</span>
        </div>
        <span class="rtime">${readTime(p.body)}</span>
      </div>
    </div>`).join('');
}

// ── READ POST ──
function readPost(id) {
  const p = posts.find(x => x.id === id);
  if (!p) return;
  currentId = id;

  document.getElementById('rcat-nav').textContent = p.category;
  document.getElementById('rcat').textContent = p.category;
  document.getElementById('rtitle').textContent = p.title;
  document.getElementById('rav').textContent = ini(p.author);
  document.getElementById('rauthor').textContent = p.author;
  document.getElementById('rdate').textContent = fmtDate(p.date);
  document.getElementById('rtime').textContent = readTime(p.body);
  document.getElementById('rbody').innerHTML = fmtBody(p.body);
  document.getElementById('dconf').classList.remove('show');

  showScreen('read');
}

// ── NEW POST ──
function newPost() {
  editingId = null;
  document.getElementById('edlabel').textContent = 'New post';
  document.getElementById('edhint').textContent = '';
  document.getElementById('etitle').value = '';
  document.getElementById('eauthor').value = '';
  document.getElementById('ebody').value = '';
  document.getElementById('ecat').value = 'General';
  document.getElementById('shint').textContent = '';
  updateWC();
  showScreen('editor');
}

// ── EDIT POST ──
function editCur() {
  const p = posts.find(x => x.id === currentId);
  if (!p) return;
  editingId = p.id;

  document.getElementById('edlabel').textContent = 'Edit post';
  document.getElementById('edhint').textContent = '· last saved ' + fmtDate(p.date);
  document.getElementById('etitle').value = p.title;
  document.getElementById('eauthor').value = p.author;
  document.getElementById('ebody').value = p.body;
  document.getElementById('ecat').value = p.category;
  document.getElementById('shint').textContent = '';
  updateWC();
  showScreen('editor');
}

function cancelEd() {
  if (currentId) readPost(currentId);
  else showHome();
}

// ── SAVE POST ──
function savePost() {
  const title = document.getElementById('etitle').value.trim();
  const author = document.getElementById('eauthor').value.trim() || 'Anonymous';
  const body = document.getElementById('ebody').value.trim();
  const category = document.getElementById('ecat').value;

  if (!title) { showToast('Please add a title!'); return; }
  if (!body)  { showToast('Content cannot be empty!'); return; }

  if (editingId) {
    const idx = posts.findIndex(x => x.id === editingId);
    if (idx > -1) {
      posts[idx] = {
        ...posts[idx],
        title,
        author,
        body,
        category,
        date: new Date().toISOString()
      };
    }
    currentId = editingId;
    savePosts();
    showToast('Post updated ✓');
    readPost(currentId);
  } else {
    const newP = {
      id: Date.now(),
      title,
      author,
      body,
      category,
      date: new Date().toISOString()
    };
    posts.unshift(newP);
    currentId = newP.id;
    savePosts();
    showToast('Published ✓');
    readPost(currentId);
  }
}

// ── DELETE ──
function askDel() {
  document.getElementById('dconf').classList.add('show');
}

function doDel() {
  posts = posts.filter(x => x.id !== currentId);
  savePosts();
  currentId = null;
  showToast('Post deleted');
  showHome();
}

// ── EDITOR TOOLBAR ──
function updateWC() {
  const words = (document.getElementById('ebody').value.trim().match(/\S+/g) || []).length;
  document.getElementById('wcnt').textContent = words + ' words';
}

function wrapTxt(before, after) {
  const ta = document.getElementById('ebody');
  const s = ta.selectionStart;
  const e = ta.selectionEnd;
  const selected = ta.value.substring(s, e);
  ta.value = ta.value.substring(0, s) + before + selected + after + ta.value.substring(e);
  ta.focus();
  ta.selectionStart = s + before.length;
  ta.selectionEnd = e + before.length;
  updateWC();
}

function insTxt(prefix) {
  const ta = document.getElementById('ebody');
  const pos = ta.selectionStart;
  const before = ta.value.substring(0, pos);
  const after = ta.value.substring(pos);
  const nl = before.length && !before.endsWith('\n') ? '\n' : '';
  ta.value = before + nl + prefix + after;
  ta.focus();
  ta.selectionStart = ta.selectionEnd = pos + nl.length + prefix.length;
  updateWC();
}

// ── TOAST ──
function showToast(msg) {
  document.getElementById('tmsg').textContent = msg;
  const t = document.getElementById('toast');
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ── INIT ──
showHome();
updateBadge();
