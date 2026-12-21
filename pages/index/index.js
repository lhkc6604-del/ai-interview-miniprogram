const bank = require('../../utils/question-bank.js');

Page({
  data: {
    view: 'home',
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
  },

  openSimulate: function () {
    wx.navigateTo({ url: '/pages/prepare/prepare' });
  },

  openPractice: function () {
    wx.navigateTo({ url: '/pages/practice-prepare/practice-prepare' });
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
