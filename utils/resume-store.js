// 简历本地存档：用户确认使用的简历保存在本机，下次进入准备页可直接复用，无需重复上传。
// 小程序端用 wx.setStorageSync，H5 预览端用同结构 localStorage（见 preview/sync-data.js 的 wx 垫片）。
// 两端共用本模块，数据结构保持一致。

var KEY = 'savedResume';

function nowText() {
  var d = new Date();
  function p(n) { return n < 10 ? '0' + n : '' + n; }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
    + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 读取已保存简历；无记录或结构异常返回 null
function load() {
  try {
    var raw = wx.getStorageSync(KEY);
    if (!raw) return null;
    if (typeof raw === 'string') raw = JSON.parse(raw);
    if (!raw || !raw.profile) return null;
    return raw;
  } catch (e) {
    return null;
  }
}

// 保存：record 结构 { profile, draft, fileName, fileKind, confirmedAt, sections }
function save(record) {
  try {
    wx.setStorageSync(KEY, record);
    return true;
  } catch (e) {
    return false;
  }
}

function clear() {
  try {
    wx.removeStorageSync(KEY);
    return true;
  } catch (e) {
    return false;
  }
}

// 由资料页的 profile + draft 构造存档记录
function buildRecord(profile, draft) {
  profile = profile || {};
  draft = draft || {};
  var name = (profile.name || '').trim() || '我的简历';
  var displayName = draft.displayName || draft.name || (name + '的简历');
  return {
    profile: profile,
    draft: {
      kind: draft.kind || 'image',
      name: draft.name || displayName,
      displayName: displayName,
      path: draft.path || '',
      url: draft.url || '',
      imagePath: draft.imagePath || profile.imagePath || '',
      remark: (profile.summary || '').slice(0, 200),
      tags: (profile.skills || []).slice(),
      confirmed: true,
    },
    fileName: draft.name || displayName,
    fileKind: draft.kind || 'image',
    displayName: displayName,
    confirmedAt: nowText(),
    sections: 0,
  };
}

function sectionCount(record) {
  if (!record) return 0;
  if (typeof record.sections === 'number') return record.sections;
  try {
    var parser = require('./resume-parser.js');
    return parser.buildSections(record.profile || {}).length;
  } catch (e) {
    return 0;
  }
}

module.exports = {
  KEY: KEY,
  load: load,
  save: save,
  clear: clear,
  buildRecord: buildRecord,
  sectionCount: sectionCount,
};
