const bank = require('../../utils/question-bank.js');

Page({
  data: {
    positions: bank.POSITIONS,
    difficulties: bank.DIFFICULTIES,
    selectedPosition: '',
    selectedPositionName: '',
    selectedDifficulty: 'basic',
    questionCount: 5,
    minutes: 8,
    resumeName: '',
    showPicker: false,
  },

  onLoad: function () {
    const difficulty = bank.findDifficulty('basic');
    this.setData({
      questionCount: difficulty ? difficulty.count : 5,
      minutes: difficulty ? difficulty.minutes : 8,
    });
  },

  openPicker: function () {
    this.setData({ showPicker: true });
  },

  closePicker: function () {
    this.setData({ showPicker: false });
  },

  noop: function () {},

  selectPosition: function (event) {
    const id = event.currentTarget.dataset.id;
    const position = bank.findPosition(id);
    this.setData({
      selectedPosition: id,
      selectedPositionName: position ? position.name : '',
    });
  },

  selectDifficulty: function (event) {
    const id = event.currentTarget.dataset.id;
    const difficulty = bank.findDifficulty(id);
    this.setData({
      selectedDifficulty: id,
      questionCount: difficulty ? difficulty.count : 5,
      minutes: difficulty ? difficulty.minutes : 8,
    });
  },

  chooseResume: function () {
    const that = this;
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      success: function (res) {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        that.setData({ resumeName: file.name });
        wx.showToast({ title: '简历已选择', icon: 'success' });
      },
      fail: function (err) {
        if (err && err.errMsg && err.errMsg.indexOf('cancel') >= 0) return;
        wx.showToast({ title: '选择失败，请重试', icon: 'none' });
      },
    });
  },

  clearResume: function () {
    this.setData({ resumeName: '' });
  },

  startInterview: function () {
    if (!this.data.selectedPosition) {
      this.setData({ showPicker: true });
      wx.showToast({ title: '请先选择岗位', icon: 'none' });
      return;
    }
    const position = bank.findPosition(this.data.selectedPosition);
    const difficulty = bank.findDifficulty(this.data.selectedDifficulty);
    if (!position || !difficulty) {
      wx.showToast({ title: '岗位或难度无效', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: '/pages/interview/interview?position=' + position.id + '&difficulty=' + difficulty.id,
    });
  },
});
