const app = getApp();
const parser = require('../../utils/resume-parser.js');
const resumeStore = require('../../utils/resume-store.js');

Page({
  data: {
    profile: {},
    sections: [],
    isManual: false,
    imagePath: '',
    sourceTip: '',
  },

  onLoad: function () {
    const profile = app.globalData.resumeProfile;
    if (!profile) {
      wx.showToast({ title: '未找到识别结果', icon: 'none' });
      setTimeout(function () { wx.navigateBack(); }, 800);
      return;
    }
    this.setData({
      profile: profile,
      sections: parser.buildSections(profile),
      isManual: profile.source === 'manual',
      imagePath: profile.imagePath || '',
      sourceTip: profile.source === 'manual' ? '手动填写模式' : 'AI 已从简历中提取以下板块',
    });
  },

  // 从编辑页返回后，重新按最新 profile 生成板块摘要
  onShow: function () {
    const profile = app.globalData.resumeProfile;
    if (profile) this.setData({ sections: parser.buildSections(profile) });
  },

  previewResume: function () {
    const imagePath = this.data.imagePath;
    if (imagePath) {
      wx.previewImage({ current: imagePath, urls: [imagePath] });
      return;
    }
    // PDF/文档：打开原文件预览
    const draft = app.globalData.resumeDraft || {};
    if (draft.path) {
      wx.openDocument({
        filePath: draft.path,
        showMenu: true,
        fail: function () { wx.showToast({ title: '此格式暂不支持预览', icon: 'none' }); },
      });
      return;
    }
    wx.showToast({ title: '原件不可用', icon: 'none' });
  },

  openSection: function (e) {
    const key = e.currentTarget.dataset.key;
    if (!key) return;
    wx.navigateTo({
      url: '/pages/resume-section-edit/resume-section-edit?key=' + key,
    });
  },

  confirmUse: function () {
    const profile = Object.assign({}, app.globalData.resumeProfile || this.data.profile);
    if (!(profile.name || '').trim()) {
      wx.showToast({ title: '请先在「基本信息」填写姓名', icon: 'none' });
      return;
    }
    profile.name = profile.name.trim();
    app.globalData.resumeProfile = profile;

    const draft = Object.assign({}, app.globalData.resumeDraft || {}, {
      kind: 'image',
      name: profile.name + '的简历',
      displayName: profile.name + '的简历',
      remark: (profile.summary || '').slice(0, 200),
      tags: (profile.skills || []).slice(),
      confirmed: true,
    });
    app.globalData.resumeDraft = draft;

    // 写入本机存档：下次进入准备页可直接复用，无需二次上传
    const record = resumeStore.buildRecord(profile, draft);
    record.sections = parser.buildSections(profile).length;
    resumeStore.save(record);

    wx.showToast({ title: '简历已保存', icon: 'success' });
    setTimeout(function () { wx.navigateBack(); }, 600);
  },

  reUpload: function () {
    app.globalData.resumeDraft = null;
    app.globalData.resumeProfile = null;
    wx.navigateBack();
  },

  removeResume: function () {
    wx.showModal({
      title: '删除简历',
      content: '确定删除这份简历吗？',
      confirmColor: '#c0392b',
      success: function (res) {
        if (!res.confirm) return;
        resumeStore.clear();
        app.globalData.resumeDraft = null;
        app.globalData.resumeProfile = null;
        wx.showToast({ title: '已删除', icon: 'success' });
        setTimeout(function () { wx.navigateBack(); }, 500);
      },
    });
  },
});
