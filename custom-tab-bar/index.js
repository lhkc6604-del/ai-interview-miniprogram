Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: '/pages/index/index',
        text: '首页',
        icon: '/assets/tab-home.png',
        activeIcon: '/assets/tab-home-active.png',
      },
      {
        pagePath: '/pages/history/history',
        text: '面试记录',
        icon: '/assets/tab-chart.png',
        activeIcon: '/assets/tab-chart-active.png',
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
