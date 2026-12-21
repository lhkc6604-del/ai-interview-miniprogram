const bank = require('../../utils/question-bank.js');
const practical = require('../../utils/practical-engine.js');
const app = getApp();

Page({
  data: {
    groups: bank.POSITION_GROUPS,
    activeGroupId: 'tech',
    activeChildren: bank.POSITION_GROUPS[0].children,
    selectedGroupId: '',
    selectedChildId: '',
    selectedPositionName: '',
    selectedBank: '',
    showPicker: false,
    jd: '',
    jdLength: 0,
    questionCount: 5,
    countOptions: [3, 5, 8],
    resumeName: '',
    hasResume: false,
    profileSummary: '',
    cloudReady: false,
  },

  onLoad: function () {
    const cloud = require('../../utils/cloud-client.js');
    this.setData({ cloudReady: cloud.isReady() && practical.hasChat() });
  },

  onShow: function () {
    const profile = app.globalData.resumeProfile;
    const draft = app.globalData.resumeDraft;
    if (profile) {
      const summary = practical.profileToText(profile).split('\n').slice(0, 3).join(' · ');
      this.setData({
        hasResume: true,
        resumeName: profile.name || (draft && draft.displayName) || '已识别简历',
        profileSummary: summary,
      });
    } else {
      this.setData({ hasResume: false, resumeName: '', profileSummary: '' });
    }
  },

  // 岗位选择
  openPicker: function () {
    const gid = this.data.selectedGroupId || this.data.activeGroupId;
    const group = bank.findGroup(gid) || bank.POSITION_GROUPS[0];
    this.setData({ activeGroupId: group.id, activeChildren: group.children, showPicker: true });
  },
  closePicker: function () { this.setData({ showPicker: false }); },
  noop: function () {},
  selectGroup: function (e) {
    const group = bank.findGroup(e.currentTarget.dataset.id);
    if (!group) return;
    this.setData({ activeGroupId: group.id, activeChildren: group.children });
  },
  selectChild: function (e) {
    const child = bank.findChild(this.data.activeGroupId, e.currentTarget.dataset.id);
    const group = bank.findGroup(this.data.activeGroupId);
    if (!child || !group) return;
    this.setData({
      selectedGroupId: group.id,
      selectedChildId: child.id,
      selectedPositionName: child.name,
      selectedBank: child.bank,
      showPicker: false,
    });
  },

  onJDInput: function (e) {
    const v = e.detail.value || '';
    this.setData({ jd: v, jdLength: v.length });
  },

  setCount: function (e) {
    this.setData({ questionCount: Number(e.currentTarget.dataset.n) });
  },

  goUpload: function () {
    wx.navigateTo({ url: '/pages/prepare/prepare' });
  },

  start: function () {
    if (!this.data.selectedBank) {
      wx.showToast({ title: '请先选择岗位', icon: 'none' });
      this.openPicker();
      return;
    }
    if (!this.data.hasResume) {
      wx.showModal({
        title: '还没有简历',
        content: '实战面试会结合你的简历定制题目。建议先上传简历；不上传也能开始，AI 将只根据岗位和 JD 出题。',
        confirmText: '去上传', cancelText: '直接开始',
        confirmColor: '#6b8e23',
        success: (res) => {
          if (res.confirm) this.goUpload();
          else this.doStart();
        },
      });
      return;
    }
    this.doStart();
  },

  doStart: function () {
    // JD 与简历信息通过 globalData 传递（内容较长，不走 URL），先写再跳
    app.globalData.practiceJD = this.data.jd || '';
    app.globalData.practiceProfile = app.globalData.resumeProfile || null;
    const params = [
      'position=' + this.data.selectedBank,
      'label=' + encodeURIComponent(this.data.selectedPositionName),
      'count=' + this.data.questionCount,
    ];
    wx.navigateTo({
      url: '/pages/practice-interview/practice-interview?' + params.join('&'),
    });
  },
});
