const historyStore = require('../../utils/history-store.js');
const ai = require('../../utils/ai-engine.js');

Page({
  data: {
    record: null,
    durationText: '00:00',
    loadFailed: false,
    saveFailed: false,
    positionId: 'frontend',
    difficultyId: 'basic',
  },

  onLoad: function (options) {
    const app = getApp();
    let record = options.id ? historyStore.get(options.id) : null;
    if (!record) record = app.globalData.lastReport || null;

    if (!record) {
      this.setData({ loadFailed: true });
      return;
    }

    const params = app.globalData.lastParams || {};
    this.setData({
      record: record,
      durationText: ai.formatDuration(record.durationSec),
      saveFailed: options.saveFailed === '1',
      positionId: params.position || record.positionId || 'frontend',
      difficultyId: params.difficulty || record.difficultyId || 'basic',
    });
  },

  toggleReview: function (event) {
    const index = Number(event.currentTarget.dataset.index);
    const record = this.data.record;
    if (!record || !record.reviews[index]) return;
    const patch = {};
    patch['reviews[' + index + '].expanded'] = !record.reviews[index].expanded;
    this.setData(patch);
  },

  practiceAgain: function () {
    wx.redirectTo({
      url: '/pages/interview/interview?position=' + this.data.positionId + '&difficulty=' + this.data.difficultyId,
    });
  },

  goHome: function () {
    wx.switchTab({ url: '/pages/index/index' });
  },
});
