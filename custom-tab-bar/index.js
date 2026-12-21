Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: '/pages/index/index',
        text: '面试',
        icon: '/assets/tab-interview.png',
        activeIcon: '/assets/tab-interview-active.png',
      },
      {
        pagePath: '/pages/history/history',
        text: '记录',
        icon: '/assets/tab-record.png',
        activeIcon: '/assets/tab-record-active.png',
      },
      {
        pagePath: '/pages/profile/profile',
        text: '我的',
        icon: '/assets/tab-user.png',
        activeIcon: '/assets/tab-user-active.png',
      },
    ],
  },

  methods: {
    switchTab: function (event) {
      const url = event.currentTarget.dataset.path;
      wx.switchTab({ url: url });
    },
  },
});
