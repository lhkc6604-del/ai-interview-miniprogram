const app = getApp();
const parser = require('../../utils/resume-parser.js');

Page({
  data: {
    sectionKey: '',
    title: '',
    fields: [],       // { key, label, type, placeholder, options, value, pickerIndex }
    dirty: false,
  },

  onLoad: function (options) {
    const key = options.key || '';
    const profile = app.globalData.resumeProfile;
    const def = parser.SECTION_DEFS.find(function (d) { return d.key === key; });
    if (!profile || !def) {
      wx.showToast({ title: '板块不存在', icon: 'none' });
      setTimeout(function () { wx.navigateBack(); }, 800);
      return;
    }

    const that = this;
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
      fields: fields,
      dirty: false,
    });
    wx.setNavigationBarTitle({ title: def.title });
  },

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
    this.data.fields.forEach(function (f) { profile[f.key] = f.value; });
    app.globalData.resumeProfile = profile;
    wx.showToast({ title: '已保存', icon: 'success' });
    setTimeout(function () { wx.navigateBack(); }, 500);
  },
});
