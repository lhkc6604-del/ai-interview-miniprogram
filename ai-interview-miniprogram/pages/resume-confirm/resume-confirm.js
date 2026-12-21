const app = getApp();

const TAG_OPTIONS = ['应届生', '1-3年', '3-5年', '5年以上', '技术岗', '产品岗', '运营岗', '设计岗'];

Page({
  data: {
    draft: null,
    displayName: '',
    remark: '',
    tags: [],
    tagOptions: TAG_OPTIONS,
    isImage: false,
  },

  onLoad: function () {
    const draft = app.globalData.resumeDraft;
    if (!draft) {
      wx.showToast({ title: '未找到简历', icon: 'none' });
      setTimeout(function () { wx.navigateBack(); }, 800);
      return;
    }
    this.setData({
      draft: draft,
      displayName: draft.displayName || draft.name || '',
      remark: draft.remark || '',
      tags: draft.tags || [],
      isImage: draft.kind === 'image',
    });
  },

  onDisplayNameInput: function (e) {
    this.setData({ displayName: e.detail.value });
  },

  onRemarkInput: function (e) {
    this.setData({ remark: e.detail.value });
  },

  toggleTag: function (e) {
    const tag = e.currentTarget.dataset.tag;
    const tags = this.data.tags.slice();
    const idx = tags.indexOf(tag);
    if (idx >= 0) tags.splice(idx, 1);
    else tags.push(tag);
    this.setData({ tags: tags });
  },

  previewResume: function () {
    const draft = this.data.draft;
    if (!draft || !draft.path) {
      wx.showToast({ title: '预览不可用', icon: 'none' });
      return;
    }
    const that = this;
    if (draft.kind === 'image') {
      wx.previewImage({ current: draft.path, urls: [draft.path] });
    } else {
      wx.openDocument({
        filePath: draft.path,
        showMenu: true,
        fail: function () {
          wx.showToast({ title: '此格式暂不支持预览', icon: 'none' });
        },
      });
    }
  },

  confirmUse: function () {
    const draft = app.globalData.resumeDraft;
    if (!draft) return;
    draft.displayName = (this.data.displayName || draft.name || '').trim();
    draft.remark = (this.data.remark || '').trim();
    draft.tags = this.data.tags.slice();
    draft.confirmed = true;
    app.globalData.resumeDraft = draft;
    wx.showToast({ title: '简历已确认', icon: 'success' });
    setTimeout(function () { wx.navigateBack(); }, 600);
  },

  reUpload: function () {
    app.globalData.resumeDraft = null;
    wx.navigateBack();
  },

  removeResume: function () {
    const that = this;
    wx.showModal({
      title: '删除简历',
      content: '确定删除这份简历吗？',
      confirmColor: '#c0392b',
      success: function (res) {
        if (!res.confirm) return;
        app.globalData.resumeDraft = null;
        wx.showToast({ title: '已删除', icon: 'success' });
        setTimeout(function () { wx.navigateBack(); }, 500);
      },
    });
  },
});
