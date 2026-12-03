// Atualização do Fly do PC pelo GitHub.
//
// 1. Confere a Release mais nova (20 s depois de abrir, a cada 6 h e pelo botão).
// 2. Achou versão maior que a instalada: avisa na janela ("Atualizar agora · ver o que mudou").
// 3. "Atualizar agora": baixa o Fly-Setup-<versão>.exe da Release, confere o SHA-256 que o GitHub publica
//    pro arquivo (e o tamanho), roda o instalador e fecha o Fly. O instalador abre o Fly de novo no fim.
//    O app do celular vem dentro do instalador; depois, a aba Atualizações manda ele pro celular.
// Sem Electron aqui dentro: quem usa passa o que precisa (dá pra testar com Node puro).
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const FEED = 'https://api.github.com/repos/juliobpsouza-sudo/app-fly/releases/latest';
const FIRST_MS = 20000, EVERY_MS = 6 * 60 * 60 * 1000;

/** "v0.5.10" → [0, 5, 10]. Parte que não é número vira 0. */
function parseVersion(v) {
  return String(v || '').trim().replace(/^v/i, '').split(/[.+-]/).slice(0, 3).map(p => (/^\d+$/.test(p) ? Number(p) : 0));
}
/** > 0 se a é mais nova que b, < 0 se mais velha, 0 se igual. */
function compareVersions(a, b) {
  const pa = parseVersion(a), pb = parseVersion(b);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
  return 0;
}
/** Lê a resposta de releases/latest. Só aceita Release publicada, com tag de versão e com o instalador. */
function releaseFromFeed(j) {
  if (!j || typeof j !== 'object' || j.draft || j.prerelease) return null;
  const tag = typeof j.tag_name === 'string' ? j.tag_name : '';
  if (!/^v?\d+\.\d+\.\d+/.test(tag)) return null;
  const a = (Array.isArray(j.assets) ? j.assets : []).find(x => x && /^Fly-Setup-.*\.exe$/i.test(x.name || ''));
  if (!a || typeof a.browser_download_url !== 'string' || !/^https:\/\/github\.com\//.test(a.browser_download_url)) return null;
  const sha = typeof a.digest === 'string' && /^sha256:[0-9a-f]{64}$/i.test(a.digest) ? a.digest.slice(7).toLowerCase() : null;
  return {
    version: tag.replace(/^v/i, ''), tag, name: path.basename(a.name), url: a.browser_download_url, size: Number(a.size) || 0, sha,
    notesUrl: typeof j.html_url === 'string' ? j.html_url : null,
    notes: typeof j.body === 'string' ? j.body.slice(0, 5000) : null,
  };
}

function createUpdater({ current, tmpDir, log = () => {}, onChange = () => {}, feed = FEED, runInstaller, quit }) {
  let state = { status: 'idle', current, latest: null, notes: null, notesUrl: null, step: null, pct: 0, error: null, checkedAt: null };
  let rel = null, timers = [];
  const set = p => { state = { ...state, ...p }; onChange(state); };

  async function getJson(url) {
    const r = await fetch(url, { headers: { 'User-Agent': 'fly-updater', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  /** manual = veio do botão: o erro aparece na tela. Na conferência automática, falha em silêncio (só no log). */
  async function check(manual) {
    if (['downloading', 'installing'].includes(state.status)) return state;
    const before = state.status;
    if (manual) set({ status: 'checking', error: null });
    try {
      const info = releaseFromFeed(await getJson(feed));
      if (!info) throw new Error('a Release mais nova não tem o instalador do Fly');
      rel = info;
      const newer = compareVersions(info.version, current) > 0;
      set({ status: newer ? 'available' : 'uptodate', latest: info.version, notes: info.notes, notesUrl: info.notesUrl, checkedAt: Date.now(), error: null });
      if (newer && before !== 'available') log(`atualização: versão ${info.version} disponível (instalada ${current})`);
    } catch (e) {
      log(`atualização: conferência falhou: ${e.message}`);
      if (manual) set({ status: 'error', error: 'Não consegui verificar as atualizações. Confira a internet e tente de novo.' });
      else if (before === 'checking') set({ status: 'idle' });
    }
    return state;
  }

  /** Baixa o instalador e confere. Devolve o caminho do arquivo conferido. */
  async function download(info) {
    fs.mkdirSync(tmpDir, { recursive: true });
    const file = path.join(tmpDir, info.name), part = file + '.baixando';
    fs.rmSync(part, { force: true });
    const r = await fetch(info.url, { headers: { 'User-Agent': 'fly-updater' }, redirect: 'follow', signal: AbortSignal.timeout(15 * 60000) });
    if (!r.ok || !r.body) throw new Error('download: HTTP ' + r.status);
    const total = info.size || Number(r.headers.get('content-length')) || 0;
    const hash = crypto.createHash('sha256'), out = fs.createWriteStream(part);
    let got = 0, lastPct = -1;
    try {
      for await (const chunk of r.body) {
        hash.update(chunk); got += chunk.length;
        if (!out.write(chunk)) await new Promise(res => out.once('drain', res));
        const pct = total ? Math.min(99, Math.floor(got * 100 / total)) : 0;
        if (pct !== lastPct) { lastPct = pct; set({ pct, step: `Baixando a versão ${info.version}… ${pct}%` }); }
      }
    } finally { await new Promise(res => out.end(res)); }
    const sha = hash.digest('hex');
    if (info.size && got !== info.size) { fs.rmSync(part, { force: true }); throw new Error(`tamanho errado: ${got} de ${info.size} bytes`); }
    if (info.sha && sha !== info.sha) { fs.rmSync(part, { force: true }); throw new Error('o arquivo baixado não bate com o publicado (SHA-256 diferente)'); }
    fs.rmSync(file, { force: true }); fs.renameSync(part, file);
    log(`atualização: baixado ${info.name} (${got} bytes, sha256 ${info.sha ? 'conferido' : 'sem referência; só o tamanho conferido'})`);
    return file;
  }

  /** "Atualizar agora". */
  async function apply() {
    if (state.status !== 'available' || !rel) return state;
    const info = rel;
    try {
      set({ status: 'downloading', step: 'Baixando…', pct: 0, error: null });
      const file = await download(info);
      set({ status: 'installing', step: 'Abrindo o instalador. O Fly fecha agora e abre de novo sozinho no fim.', pct: 100 });
      runInstaller(file);
      setTimeout(quit, 1500);
    } catch (e) {
      log(`atualização: falhou: ${e.message}`);
      set({ status: 'error', step: null, error: 'Não deu pra baixar a atualização. Nada mudou: você continua na versão ' + current + '.' });
    }
    return state;
  }

  function start() {
    timers.push(setTimeout(() => check(false), FIRST_MS));
    timers.push(setInterval(() => check(false), EVERY_MS));
  }
  function stop() { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; }

  return { check, apply, start, stop, get: () => state };
}

module.exports = { createUpdater, compareVersions, releaseFromFeed, parseVersion };
