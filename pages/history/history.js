const historyStore = require('../../utils/history-store.js');
const ai = require('../../utils/ai-engine.js');

Page({
  data: {
    records: [],
    stats: { count: 0, best: 0, average: 0 },
    showDeleteModal: false,
    pendingDeleteId: '',
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    this.refresh();
  },

  refresh: function () {
    const records = historyStore.list().map(function (item) {
      return {
        id: item.id,
        date: item.date,
        positionName: item.positionName,
        difficultyName: item.difficultyName,
        totalScore: item.totalScore,
        grade: item.grade,
        durationText: ai.formatDuration(item.durationSec),
        answeredCount: item.answeredCount,
      };
    });
    this.setData({
      records: records,
      stats: historyStore.stats(),
    });
  },

  openReport: function (event) {
    const id = event.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/report/report?id=' + id });
  },

  requestDelete: function (event) {
    const id = event.currentTarget.dataset.id;
    this.setData({ showDeleteModal: true, pendingDeleteId: id });
  },

  cancelDelete: function () {
    this.setData({ showDeleteModal: false, pendingDeleteId: '' });
  },

  noop: function () {},

  confirmDelete: function () {
    const result = historyStore.remove(this.data.pendingDeleteId);
    this.setData({ showDeleteModal: false, pendingDeleteId: '' });
    if (result.error) {
      wx.showToast({ title: '删除失败，请重试', icon: 'none' });
      return;
    }
    wx.showToast({ title: '已删除', icon: 'success' });
    this.refresh();
  },

  goPractice: function () {
    wx.switchTab({ url: '/pages/index/index' });
  },
});
