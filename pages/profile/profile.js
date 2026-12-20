const historyStore = require('../../utils/history-store.js');

Page({
  data: {
    title: '我的',
    subtitle: '管理练习与常用入口',
    displayNickname: '面试练习者',
    displayIntro: '保持练习，每一次都更接近实战',
    avatarText: '练',
    stats: { count: 0, best: 0, average: 0 },
    menuGroups: [
      {
        key: 'content',
        items: [
          { key: 'history', text: '面试记录', path: '/pages/history/history', tab: true },
          { key: 'clear', text: '清除本地记录', path: '' },
        ],
      },
      {
        key: 'system',
        items: [
          { key: 'about', text: '关于 AI 面试', path: '' },
        ],
      },
    ],
  },

  onShow: function () {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 });
    }
    this.setData({ stats: historyStore.stats() });
  },

  handleMenuTap: function (event) {
    const dataset = event && event.currentTarget ? event.currentTarget.dataset : null;
    const groupIndex = Number(dataset ? dataset.group : -1);
    const itemIndex = Number(dataset ? dataset.index : -1);
    const group = this.data.menuGroups[groupIndex];
    const menuItem = group && Array.isArray(group.items) ? group.items[itemIndex] : null;
    if (!menuItem) return;

    if (menuItem.key === 'clear') {
      wx.showModal({
        title: '清除本地记录',
        content: '将删除本机保存的全部面试记录，删除后无法恢复。',
        confirmText: '确认清除',
        confirmColor: '#6b8e23',
        success: function (res) {
          if (!res.confirm) return;
          const result = historyStore.clear();
          wx.showToast({
            title: result.error ? '清除失败' : '已清除',
            icon: result.error ? 'none' : 'success',
          });
        },
      });
      return;
    }

    if (menuItem.key === 'about') {
      wx.showModal({
        title: '关于 AI 面试',
        content: '本地演示版：内置 60 道面试题与模拟评分，数据仅保存在你的设备上。实战面试与真实 AI 点评将在后续版本开放。',
        showCancel: false,
        confirmText: '知道了',
        confirmColor: '#6b8e23',
      });
      return;
    }

    if (!menuItem.path) {
      wx.showToast({ title: '该功能暂未接入', icon: 'none' });
      return;
    }

    if (menuItem.tab) {
      wx.switchTab({ url: menuItem.path });
      return;
    }

    wx.navigateTo({
      url: menuItem.path,
      fail: function () {
        wx.showToast({ title: '页面暂未开放', icon: 'none' });
      },
    });
  },
});
