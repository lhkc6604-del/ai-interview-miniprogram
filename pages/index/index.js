const bank = require('../../utils/question-bank.js');
const historyStore = require('../../utils/history-store.js');

Page({
  data: {
    greeting: '你好，准备开始练习了吗？',
    positions: bank.POSITIONS,
    difficulties: bank.DIFFICULTIES,
    selectedPosition: 'frontend',
    selectedDifficulty: 'basic',
    stats: { count: 0, best: 0, average: 0 },
    questionCount: 5,
    minutes: 8,
  },

  onLoad: function () {
    const hour = new Date().getHours();
    let prefix = '晚上好';
    if (hour < 6) prefix = '夜深了';
    else if (hour < 12) prefix = '早上好';
    else if (hour < 18) prefix = '下午好';
    this.setData({ greeting: prefix + '，准备开始练习了吗？' });
  },

  onShow: function () {
    this.setData({ stats: historyStore.stats() });
    this.updateMeta();
  },

  updateMeta: function () {
    const difficulty = bank.findDifficulty(this.data.selectedDifficulty);
    this.setData({
      questionCount: difficulty ? difficulty.count : 5,
      minutes: difficulty ? difficulty.minutes : 8,
    });
  },

  selectPosition: function (event) {
    this.setData({ selectedPosition: event.currentTarget.dataset.id });
  },

  selectDifficulty: function (event) {
    this.setData({ selectedDifficulty: event.currentTarget.dataset.id });
    this.updateMeta();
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

  goHistory: function () {
    wx.switchTab({ url: '/pages/history/history' });
  },
});
