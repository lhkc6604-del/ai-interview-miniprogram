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

  // 岗位数据源：positions.json。小程序端用 require('./positions.json') 读取，
  // 浏览器端没有 require，这里把该表达式替换为内联 JSON 字面量。
  const positionsRaw = fs.readFileSync(path.join(UTILS, 'positions.json'), 'utf8');
  const positions = JSON.parse(positionsRaw);
  const questionsRaw = fs.readFileSync(path.join(UTILS, 'question-data.json'), 'utf8');
  const questions = JSON.parse(questionsRaw);
  const bankSrc = readModule('question-bank.js')
    .replace(
      /require\(['"]\.\/positions\.json['"]\)\.groups/,
      JSON.stringify(positions.groups)
    )
    .replace(
      /require\(['"]\.\/question-data\.json['"]\)/,
      JSON.stringify(questions)
    );
  const bank = expose(bankSrc, 'bank');
  const ai = expose(readModule('ai-engine.js'), 'ai');
  const storeSrc = expose(readModule('history-store.js'), 'store');
  const parser = expose(readModule('resume-parser.js'), 'resumeParser');
  const practical = expose(readModule('practical-engine.js'), 'practicalEngine');
  const resumeStore = expose(readModule('resume-store.js'), 'resumeStore');
  const pdfText = expose(readModule('pdf-text.js'), 'pdfText');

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
    'window.AppData.positions = ' + JSON.stringify(positions) + ';',
    wxShim,
  ].join('\n');

  const output = [banner, '\n// ===== question-bank =====\n', bank, '\n// ===== ai-engine =====\n', ai, '\n// ===== history-store =====\n', storeSrc, '\n// ===== resume-parser =====\n', parser, '\n// ===== practical-engine =====\n', practical, '\n// ===== resume-store =====\n', resumeStore, '\n// ===== pdf-text =====\n', pdfText].join('\n');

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
