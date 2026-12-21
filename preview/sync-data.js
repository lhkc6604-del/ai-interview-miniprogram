// 把小程序的 utils 模块自动转换成浏览器可直接使用的全局对象 AppData。
// 数据源头仍是 ai-interview-miniprogram/utils/*，这里只做包装，不复制逻辑。
// 每次预览服务器启动、或检测到 utils 变化时会自动运行本脚本。

const fs = require('fs');
const path = require('path');

const MINI_ROOT = path.resolve(__dirname, '..', 'ai-interview-miniprogram');
const UTILS = path.join(MINI_ROOT, 'utils');
const OUT = path.join(__dirname, 'generated', 'data.js');

function readModule(name) {
  return fs.readFileSync(path.join(UTILS, name), 'utf8');
}

// 把 `module.exports = {...};` 改成 `window.AppData.xxx = {...};`
function expose(code, exportName) {
  return code.replace(/module\.exports\s*=/, 'window.AppData.' + exportName + ' =');
}

function build() {
  if (!fs.existsSync(UTILS)) {
    throw new Error('未找到小程序 utils 目录：' + UTILS);
  }

  const bank = expose(readModule('question-bank.js'), 'bank');
  const ai = expose(readModule('ai-engine.js'), 'ai');
  const storeSrc = expose(readModule('history-store.js'), 'store');

  // 为 history-store 注入浏览器版 wx 存储垫片（localStorage）
  const wxShim = `
window.wx = window.wx || {
  getStorageSync: function (key) {
    try { var v = localStorage.getItem(key); return v == null ? '' : JSON.parse(v); }
    catch (e) { return ''; }
  },
  setStorageSync: function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  },
  removeStorageSync: function (key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
};
`;

  const banner = [
    '// 本文件由 preview/sync-data.js 自动生成，请勿手动修改。',
    '// 数据源：ai-interview-miniprogram/utils/*',
    '// 生成时间：' + new Date().toISOString(),
    'window.AppData = window.AppData || {};',
    wxShim,
  ].join('\n');

  const output = [banner, '\n// ===== question-bank =====\n', bank, '\n// ===== ai-engine =====\n', ai, '\n// ===== history-store =====\n', storeSrc].join('\n');

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, output, 'utf8');
  console.log('[sync-data] 已生成 ' + path.relative(process.cwd(), OUT));
  return OUT;
}

if (require.main === module) {
  try { build(); }
  catch (e) { console.error('[sync-data] 失败：' + e.message); process.exit(1); }
}

module.exports = { build: build, OUT: OUT, UTILS: UTILS };
