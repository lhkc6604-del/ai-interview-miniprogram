const bank = require('../../utils/question-bank.js');
const ai = require('../../utils/ai-engine.js');
const historyStore = require('../../utils/history-store.js');

Page({
  data: {
    positionName: '前端工程师',
    difficultyName: '基础面',
    messages: [],
    answer: '',
    thinking: false,
    hintVisible: false,
    showExit: false,
    elapsedText: '00:00',
    scrollToView: '',
    currentIndex: 0,
    totalQuestions: 0,
  },

  onLoad: function (options) {
    const position = bank.findPosition(options.position) || bank.POSITIONS[0];
    const difficulty = bank.findDifficulty(options.difficulty) || bank.DIFFICULTIES[0];
    const questions = bank.getQuestions(position.id, difficulty.id);
    const self = this;

    this.positionId = position.id;
    this.difficultyId = difficulty.id;
    this.questions = questions;
    this.answers = [];
    this.phase = 'main';
    this.msgSeq = 0;
    this.startAt = Date.now();
    this.finished = false;

    const displayName = options.label ? decodeURIComponent(options.label) : position.name;
    this.setData({
      positionName: displayName,
      difficultyName: difficulty.name,
      totalQuestions: questions.length,
    });

    // 开场问候 + 第一题
    this.pushAI('你好，我是今天的 AI 面试官。我们采用对话式面试：我先提问，你作答后我会追问细节。请像真实面试一样，先给结论，再展开理由和案例。', 'greeting');
    this.askMain(0);

    this.timer = setInterval(function () {
      self.setData({
        elapsedText: ai.formatDuration(Math.floor((Date.now() - self.startAt) / 1000)),
      });
    }, 1000);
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
    const msg = {
      id: this.nextId(),
      role: 'user',
      text: text,
      kind: 'answer',
    };
    this.setData({
      messages: this.data.messages.concat([msg]),
      scrollToView: msg.id,
    });
  },

  askMain: function (index) {
    const q = this.questions[index];
    this.phase = 'main';
    this.setData({ hintVisible: false });
    this.pushAI(q.text, 'question', {
      category: q.category,
      number: index + 1,
      hint: q.hint,
      showHint: true,
    });
  },

  onInput: function (event) {
    this.setData({ answer: event.detail.value });
  },

  toggleHint: function () {
    this.setData({ hintVisible: !this.data.hintVisible });
  },

  requestExit: function () {
    this.setData({ showExit: true });
  },

  cancelExit: function () {
    this.setData({ showExit: false });
  },

  noop: function () {},

  confirmExit: function () {
    if (this.timer) clearInterval(this.timer);
    wx.navigateBack();
  },

  submitAnswer: function () {
    this.commit(false);
  },

  skipAnswer: function () {
    this.commit(true);
  },

  commit: function (skipped) {
    if (this.data.thinking || this.finished) return;
    const answer = this.data.answer || '';
    if (!skipped && answer.trim().length < 5) {
      wx.showToast({ title: '请先作答，至少写 5 个字', icon: 'none' });
      return;
    }

    // 记录用户气泡
    this.pushUser(skipped ? '（跳过此题）' : answer);

    // 归档答案：主回答与追问回答合并到同一题
    const idx = this.data.currentIndex;
    if (this.phase === 'main') {
      this.answers[idx] = skipped ? '' : answer.trim();
    } else {
      const follow = skipped ? '' : answer.trim();
      this.answers[idx] = (this.answers[idx] || '') + '\n' + follow;
    }

    this.setData({ answer: '', thinking: true, hintVisible: false });

    const self = this;
    const phase = this.phase;
    setTimeout(function () {
      if (phase === 'main') {
        // 主回答后：动态追问
        const q = self.questions[idx];
        const followText = ai.generateFollowUp(q, answer, idx);
        self.phase = 'followup';
        self.pushAI(followText, 'followup', { category: '追问' });
        self.setData({ thinking: false });
      } else {
        // 追问后：进入下一题或结束
        const next = self.data.currentIndex + 1;
        if (next >= self.questions.length) {
          self.finishInterview();
          return;
        }
        self.setData({ currentIndex: next });
        self.askMain(next);
        self.setData({ thinking: false });
      }
    }, 800);
  },

  finishInterview: function () {
    if (this.finished) return;
    this.finished = true;
    if (this.timer) clearInterval(this.timer);

    this.pushAI('好的，我已经完成对你全部回答的记录。现在生成评估报告，请稍候…', 'closing');
    const durationSec = Math.floor((Date.now() - this.startAt) / 1000);

    const report = ai.generateReport({
      questions: this.questions,
      answers: this.answers,
      positionName: this.data.positionName,
      difficultyName: this.data.difficultyName,
      durationSec: durationSec,
    });

    const record = {
      id: String(Date.now()),
      positionId: this.positionId,
      difficultyId: this.difficultyId,
      positionName: this.data.positionName,
      difficultyName: this.data.difficultyName,
      date: ai.formatDate(new Date()),
      totalScore: report.totalScore,
      grade: report.grade,
      summary: report.summary,
      suggestion: report.suggestion,
      dimensions: report.dimensions,
      reviews: report.reviews,
      answeredCount: report.answeredCount,
      durationSec: durationSec,
    };

    const saved = historyStore.add(record);
    const app = getApp();
    app.globalData.lastReport = record;
    app.globalData.lastParams = { position: this.positionId, difficulty: this.difficultyId };

    const self = this;
    setTimeout(function () {
      wx.redirectTo({
        url: '/pages/report/report?id=' + record.id + (saved.error ? '&saveFailed=1' : ''),
      });
    }, 900);
  },
});
