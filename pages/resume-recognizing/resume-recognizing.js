const app = getApp();
const parser = require('../../utils/resume-parser.js');

Page({
  data: {
    phase: 'recognizing',   // recognizing | failed
    progress: 8,
    tip: '正在读取简历截图…',
  },

  onLoad: function () {
    const draft = app.globalData.resumeDraft;
    if (!draft || !draft.path) {
      this.setData({ phase: 'failed' });
      return;
    }

    const that = this;
    const tips = [
      '正在读取简历截图…',
      '正在提取姓名与联系方式…',
      '正在整理教育与工作经历…',
      '正在归纳技能标签…',
    ];
    let tipIndex = 0;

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

    parser.parseResume(draft, function (err, profile) {
      that.clearTimers();
      if (err) {
        that.setData({ phase: 'failed' });
        return;
      }
      const result = Object.assign({}, profile, {
        source: 'image',
        imagePath: draft.path,
        imageName: draft.name,
      });
      app.globalData.resumeProfile = result;
      that.setData({ progress: 100, tip: '识别完成，正在整理结果…' });
      setTimeout(function () {
        wx.redirectTo({ url: '/pages/resume-profile/resume-profile' });
      }, 320);
    });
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
