const practical = require('../../utils/practical-engine.js');
const bank = require('../../utils/question-bank.js');
const ai = require('../../utils/ai-engine.js');
const historyStore = require('../../utils/history-store.js');
const app = getApp();

Page({
  data: {
    positionName: '目标岗位',
    modeLabel: '实战面试',
    messages: [],
    answer: '',
    thinking: false,
    preparing: true,       // AI 正在定制题目
    prepareTip: 'AI 正在阅读你的简历与岗位 JD，定制专属面试题…',
    showExit: false,
    elapsedText: '00:00',
    scrollToView: '',
    currentIndex: 0,
    totalQuestions: 0,
    prepareFailed: false,
  },

  onLoad: function (options) {
    const self = this;
    this.positionId = options.position || 'frontend';
    this.questionCount = Number(options.count) || 5;
    this.displayName = options.label ? decodeURIComponent(options.label) : '目标岗位';
    this.jd = app.globalData.practiceJD || '';
    this.profile = app.globalData.practiceProfile || null;

    this.questions = [];
    this.answers = [];
    this.phase = 'main';
    this.msgSeq = 0;
    this.startAt = Date.now();
    this.finished = false;
    this.isRealAI = practical.hasChat();

    this.setData({
      positionName: this.displayName,
      totalQuestions: this.questionCount,
    });

    this.startAt = Date.now();
    this.timer = setInterval(function () {
      self.setData({
        elapsedText: ai.formatDuration(Math.floor((Date.now() - self.startAt) / 1000)),
      });
    }, 1000);

    // 让 AI 结合简历 + JD 定制题目
    practical.planInterview({
      profile: this.profile,
      jd: this.jd,
      positionName: this.displayName,
      count: this.questionCount,
    }, function (plan) {
      self.questions = plan.questions;
      self.isRealAI = !!(plan.isReal && practical.hasChat());
      self.setData({
        preparing: false,
        totalQuestions: plan.questions.length,
      });
      self.pushAI(plan.opening, 'greeting');
      self.askMain(0);
    });
  },

  onUnload: function () {
    if (this.timer) clearInterval(this.timer);
  },

  nextId: function () {
    this.msgSeq += 1;
    return 'msg-' + this.msgSeq;
  },

  pushAI: function (text, kind, extra) {
    const msg = Object.assign({
      id: this.nextId(),
      role: 'ai',
      text: text,
      kind: kind || 'message',
    }, extra || {});
    this.setData({
      messages: this.data.messages.concat([msg]),
      scrollToView: msg.id,
    });
  },

  pushUser: function (text) {
    const msg = { id: this.nextId(), role: 'user', text: text, kind: 'answer' };
    this.setData({
      messages: this.data.messages.concat([msg]),
      scrollToView: msg.id,
    });
  },

  askMain: function (index) {
    const q = this.questions[index];
    this.phase = 'main';
    this.pushAI(q.text, 'question', { category: q.category, number: index + 1 });
  },

  onInput: function (e) { this.setData({ answer: e.detail.value }); },
  noop: function () {},
  requestExit: function () { this.setData({ showExit: true }); },
  cancelExit: function () { this.setData({ showExit: false }); },
  confirmExit: function () {
    if (this.timer) clearInterval(this.timer);
    wx.navigateBack();
  },

  submitAnswer: function () { this.commit(false); },
  skipAnswer: function () { this.commit(true); },

  commit: function (skipped) {
    if (this.data.thinking || this.data.preparing || this.finished) return;
    const answer = this.data.answer || '';
    if (!skipped && answer.trim().length < 5) {
      wx.showToast({ title: '请先作答，至少写 5 个字', icon: 'none' });
      return;
    }
    this.pushUser(skipped ? '（跳过此题）' : answer);

    const idx = this.data.currentIndex;
    if (this.phase === 'main') {
      this.answers[idx] = skipped ? '' : answer.trim();
    } else {
      this.answers[idx] = (this.answers[idx] || '') + '\n' + (skipped ? '' : answer.trim());
    }
    this.setData({ answer: '', thinking: true });

    const self = this;
    const phase = this.phase;
    if (phase === 'main') {
      // 主回答后：AI 动态追问
      practical.followUp({
        question: this.questions[idx].text,
        answer: answer,
        round: 1,
      }, function (err, text) {
        self.phase = 'followup';
        self.pushAI(text, 'followup', { category: 'AI 追问' });
        self.setData({ thinking: false });
      });
    } else {
      const next = idx + 1;
      if (next >= this.questions.length) {
        this.setData({ thinking: false });
        this.finishInterview();
        return;
      }
      self.setData({ currentIndex: next });
      self.askMain(next);
      self.setData({ thinking: false });
    }
  },

  finishInterview: function () {
    if (this.finished) return;
    this.finished = true;
    if (this.timer) clearInterval(this.timer);

    this.pushAI('我已经记录完你的全部回答，正在生成专属评估报告…', 'closing');
    this.setData({ thinking: true });
    const durationSec = Math.floor((Date.now() - this.startAt) / 1000);

    const answersRef = this.answers;
    const qaList = this.questions.map(function (q, i) {
      return { category: q.category, question: q.text, answer: answersRef[i] || '' };
    });

    practical.evaluate({
      qaList: qaList,
      positionName: this.displayName,
      profile: this.profile,
    }, function (report) {
      const isReal = !!(report.isReal && self.isRealAI);
      const record = {
        id: String(Date.now()),
        positionId: self.positionId,
        difficultyId: 'practical',
        positionName: self.displayName,
        difficultyName: '实战面试' + (isReal ? ' · AI' : ' · 演示'),
        date: ai.formatDate(new Date()),
        totalScore: report.totalScore,
        grade: report.grade,
        summary: report.summary,
        suggestion: report.suggestion,
        dimensions: report.dimensions,
        reviews: report.reviews,
        answeredCount: report.reviews.filter(function (r) { return (r.answer || '').trim(); }).length,
        durationSec: durationSec,
        mode: 'practical',
      };
      const saved = historyStore.add(record);
      app.globalData.lastReport = record;
      app.globalData.lastParams = { position: self.positionId, difficulty: 'practical' };
      setTimeout(function () {
        wx.redirectTo({
          url: '/pages/report/report?id=' + record.id + (saved.error ? '&saveFailed=1' : ''),
        });
      }, 600);
    });
  },
});
