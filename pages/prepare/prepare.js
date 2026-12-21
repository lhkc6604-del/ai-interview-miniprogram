const bank = require('../../utils/question-bank.js');
const app = getApp();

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

  onShow: function () {
    const draft = app.globalData.resumeDraft;
    if (draft && draft.confirmed) {
      this.setData({
        resumeName: draft.displayName || draft.name,
        resumeKind: draft.kind,
      });
    } else {
      this.setData({ resumeName: '', resumeKind: '' });
    }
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

  // 上传简历：唯一入口，统一从微信聊天会话选择（图片 / PDF / Word 等）
  chooseResume: function () {
    wx.chooseMessageFile({
      count: 1,
      type: 'all',
      success: function (res) {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        const name = file.name || '简历';
        const isImage = file.type === 'image' || /\.(png|jpe?g|gif|webp|bmp|heic)$/i.test(name);
        app.globalData.resumeDraft = {
          kind: isImage ? 'image' : 'file',
          name: name,
          displayName: name,
          path: file.path || '',
          size: file.size || 0,
          remark: '',
          tags: [],
          confirmed: false,
        };
        // 图片走识别链路，文档走预览确认页
        wx.navigateTo({
          url: isImage
            ? '/pages/resume-recognizing/resume-recognizing'
            : '/pages/resume-confirm/resume-confirm',
        });
      },
      fail: function (err) {
        if (err && err.errMsg && err.errMsg.indexOf('cancel') >= 0) return;
        wx.showToast({ title: '选择失败，请重试', icon: 'none' });
      },
    });
  },

  clearResume: function () {
    app.globalData.resumeDraft = null;
    app.globalData.resumeProfile = null;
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
