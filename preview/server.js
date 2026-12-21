// AI 面试小程序 · 本地实时预览服务器（零第三方依赖，纯 Node 内置模块）
// 功能：静态托管 H5 预览 + 监听源码变化 + SSE 推送自动刷新浏览器
// 用法：在 preview 目录执行 `node server.js`，然后打开 http://localhost:5173

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const sync = require('./sync-data.js');

const PORT = process.env.PORT || 5173;
const ROOT = __dirname;
const MINI_ROOT = path.resolve(ROOT, '..', 'ai-interview-miniprogram');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const clients = new Set();

function broadcast(type, payload) {
  const msg = 'data: ' + JSON.stringify({ type: type, payload: payload || {}, ts: Date.now() }) + '\n\n';
  clients.forEach(function (res) {
    try { res.write(msg); } catch (e) {}
  });
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';

  // /mini-assets/* 映射到小程序 assets 目录
  let filePath;
  if (urlPath.indexOf('/mini-assets/') === 0) {
    filePath = path.join(MINI_ROOT, 'assets', urlPath.replace('/mini-assets/', ''));
  } else {
    filePath = path.join(ROOT, urlPath);
  }

  // 防目录穿越
  if (filePath.indexOf(ROOT) !== 0 && filePath.indexOf(MINI_ROOT) !== 0) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found: ' + urlPath);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
  });
  fs.createReadStream(filePath).pipe(res);
}

const POSITIONS_FILE = path.join(MINI_ROOT, 'utils', 'positions.json');
const VALID_BANKS = ['frontend', 'product', 'data', 'operation'];

function jsonResponse(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let data = '';
    req.on('data', function (chunk) {
      data += chunk;
      if (data.length > 1024 * 1024) { reject(new Error('数据过大')); req.destroy(); }
    });
    req.on('end', function () { resolve(data); });
    req.on('error', reject);
  });
}

function validatePositions(payload) {
  if (!payload || !Array.isArray(payload.groups)) return '缺少 groups 数组';
  const gIds = {};
  for (const g of payload.groups) {
    if (!g.id || !g.name) return '大类缺少 id 或 name';
    if (gIds[g.id]) return '大类 id 重复：' + g.id;
    gIds[g.id] = true;
    if (!Array.isArray(g.children)) return '大类 ' + g.name + ' 缺少 children 数组';
    const cIds = {};
    for (const c of g.children) {
      if (!c.id || !c.name) return '岗位缺少 id 或 name';
      if (cIds[c.id]) return '岗位 id 重复：' + c.id;
      cIds[c.id] = true;
      if (VALID_BANKS.indexOf(c.bank) < 0) return '岗位 ' + c.name + ' 的题库映射无效：' + c.bank;
    }
  }
  return null;
}

const server = http.createServer(async function (req, res) {
  if (req.url.indexOf('/events') === 0) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write('data: ' + JSON.stringify({ type: 'connected' }) + '\n\n');
    clients.add(res);
    req.on('close', function () { clients.delete(res); });
    return;
  }

  if (req.url.indexOf('/api/positions') === 0) {
    if (req.method === 'GET') {
      try {
        jsonResponse(res, 200, JSON.parse(fs.readFileSync(POSITIONS_FILE, 'utf8')));
      } catch (e) {
        jsonResponse(res, 500, { ok: false, error: e.message });
      }
      return;
    }
    if (req.method === 'POST') {
      try {
        const raw = await readBody(req);
        const payload = JSON.parse(raw);
        const err = validatePositions(payload);
        if (err) { jsonResponse(res, 400, { ok: false, error: err }); return; }
        // 写入前备份
        try { fs.copyFileSync(POSITIONS_FILE, POSITIONS_FILE + '.bak'); } catch (e) {}
        fs.writeFileSync(POSITIONS_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
        sync.build();
        broadcast('reload', { reason: '岗位配置已更新' });
        console.log('[api] 岗位配置已保存并推送刷新');
        jsonResponse(res, 200, { ok: true, groups: payload.groups.length });
      } catch (e) {
        jsonResponse(res, 500, { ok: false, error: e.message });
      }
      return;
    }
    jsonResponse(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  // ===== 管理后台通用数据 API =====
  // /api/admin  -> 读写整个数据仓库
  // /api/admin/:key -> 读写单个集合（users/interviews/plans/codes/aiConfig/admins/permissions/settings/stats）
  // /api/questions -> 读写题库 question-data.json
  const ADMIN_FILE = path.join(ROOT, 'data', 'admin-data.json');
  const QUESTIONS_FILE = path.join(MINI_ROOT, 'utils', 'question-data.json');

  function loadAdmin() {
    return JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8'));
  }
  function saveAdmin(obj) {
    try { fs.copyFileSync(ADMIN_FILE, ADMIN_FILE + '.bak'); } catch (e) {}
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  }

  if (req.url.indexOf('/api/admin') === 0 || req.url.indexOf('/api/questions') === 0) {
    const isQuestions = req.url.indexOf('/api/questions') === 0;
    const file = isQuestions ? QUESTIONS_FILE : ADMIN_FILE;
    const urlNoQuery = req.url.split('?')[0];
    const parts = urlNoQuery.split('/').filter(Boolean); // ['api','admin',key?]
    const key = isQuestions ? null : (parts[2] || null);

    if (req.method === 'GET') {
      try {
        const all = JSON.parse(fs.readFileSync(file, 'utf8'));
        jsonResponse(res, 200, key ? { ok: true, key: key, data: all[key] } : { ok: true, data: all });
      } catch (e) {
        jsonResponse(res, 500, { ok: false, error: e.message });
      }
      return;
    }
    if (req.method === 'POST') {
      try {
        const raw = await readBody(req);
        const payload = JSON.parse(raw);
        if (isQuestions) {
          if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            jsonResponse(res, 400, { ok: false, error: '题库格式错误' }); return;
          }
          try { fs.copyFileSync(file, file + '.bak'); } catch (e) {}
          fs.writeFileSync(file, JSON.stringify(payload, null, 2) + '\n', 'utf8');
          sync.build();
          broadcast('reload', { reason: '题库已更新' });
          console.log('[api] 题库已保存并同步');
          jsonResponse(res, 200, { ok: true });
        } else if (key) {
          // 单集合写入：payload 直接是该集合的值
          const all = loadAdmin();
          all[key] = payload;
          saveAdmin(all);
          broadcast('admin-update', { key: key });
          console.log('[api] 后台数据已更新：' + key);
          jsonResponse(res, 200, { ok: true, key: key });
        } else {
          // 整库写入
          if (!payload || typeof payload !== 'object') {
            jsonResponse(res, 400, { ok: false, error: '数据格式错误' }); return;
          }
          saveAdmin(payload);
          sync.build();
          broadcast('admin-update', { key: 'all' });
          console.log('[api] 后台数据仓库已保存');
          jsonResponse(res, 200, { ok: true });
        }
      } catch (e) {
        jsonResponse(res, 500, { ok: false, error: e.message });
      }
      return;
    }
    jsonResponse(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  serveStatic(req, res);
});

// ---- 文件变化监听（轮询 mtime，跨平台稳定） ----
function snapshot() {
  const map = new Map();
  function walk(dir, depth) {
    if (depth > 4) return;
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      if (name === 'node_modules' || name === '.git' || name === '.workbuddy') continue;
      const p = path.join(dir, name);
      let st;
      try { st = fs.statSync(p); } catch (e) { continue; }
      if (st.isDirectory()) walk(p, depth + 1);
      else if (/\.(js|wxml|wxss|json|css|html)$/.test(name)) {
        map.set(p, st.mtimeMs + ':' + st.size);
      }
    }
  }
  walk(MINI_ROOT, 0);
  walk(ROOT, 0);
  return map;
}

let last = snapshot();
let syncing = false;

function checkChanges() {
  const now = snapshot();
  let utilsChanged = false;
  let anyChanged = false;

  for (const [p, sig] of now) {
    if (!last.has(p) || last.get(p) !== sig) {
      anyChanged = true;
      if (p.indexOf(path.join('utils') + path.sep) >= 0 || p.indexOf('utils' + path.sep) >= 0) {
        utilsChanged = true;
      }
    }
  }
  for (const p of last.keys()) {
    if (!now.has(p)) anyChanged = true;
  }
  last = now;

  if (!anyChanged) return;

  function refresh() {
    broadcast('reload', { reason: utilsChanged ? '数据层更新' : '页面更新' });
    console.log('[watch] 检测到变化 → 推送浏览器刷新 (' + (utilsChanged ? '数据层' : '页面') + ')');
  }

  if (utilsChanged && !syncing) {
    syncing = true;
    try {
      sync.build();
      console.log('[watch] 数据层已重新同步');
    } catch (e) {
      console.error('[watch] 同步失败：' + e.message);
      broadcast('error', { message: e.message });
    } finally {
      syncing = false;
      refresh();
    }
  } else if (!syncing) {
    refresh();
  }
}

// 启动时先同步一次数据
try { sync.build(); }
catch (e) { console.error('[init] 数据同步失败：' + e.message); }

setInterval(checkChanges, 800);

server.listen(PORT, function () {
  const url = 'http://localhost:' + PORT;
  console.log('\n  AI 面试实时预览已启动');
  console.log('  地址：' + url);
  console.log('  修改任意源码文件后，浏览器会自动刷新\n');
  // 尝试自动打开浏览器（失败不影响使用）
  try {
    if (process.platform === 'win32') execSync('start "" "' + url + '"', { shell: 'cmd.exe', stdio: 'ignore' });
    else if (process.platform === 'darwin') execSync('open "' + url + '"', { stdio: 'ignore' });
  } catch (e) {}
});
