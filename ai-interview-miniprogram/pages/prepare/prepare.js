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
    resumeKind: '',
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

  // 单入口：从微信聊天选文件/图片，按后缀自动识别类型
  chooseResume: function () {
    const that = this;
    wx.chooseMessageFile({
      count: 1,
      type: 'all',
      success: function (res) {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        const name = file.name || '';
        const ext = (name.split('.').pop() || '').toLowerCase();
        const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'heic'];
        const isImage = imageExts.indexOf(ext) >= 0 || (file.type && file.type.indexOf('image') >= 0);
        that.setData({
          resumeName: name || (isImage ? '简历截图.png' : '简历文件'),
          resumeKind: isImage ? 'image' : 'file',
        });
        wx.showToast({ title: isImage ? '截图已识别' : '文件已识别', icon: 'success' });
      },
      fail: function (err) {
        if (err && err.errMsg && err.errMsg.indexOf('cancel') >= 0) return;
        wx.showToast({ title: '选择失败，请重试', icon: 'none' });
      },
    });
  },

  clearResume: function () {
    this.setData({ resumeName: '', resumeKind: '' });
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
