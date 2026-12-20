const bank = require('../../utils/question-bank.js');
const historyStore = require('../../utils/history-store.js');

Page({
  data: {
    view: 'home',
    stats: { count: 0, best: 0, average: 0 },
    positions: bank.POSITIONS,
    difficulties: bank.DIFFICULTIES,
    selectedPosition: 'frontend',
    selectedDifficulty: 'basic',
    questionCount: 5,
    minutes: 8,
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.setData({ stats: historyStore.stats() });
  },

  openSimulate: function () {
    const difficulty = bank.findDifficulty(this.data.selectedDifficulty);
    this.setData({
      view: 'setup',
      questionCount: difficulty ? difficulty.count : 5,
      minutes: difficulty ? difficulty.minutes : 8,
    });
  },

  openPractice: function () {
    wx.showModal({
      title: '实战面试',
      content: '实战面试会结合简历与 JD 定制真实场景，需要接入云 AI 能力。当前版本可先用「模拟面试」开口练习。',
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#6b8e23',
    });
  },

  backHome: function () {
    this.setData({ view: 'home' });
  },

  selectPosition: function (event) {
    this.setData({ selectedPosition: event.currentTarget.dataset.id });
  },

  selectDifficulty: function (event) {
    this.setData({ selectedDifficulty: event.currentTarget.dataset.id });
    const difficulty = bank.findDifficulty(event.currentTarget.dataset.id);
    this.setData({
      questionCount: difficulty ? difficulty.count : 5,
      minutes: difficulty ? difficulty.minutes : 8,
    });
  },

  startInterview: function () {
    const position = bank.findPosition(this.data.selectedPosition);
    const difficulty = bank.findDifficulty(this.data.selectedDifficulty);
    if (!position || !difficulty) {
      wx.showToast({ title: '请选择面试岗位', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: '/pages/interview/interview?position=' + position.id + '&difficulty=' + difficulty.id,
    });
  },
});
