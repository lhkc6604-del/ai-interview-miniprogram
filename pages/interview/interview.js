const bank = require('../../utils/question-bank.js');
const ai = require('../../utils/ai-engine.js');
const historyStore = require('../../utils/history-store.js');

Page({
  data: {
    positionName: '前端工程师',
    difficultyName: '基础面',
    questions: [],
    question: null,
    currentIndex: 0,
    progress: 20,
    answer: '',
    answerLength: 0,
    hintVisible: false,
    thinking: false,
    showExit: false,
    elapsedText: '00:00',
    isLast: false,
    submitText: '提交并进入下一题',
  },

  onLoad: function (options) {
    const position = bank.findPosition(options.position) || bank.POSITIONS[0];
    const difficulty = bank.findDifficulty(options.difficulty) || bank.DIFFICULTIES[0];
    const questions = bank.getQuestions(position.id, difficulty.id);
    const self = this;

    this.positionId = position.id;
    this.difficultyId = difficulty.id;
    this.answers = [];
    this.startAt = Date.now();
    this.totalSec = difficulty.minutes * 60;

    this.setData({
      positionName: position.name,
      difficultyName: difficulty.name,
      questions: questions,
      question: questions[0],
      isLast: questions.length === 1,
      submitText: questions.length === 1 ? '提交并生成报告' : '提交并进入下一题',
    });

    this.timer = setInterval(function () {
      self.setData({
        elapsedText: ai.formatDuration(Math.floor((Date.now() - self.startAt) / 1000)),
      });
    }, 1000);
  },

  onUnload: function () {
    if (this.timer) clearInterval(this.timer);
  },

  onInput: function (event) {
    const value = event.detail.value;
    this.setData({ answer: value, answerLength: value.trim().length });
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
    this.commitAnswer(false);
  },

  skipAnswer: function () {
    this.commitAnswer(true);
  },

  commitAnswer: function (skipped) {
    if (this.data.thinking) return;
    const answer = this.data.answer;
    if (!skipped && answer.trim().length < 5) {
      wx.showToast({ title: '请先作答，至少写 5 个字', icon: 'none' });
      return;
    }

    this.answers.push(answer);
    this.setData({ thinking: true, hintVisible: false });

    const self = this;
    setTimeout(function () {
      const nextIndex = self.data.currentIndex + 1;
      if (nextIndex >= self.data.questions.length) {
        self.finishInterview();
        return;
      }
      self.setData({
        currentIndex: nextIndex,
        question: self.data.questions[nextIndex],
        progress: Math.round((nextIndex + 1) / self.data.questions.length * 100),
        answer: '',
        answerLength: 0,
        thinking: false,
        isLast: nextIndex === self.data.questions.length - 1,
        submitText: nextIndex === self.data.questions.length - 1 ? '提交并生成报告' : '提交并进入下一题',
      });
    }, 750);
  },

  finishInterview: function () {
    if (this.timer) clearInterval(this.timer);
    const durationSec = Math.floor((Date.now() - this.startAt) / 1000);
    const report = ai.generateReport({
      questions: this.data.questions,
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

    wx.redirectTo({
      url: '/pages/report/report?id=' + record.id + (saved.error ? '&saveFailed=1' : ''),
    });
  },
});
