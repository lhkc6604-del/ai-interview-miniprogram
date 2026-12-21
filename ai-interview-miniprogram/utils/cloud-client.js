// 小程序云端视觉识别客户端。
// 需在微信开发者工具执行「构建 npm」生成 miniprogram_npm 后，真机/模拟器才可用。
// 未构建 npm 时，require 会失败，识别页自动降级为演示数据，不阻断流程。

var parser = require('./resume-parser.js');
var pdfText = require('./pdf-text.js');

var CLOUD_ENDPOINT = 'https://mp-api.app.workbuddy.host';
var CLOUD_PUBKEY = 'wbpk_2NehPYJbm5oKAPbXjzj2Kx_CwKWbNytUCJjH2ZSqDDo3KCQ7li3poQY';
var VISION_MODEL = 'glm-5.3-flash';       // 简历读图
var CHAT_MODEL = 'deepseek-v4.1-flash';   // 实战面试文本推理（出题/追问/评分）

var practical = require('./practical-engine.js');

var cloud = null;
var ready = false;

function readFileBase64(filePath) {
  return new Promise(function (resolve, reject) {
    wx.getFileSystemManager().readFile({
      filePath: filePath,
      encoding: 'base64',
      success: function (res) { resolve(res.data); },
      fail: function (err) { reject(err); },
    });
  });
}

function recognizeWithVision(source, cb) {
  if (!ready || !cloud) { cb(new Error('云服务未就绪')); return; }
  var base64List = [];
  var mime = 'image/jpeg';

  var prep;
  if (source.type === 'images' && Array.isArray(source.data) && source.data.length) {
    // 图片型 PDF 渲染出的多页图片
    base64List = source.data.slice();
    prep = Promise.resolve();
  } else if (source.type === 'base64') {
    base64List = [source.data];
    mime = source.mime || 'image/jpeg';
    prep = Promise.resolve();
  } else if (source.type === 'path') {
    prep = readFileBase64(source.data).then(function (b64) { base64List = [b64]; });
  } else {
    cb(new Error('不支持的图片来源'));
    return;
  }

  prep.then(function () {
    if (!base64List.length || !base64List[0]) throw new Error('图片读取为空');
    var imageParts = base64List.map(function (b64) {
      return { type: 'image_url', image_url: { url: 'data:' + mime + ';base64,' + b64, detail: 'high' } };
    });
    var messages = [
      { role: 'system', content: parser.RESUME_SYSTEM_PROMPT },
      { role: 'user', content: [
        { type: 'text', text: parser.RESUME_USER_PROMPT + (imageParts.length > 1 ? '（共 ' + imageParts.length + ' 页，请合并识别）' : '') },
      ].concat(imageParts) },
    ];
    var text = '';
    var stream = cloud.llm.chat.completions.create({
      model: VISION_MODEL,
      messages: messages,
      stream: true,
    });
    // 小程序基础库支持 for await（async 函数内）
    return (async function () {
      for await (var chunk of stream) {
        var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (delta && delta.content) text += delta.content;
      }
      return text;
    })();
  }).then(function (text) {
    cb(null, text);
  }).catch(function (err) {
    cb(err);
  });
}

// 通用文本对话：供实战面试引擎出题/追问/评分复用。
// messages: [{role, content}]，cb(err, text)
function chat(messages, cb) {
  if (!ready || !cloud) { cb(new Error('云服务未就绪')); return; }
  (async function () {
    var text = '';
    try {
      for await (var chunk of cloud.llm.chat.completions.create({
        model: practical.PRACTICAL_MODEL || CHAT_MODEL,
        messages: messages,
        stream: true,
        reasoning: { effort: 'low' },
      })) {
        var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (delta && delta.content) text += delta.content;
      }
      cb(null, text);
    } catch (e) {
      cb(e);
    }
  })();
}

// PDF 文字链路：文本模型把提取出的文字结构化为同结构 profile
function recognizeWithText(text, cb) {
  if (!ready || !cloud) { cb(new Error('云服务未就绪')); return; }
  (async function () {
    var out = '';
    try {
      for await (var chunk of cloud.llm.chat.completions.create({
        model: VISION_MODEL,
        messages: [
          { role: 'system', content: parser.RESUME_TEXT_SYSTEM_PROMPT },
          { role: 'user', content: parser.RESUME_TEXT_USER_PREFIX + text },
        ],
        stream: true,
      })) {
        var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
        if (delta && delta.content) out += delta.content;
      }
      cb(null, out);
    } catch (e) {
      cb(e);
    }
  })();
}

// 小程序端 PDF 文字提取：pdfjs-dist legacy 构建（需构建 npm）。
// 读文件为 base64 → Uint8Array → pdf.js getDocument → 汇总每页 textContent。
function extractPdfText(source, cb) {
  try {
    var pdfjs = require('pdfjs-dist/legacy/build/pdf.js');
    var readFileBase64 = function (filePath) {
      return new Promise(function (resolve, reject) {
        wx.getFileSystemManager().readFile({
          filePath: filePath, encoding: 'base64',
          success: function (res) { resolve(res.data); },
          fail: reject,
        });
      });
    };
    function b64ToBytes(b64) {
      var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
      var clean = String(b64).replace(/[^A-Za-z0-9+/=]/g, '');
      var bytes = [];
      for (var i = 0; i < clean.length; i += 4) {
        var e1 = chars.indexOf(clean[i]), e2 = chars.indexOf(clean[i + 1]);
        var e3 = chars.indexOf(clean[i + 2]), e4 = chars.indexOf(clean[i + 3]);
        var n = (e1 << 18) | (e2 << 12) | ((e3 < 0 ? 0 : e3) << 6) | (e4 < 0 ? 0 : e4);
        bytes.push((n >> 16) & 255);
        if (e3 >= 0) bytes.push((n >> 8) & 255);
        if (e4 >= 0) bytes.push(n & 255);
      }
      return new Uint8Array(bytes);
    }
    var dataPromise = source.base64
      ? Promise.resolve(b64ToBytes(source.base64))
      : readFileBase64(source.path).then(b64ToBytes);

    dataPromise.then(function (data) {
      var task = pdfjs.getDocument({ data: data, useSystemFonts: true, disableFontFace: true });
      return task.promise;
    }).then(function (pdf) {
      var pages = [];
      for (var p = 1; p <= Math.min(pdf.numPages, 10); p++) {
        pages.push(pdf.getPage(p).then(function (page) {
          return page.getTextContent().then(function (tc) {
            return tc.items.map(function (it) { return it.str; }).join(' ');
          });
        }));
      }
      return Promise.all(pages).then(function (arr) { return arr.join('\n'); });
    }).then(function (text) {
      cb(null, text);
    }).catch(function (err) {
      cb(err);
    });
  } catch (e) {
    cb(new Error('文档解析组件未就绪，请先构建 npm 或改用截图上传'));
  }
}

function setup() {
  try {
    var sdk = require('@tencent-ai/workbuddy-cloud-sdk/miniprogram');
    var diag = require('./workbuddy-cloud-diagnostics.js');
    cloud = sdk.createMiniProgramWorkBuddyCloud({
      endpoint: CLOUD_ENDPOINT,
      publishableKey: CLOUD_PUBKEY,
      wx: diag.createDiagnosticWx(wx),
    });
    ready = true;
    parser.setRecognizer(recognizeWithVision);
    parser.setTextRecognizer(recognizeWithText);
    pdfText.setExtractor(extractPdfText);
    practical.setChat(chat);
    return true;
  } catch (e) {
    console.warn('[cloud-client] 未就绪（请先构建 npm）：', e && e.message);
    return false;
  }
}

function isReady() { return ready; }

module.exports = { setup: setup, isReady: isReady, chat: chat };
