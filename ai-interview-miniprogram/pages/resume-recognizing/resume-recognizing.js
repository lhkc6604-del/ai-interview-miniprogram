const app = getApp();
const parser = require('../../utils/resume-parser.js');
const pdfText = require('../../utils/pdf-text.js');

Page({
  data: {
    phase: 'recognizing',   // recognizing | failed
    progress: 8,
    tip: '正在读取简历截图…',
    failReason: '',
  },

  mapError: function (err) {
    const msg = String((err && (err.message || err.errMsg)) || err || '');
    if (msg.indexOf('login') >= 0 || msg.indexOf('登录') >= 0) {
      return 'AI 识别需要先登录，请登录后重试，或选择手动填写。';
    }
    if (msg.indexOf('quota') >= 0 || msg.indexOf('额度') >= 0) {
      return 'AI 识别额度暂时用完，请稍后重试，或选择手动填写。';
    }
    if (msg.indexOf('网络') >= 0 || msg.indexOf('network') >= 0) {
      return '网络连接失败，请检查网络后重试。';
    }
    return '识别失败：' + msg.slice(0, 60);
  },

  onLoad: function () {
    const draft = app.globalData.resumeDraft;
    if (!draft || !draft.path) {
      this.setData({ phase: 'failed', failReason: '简历文件不可用，请重新上传。' });
      return;
    }

    const that = this;
    const isDoc = draft.kind === 'file' && !draft.text && !draft.base64;
    const tips = isDoc ? [
      '正在读取简历文档…',
      '正在提取文档中的文字…',
      '正在识别简历中的各大项…',
      '正在整理各项描述内容…',
    ] : [
      '正在读取简历截图…',
      '正在识别简历中的各大项…',
      '正在提取每个大项的描述…',
      '正在整理识别结果…',
    ];
    let tipIndex = 0;

    this.setData({ tip: tips[0] });
    this.progressTimer = setInterval(function () {
      const current = that.data.progress;
      if (current < 88) {
        that.setData({ progress: current + Math.ceil((88 - current) * 0.2) });
      }
    }, 220);

    this.tipTimer = setInterval(function () {
      tipIndex = Math.min(tipIndex + 1, tips.length - 1);
      that.setData({ tip: tips[tipIndex] });
    }, 460);

    // isTextDoc=true 表示当前走文本链路（PDF 文字层），质量不达标时小程序无法转图片，引导改传截图
    const runParse = function (isTextDoc) {
      parser.parseResume(draft, function (err, profile, meta) {
        that.clearTimers();
        if (err) {
          that.setData({ phase: 'failed', failReason: that.mapError(err) });
          return;
        }
        // 质量校验：只提到空标题/极少内容时，不展示空结果，给出可操作的提示
        if (parser.isProfileUsable && !parser.isProfileUsable(profile)) {
          that.setData({
            phase: 'failed',
            failReason: isTextDoc
              ? '这份 PDF 的文字层无法读取正文。请用手机截图后上传截图，识别效果一样。'
              : '没能从简历里读出有效内容，请上传更清晰的 PDF 或截图。',
          });
          return;
        }
        const result = Object.assign({}, profile, {
          source: (meta && meta.source === 'text') ? 'file' : 'image',
          imagePath: draft.kind === 'image' ? draft.path : '',
          imageName: draft.name,
          recognizedBy: (meta && meta.isReal) ? 'ai' : 'mock',
          fileKind: draft.kind,
        });
        app.globalData.resumeProfile = result;
        that.setData({ progress: 100, tip: '识别完成，正在整理结果…' });
        setTimeout(function () {
          wx.redirectTo({ url: '/pages/resume-profile/resume-profile' });
        }, 320);
      });
    };

    if (isDoc) {
      pdfText.extractText(
        { path: draft.path, base64: draft.base64, mime: draft.mime, name: draft.name },
        function (err, text) {
          if (err) {
            that.clearTimers();
            that.setData({ phase: 'failed', failReason: that.mapError(err) });
            return;
          }
          // 图片型 PDF（扫描件/截图转PDF）没有文字层：提取为空会识别空白。
          // 小程序端渲染图片成本较高，明确引导用户改用截图上传。
          if (!String(text || '').trim()) {
            that.clearTimers();
            that.setData({
              phase: 'failed',
              failReason: '这份 PDF 是图片版，没有可读取的文字。请用手机截图后上传截图，识别效果一样。',
            });
            return;
          }
          draft.text = text;
          app.globalData.resumeDraft = draft;
          runParse(true);
        }
      );
    } else {
      runParse(false);
    }
  },

  onUnload: function () {
    this.clearTimers();
  },

  clearTimers: function () {
    if (this.progressTimer) { clearInterval(this.progressTimer); this.progressTimer = null; }
    if (this.tipTimer) { clearInterval(this.tipTimer); this.tipTimer = null; }
  },

  goProfileManual: function () {
    const draft = app.globalData.resumeDraft || {};
    app.globalData.resumeProfile = Object.assign(parser.emptyProfile(), {
      source: 'manual',
      imagePath: draft.path || '',
      imageName: draft.name || '',
    });
    wx.redirectTo({ url: '/pages/resume-profile/resume-profile' });
  },

  reUpload: function () {
    app.globalData.resumeDraft = null;
    wx.navigateBack();
  },
});
