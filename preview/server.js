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

const server = http.createServer(function (req, res) {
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
