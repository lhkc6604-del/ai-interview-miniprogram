// PDF / 文档文字提取层（两端同源）。
// 云端 LLM 不支持 PDF 输入，所以 PDF 先在本地提取文字，再走文本模型结构化。
// 具体提取实现由小程序端 / H5 端各自注入，本模块只做统一调度与降级。

var extractor = null;

// injector: function(source, cb)  source = { path, url, base64, mime, name }
//                                 cb(err, text)
function setExtractor(fn) { extractor = fn || null; }
function hasExtractor() { return typeof extractor === 'function'; }

function extractText(source, cb) {
  if (!source) { cb(new Error('文件不可用')); return; }
  if (!hasExtractor()) {
    cb(new Error('文档文字提取未就绪'));
    return;
  }
  extractor(source, function (err, text) {
    if (err) { cb(err); return; }
    if (!text || !String(text).trim()) {
      cb(new Error('未能提取到文字，建议改用截图上传'));
      return;
    }
    cb(null, String(text));
  });
}

module.exports = {
  setExtractor: setExtractor,
  hasExtractor: hasExtractor,
  extractText: extractText,
};
