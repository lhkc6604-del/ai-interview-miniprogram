const bank = require('../../utils/question-bank.js');

Page({
  data: {
    groups: bank.POSITION_GROUPS,
    difficulties: bank.DIFFICULTIES,
    activeGroupId: 'tech',
    activeChildren: bank.POSITION_GROUPS[0].children,
    selectedGroupId: '',
    selectedChildId: '',
    selectedPositionName: '',
    selectedBank: '',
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
    const gid = this.data.selectedGroupId || this.data.activeGroupId;
    const group = bank.findGroup(gid) || bank.POSITION_GROUPS[0];
    this.setData({
      activeGroupId: group.id,
      activeChildren: group.children,
      showPicker: true,
    });
  },

  closePicker: function () {
    this.setData({ showPicker: false });
  },

  noop: function () {},

  clearPicked: function () {
    this.setData({
      selectedGroupId: '',
      selectedChildId: '',
      selectedPositionName: '',
      selectedBank: '',
    });
  },

  selectGroup: function (event) {
    const gid = event.currentTarget.dataset.id;
    const group = bank.findGroup(gid);
    if (!group) return;
    this.setData({ activeGroupId: gid, activeChildren: group.children });
  },

  selectChild: function (event) {
    const cid = event.currentTarget.dataset.id;
    const child = bank.findChild(this.data.activeGroupId, cid);
    if (!child) return;
    const group = bank.findGroup(this.data.activeGroupId);
    const difficulty = bank.findDifficulty(this.data.selectedDifficulty);
    this.setData({
      selectedGroupId: group.id,
      selectedChildId: child.id,
      selectedPositionName: child.name,
      selectedBank: child.bank,
      questionCount: difficulty ? difficulty.count : 5,
      minutes: difficulty ? difficulty.minutes : 8,
    });
  },

  chooseResume: function () {
    const that = this;
    wx.showActionSheet({
      itemList: ['微信聊天文件 / PDF', '相册截图 / 拍照'],
      success: function (res) {
        if (res.tapIndex === 0) that.chooseResumeFile();
        else if (res.tapIndex === 1) that.chooseResumeImage();
      },
      fail: function (err) {
        if (err && err.errMsg && err.errMsg.indexOf('cancel') >= 0) return;
      },
    });
  },

  // 微信聊天文件（PDF / Word / TXT 等）
  chooseResumeFile: function () {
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

  // 相册截图 / 拍照
  chooseResumeImage: function () {
    const that = this;
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: function (res) {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        that.setData({ resumeName: '简历截图_' + Date.now() + '.png' });
        wx.showToast({ title: '截图已选择', icon: 'success' });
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
    if (!this.data.selectedBank) {
      this.setData({ showPicker: true });
      wx.showToast({ title: '请先选择岗位', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: '/pages/interview/interview?position=' + this.data.selectedBank
        + '&difficulty=' + this.data.selectedDifficulty
        + '&label=' + encodeURIComponent(this.data.selectedPositionName),
    });
  },
});
