try {
  require('@tencent-ai/workbuddy-analytics').init({ applicationId: '__WORKBUDDY_APPLICATION_ID__' });
} catch (_) {}

App({
  globalData: {
    appName: 'AI 模拟面试',
    lastReport: null,
    lastParams: null,
    resumeDraft: null,
    resumeProfile: null,
  },

  onLaunch: function () {
    // 本地演示版：所有数据保存在用户设备，无需登录。
  },
});
