// 小程序云端视觉识别客户端。
// 需在微信开发者工具执行「构建 npm」生成 miniprogram_npm 后，真机/模拟器才可用。
// 未构建 npm 时，require 会失败，识别页自动降级为演示数据，不阻断流程。

var parser = require('./resume-parser.js');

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
  var base64 = null;
  var mime = 'image/jpeg';

  var prep;
  if (source.type === 'base64') {
    base64 = source.data;
    mime = source.mime || 'image/jpeg';
    prep = Promise.resolve();
  } else if (source.type === 'path') {
    prep = readFileBase64(source.data).then(function (b64) { base64 = b64; });
  } else {
    cb(new Error('不支持的图片来源'));
    return;
  }

  prep.then(function () {
    if (!base64) throw new Error('图片读取为空');
    var dataUrl = 'data:' + mime + ';base64,' + base64;
    var messages = [
      { role: 'system', content: parser.RESUME_SYSTEM_PROMPT },
      { role: 'user', content: [
        { type: 'text', text: parser.RESUME_USER_PROMPT },
        { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
      ] },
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
    practical.setChat(chat);
    return true;
  } catch (e) {
    console.warn('[cloud-client] 未就绪（请先构建 npm）：', e && e.message);
    return false;
  }
}

function isReady() { return ready; }

module.exports = { setup: setup, isReady: isReady, chat: chat };
