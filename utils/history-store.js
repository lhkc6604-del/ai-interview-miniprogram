// 面试记录本地存储层：所有方法不抛异常，返回统一结构，便于后续替换为云端数据层。

const STORAGE_KEY = 'ai_interview_history_v1';
const MAX_RECORDS = 30;

function list() {
  try {
    const value = wx.getStorageSync(STORAGE_KEY);
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function add(record) {
  try {
    const records = list();
    records.unshift(record);
    wx.setStorageSync(STORAGE_KEY, records.slice(0, MAX_RECORDS));
    return { data: record, error: null };
  } catch (error) {
    return { data: null, error: 'CLIENT_EXCEPTION' };
  }
}

function get(id) {
  const records = list();
  for (let i = 0; i < records.length; i += 1) {
    if (records[i].id === id) return records[i];
  }
  return null;
}

function remove(id) {
  try {
    const records = list().filter(function (item) {
      return item.id !== id;
    });
    wx.setStorageSync(STORAGE_KEY, records);
    return { data: records.length, error: null };
  } catch (error) {
    return { data: null, error: 'CLIENT_EXCEPTION' };
  }
}

function clear() {
  try {
    wx.removeStorageSync(STORAGE_KEY);
    return { error: null };
  } catch (error) {
    return { error: 'CLIENT_EXCEPTION' };
  }
}

function stats() {
  const records = list();
  if (!records.length) return { count: 0, best: 0, average: 0 };
  let sum = 0;
  let best = 0;
  for (let i = 0; i < records.length; i += 1) {
    const score = Number(records[i].totalScore) || 0;
    sum += score;
    if (score > best) best = score;
  }
  return { count: records.length, best: best, average: Math.round(sum / records.length) };
}

module.exports = {
  list: list,
  add: add,
  get: get,
  remove: remove,
  clear: clear,
  stats: stats,
};
