const app = getApp();
const parser = require('../../utils/resume-parser.js');

Page({
  data: {
    sectionKey: '',
    title: '',
    // real 模式：真实大项，编辑标题 + items 多条描述
    editType: 'legacy',
    secIndex: -1,
    secTitle: '',
    items: [],            // [{ value }]
    // legacy 模式：固定字段
    fields: [],           // { key, label, type, placeholder, options, value, pickerIndex }
    dirty: false,
  },

  onLoad: function (options) {
    const key = options.key || '';
    const profile = app.globalData.resumeProfile;
    const section = parser.getSectionForEdit(profile, key);
    if (!profile || !section) {
      wx.showToast({ title: '板块不存在', icon: 'none' });
      setTimeout(function () { wx.navigateBack(); }, 800);
      return;
    }

    if (section.type === 'real') {
      // 真实大项：标题 + 多条描述
      const items = (section.items.length ? section.items : ['']).map(function (v) { return { value: v }; });
      this.setData({
        sectionKey: key,
        title: section.title,
        editType: 'real',
        secIndex: section.index,
        secTitle: section.title,
        items: items,
        dirty: false,
      });
      wx.setNavigationBarTitle({ title: section.title });
    } else {
      // 旧固定字段板块
      const that = this;
      const def = section.def;
      const fields = def.fields.map(function (f) {
        const value = profile[f.key];
        let optionsList = [];
        let pickerIndex = 0;
        if (f.options) {
          optionsList = parser.resolveOptions(f.options) || [];
          if (f.type === 'picker') {
            const idx = optionsList.indexOf(Array.isArray(value) ? '' : value);
            pickerIndex = idx >= 0 ? idx : 0;
          }
        }
        return {
          key: f.key,
          label: f.label,
          type: f.type,
          placeholder: f.placeholder || '',
          options: optionsList,
          value: Array.isArray(value) ? value.slice() : (value || ''),
          pickerIndex: pickerIndex,
        };
      });
      this.setData({
        sectionKey: key,
        title: def.title,
        editType: 'legacy',
        fields: fields,
        dirty: false,
      });
      wx.setNavigationBarTitle({ title: def.title });
    }
  },

  // 真实大项：标题输入
  onTitleInput: function (e) {
    this.setData({ secTitle: e.detail.value, dirty: true });
  },

  // 真实大项：某条描述输入
  onItemInput: function (e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const items = this.data.items.slice();
    items[idx].value = e.detail.value;
    this.setData({ items: items, dirty: true });
  },

  // 真实大项：新增一条描述
  addItem: function () {
    const items = this.data.items.slice();
    items.push({ value: '' });
    this.setData({ items: items, dirty: true });
  },

  // 真实大项：删除一条描述
  removeItem: function (e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const items = this.data.items.slice();
    if (items.length <= 1) {
      wx.showToast({ title: '至少保留一条', icon: 'none' });
      return;
    }
    items.splice(idx, 1);
    this.setData({ items: items, dirty: true });
  },

  // 旧板块字段输入
  onFieldInput: function (e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const val = e.detail.value;
    const fields = this.data.fields.slice();
    fields[idx].value = val;
    this.setData({ fields: fields, dirty: true });
  },

  onPickerChange: function (e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const pickerIndex = Number(e.detail.value);
    const fields = this.data.fields.slice();
    fields[idx].pickerIndex = pickerIndex;
    fields[idx].value = fields[idx].options[pickerIndex];
    this.setData({ fields: fields, dirty: true });
  },

  toggleTag: function (e) {
    const idx = Number(e.currentTarget.dataset.idx);
    const tag = e.currentTarget.dataset.tag;
    const fields = this.data.fields.slice();
    const arr = (fields[idx].value || []).slice();
    const pos = arr.indexOf(tag);
    if (pos >= 0) arr.splice(pos, 1);
    else arr.push(tag);
    fields[idx].value = arr;
    this.setData({ fields: fields, dirty: true });
  },

  saveSection: function () {
    const profile = Object.assign({}, app.globalData.resumeProfile || {});
    if (this.data.editType === 'real') {
      const idx = this.data.secIndex;
      if (!Array.isArray(profile.sections)) profile.sections = [];
      const title = (this.data.secTitle || '').trim() || '未命名板块';
      const items = this.data.items
        .map(function (it) { return (it.value || '').trim(); })
        .filter(Boolean);
      profile.sections[idx] = { title: title, items: items };
      // 同步兼容字段：若第一个板块疑似基础信息，尝试回填 name
      app.globalData.resumeProfile = profile;
    } else {
      this.data.fields.forEach(function (f) { profile[f.key] = f.value; });
      app.globalData.resumeProfile = profile;
    }
    wx.showToast({ title: '已保存', icon: 'success' });
    setTimeout(function () { wx.navigateBack(); }, 500);
  },
});
