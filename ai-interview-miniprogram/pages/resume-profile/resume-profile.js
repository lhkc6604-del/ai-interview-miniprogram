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
    customCount: 0,
    maxCustom: 3,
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
      sourceTip: profile.source === 'manual' ? '手动填写模式' : 'AI 已按简历原文提取以下大项',
      customCount: parser.countCustomSections(profile),
      maxCustom: parser.MAX_CUSTOM_SECTIONS,
    });
  },

  // 从编辑页返回后，重新按最新 profile 生成板块摘要与计数
  onShow: function () {
    const profile = app.globalData.resumeProfile;
    if (profile) this.setData({
      sections: parser.buildSections(profile),
      customCount: parser.countCustomSections(profile),
    });
  },

  // 新增自定义大项：进入编辑页的新建模式
  addSection: function () {
    const profile = app.globalData.resumeProfile || {};
    if (parser.countCustomSections(profile) >= parser.MAX_CUSTOM_SECTIONS) {
      wx.showToast({ title: '最多新增 ' + parser.MAX_CUSTOM_SECTIONS + ' 个大项', icon: 'none' });
      return;
    }
    wx.navigateTo({
      url: '/pages/resume-section-edit/resume-section-edit?key=new',
    });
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
    // 兼容真实大项结构：姓名不是必填，缺失时用通用名，不阻断确认
    const displayName = (profile.name || '').trim() || '我的简历';
    profile.name = displayName;
    app.globalData.resumeProfile = profile;

    const draft = Object.assign({}, app.globalData.resumeDraft || {}, {
      kind: 'image',
      name: displayName + '的简历',
      displayName: displayName + '的简历',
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
