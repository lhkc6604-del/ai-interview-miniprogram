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
    practiceJD: '',          // 实战面试：岗位 JD
    practiceProfile: null,   // 实战面试：简历结构化信息快照
  },

  onLaunch: function () {
    // 恢复本机已保存简历：下次打开直接进入，无需二次上传
    try {
      var saved = require('./utils/resume-store.js').load();
      if (saved) {
        this.globalData.resumeProfile = saved.profile;
        this.globalData.resumeDraft = Object.assign({}, saved.draft, { confirmed: true });
      }
    } catch (e) {
      console.warn('[app] saved resume not loaded:', e && e.message);
    }
    // 注入云端视觉识别器；未构建 npm 时自动降级为演示数据，不阻断流程。
    try {
      require('./utils/cloud-client.js').setup();
    } catch (e) {
      console.warn('[app] cloud recognizer not loaded:', e && e.message);
    }
  },
});
