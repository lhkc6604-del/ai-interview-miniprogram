const app = getApp();
const parser = require('../../utils/resume-parser.js');

Page({
  data: {
    profile: {},
    genderOptions: parser.GENDER_OPTIONS,
    educationOptions: parser.EDUCATION_OPTIONS,
    skillOptions: parser.SKILL_OPTIONS,
    genderIndex: 0,
    educationIndex: 1,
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
    const genderIndex = parser.GENDER_OPTIONS.indexOf(profile.gender || '');
    const educationIndex = parser.EDUCATION_OPTIONS.indexOf(profile.education || '');
    this.setData({
      profile: profile,
      genderIndex: genderIndex >= 0 ? genderIndex : 0,
      educationIndex: educationIndex >= 0 ? educationIndex : 1,
      isManual: profile.source === 'manual',
      imagePath: profile.imagePath || '',
      sourceTip: profile.source === 'manual' ? '手动填写模式' : 'AI 已从截图中提取以下信息',
    });
  },

  onFieldInput: function (e) {
    const field = e.currentTarget.dataset.field;
    const next = Object.assign({}, this.data.profile);
    next[field] = e.detail.value;
    this.setData({ profile: next });
  },

  onGenderChange: function (e) {
    const index = Number(e.detail.value);
    const next = Object.assign({}, this.data.profile);
    next.gender = parser.GENDER_OPTIONS[index];
    this.setData({ profile: next, genderIndex: index });
  },

  onEducationChange: function (e) {
    const index = Number(e.detail.value);
    const next = Object.assign({}, this.data.profile);
    next.education = parser.EDUCATION_OPTIONS[index];
    this.setData({ profile: next, educationIndex: index });
  },

  toggleSkill: function (e) {
    const skill = e.currentTarget.dataset.skill;
    const skills = (this.data.profile.skills || []).slice();
    const idx = skills.indexOf(skill);
    if (idx >= 0) skills.splice(idx, 1);
    else skills.push(skill);
    const next = Object.assign({}, this.data.profile);
    next.skills = skills;
    this.setData({ profile: next });
  },

  previewResume: function () {
    if (!this.data.imagePath) {
      wx.showToast({ title: '原图不可用', icon: 'none' });
      return;
    }
    wx.previewImage({ current: this.data.imagePath, urls: [this.data.imagePath] });
  },

  confirmUse: function () {
    const profile = Object.assign({}, this.data.profile);
    if (!(profile.name || '').trim()) {
      wx.showToast({ title: '请填写姓名', icon: 'none' });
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

    wx.showToast({ title: '简历已确认', icon: 'success' });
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
        app.globalData.resumeDraft = null;
        app.globalData.resumeProfile = null;
        wx.showToast({ title: '已删除', icon: 'success' });
        setTimeout(function () { wx.navigateBack(); }, 500);
      },
    });
  },
});
