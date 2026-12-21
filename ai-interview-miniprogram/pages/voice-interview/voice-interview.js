const bank = require('../../utils/question-bank.js');
const ai = require('../../utils/ai-engine.js');
const historyStore = require('../../utils/history-store.js');

const app = getApp();

Page({
  data: {
    phase: 'incoming',        // incoming | connected | hangup
    statusText: '邀请你进行语音面试...',
    elapsedText: '00:00',
    speaking: false,
    liveText: '',
    inputMode: 'voice',       // voice | text
    recording: false,
    lastRecordSec: 0,
    answer: '',
    thinking: false,
    showExit: false,
    currentIndex: 0,
    totalQuestions: 0,
    positionName: '',
    difficultyName: '',
  },

  onLoad: function (options) {
    const position = bank.findPosition(options.position) || bank.POSITIONS[0];
    const difficulty = bank.findDifficulty(options.difficulty) || bank.DIFFICULTIES[0];
    const questions = bank.getQuestions(position.id, difficulty.id);
    const displayName = options.label ? decodeURIComponent(options.label) : position.name;

    this.positionId = position.id;
    this.difficultyId = difficulty.id;
    this.questions = questions;
    this.answers = [];
    this.phaseMain = true;
    this.msgSeq = 0;
    this.finished = false;
    this.lastRecordStartAt = 0;

    this.setData({
      positionName: displayName,
      difficultyName: difficulty.name,
      totalQuestions: questions.length,
    });

    // 录音管理器：真实录音（小程序端无云端 ASR，录音作为留底，作答以打字为准）
    this.recorder = wx.getRecorderManager && wx.getRecorderManager();
    if (this.recorder) {
      this.recorder.onStop((res) => {
        const sec = this.lastRecordStartAt
          ? Math.max(1, Math.round((Date.now() - this.lastRecordStartAt) / 1000)) : 0;
        this.setData({ recording: false, lastRecordSec: sec });
        if (res && res.tempFilePath) this.lastRecordPath = res.tempFilePath;
      });
      this.recorder.onError(() => {
        this.setData({ recording: false });
        wx.showToast({ title: '录音失败，请改用打字', icon: 'none' });
      });
    }

    this.startAt = Date.now();
    this.timer = setInterval(() => {
      if (this.data.phase === 'connected') {
        this.setData({
          elapsedText: ai.formatDuration(Math.floor((Date.now() - this.startAt) / 1000)),
        });
      }
    }, 1000);
  },

  onUnload: function () {
    if (this.timer) clearInterval(this.timer);
    if (this.recording) { try { this.recorder.stop(); } catch (e) {} }
  },

  noop: function () {},

  onBack: function () {
    this.requestHangup();
  },

  // ---- 来电态 ----
  rejectCall: function () {
    const that = this;
    wx.showModal({
      title: '拒绝来电',
      content: '确定不接听这次语音面试吗？',
      confirmText: '确定拒绝',
      cancelText: '再想想',
      success: function (res) {
        if (res.confirm) { that.clearTimer(); wx.navigateBack(); }
      },
    });
  },

  acceptCall: function () {
    this.startAt = Date.now();
    this.setData({ phase: 'connected' });
    this.speakQuestion();
  },

  // ---- 通话态：AI 出题 ----
  currentQuestion: function () {
    return this.questions[this.data.currentIndex];
  },

  speakQuestion: function () {
    if (this.finished) return;
    const q = this.currentQuestion();
    if (!q) { this.finishInterview(); return; }
    // 小程序端无云端 TTS：用文字气泡 + 波形模拟"AI 正在提问"，内容原样呈现给用户
    const intro = (this.data.currentIndex === 0 && this.msgSeq === 0)
      ? '你好，我是今天的 AI 面试官。' : '';
    this.setData({
      speaking: true,
      statusText: 'AI 正在提问…',
      liveText: intro + q.text,
    });
    this.msgSeq += 1;
    const that = this;
    this.speakTimer = setTimeout(function () {
      that.setData({ speaking: false, statusText: '请作答…', liveText: '' });
    }, Math.min(6000, 2200 + (intro + q.text).length * 90));
  },

  // ---- 录音（真实录音，作答以打字为准）----
  onRecordStart: function () {
    if (this.data.thinking || !this.recorder) return;
    this.lastRecordStartAt = Date.now();
    this.setData({ recording: true });
    this.recorder.start({ format: 'mp3', duration: 60000 });
  },

  onRecordEnd: function () {
    if (!this.data.recording) return;
    try { this.recorder.stop(); } catch (e) {}
    const sec = Math.max(1, Math.round((Date.now() - this.lastRecordStartAt) / 1000));
    this.setData({ recording: false, lastRecordSec: sec });
    wx.showToast({ title: '已录音 ' + sec + ' 秒，请打字提交回答', icon: 'none' });
  },

  switchVoice: function () { this.setData({ inputMode: 'voice' }); },
  switchText: function () { this.setData({ inputMode: 'text' }); },

  onInput: function (e) { this.setData({ answer: e.detail.value }); },

  // ---- 作答提交 ----
  submitAnswer: function () {
    if (this.data.thinking || this.finished) return;
    const answer = (this.data.answer || '').trim();
    if (answer.length < 2) { wx.showToast({ title: '请至少输入几个字', icon: 'none' }); return; }

    const idx = this.data.currentIndex;
    if (this.phaseMain) this.answers[idx] = answer;
    else this.answers[idx] = (this.answers[idx] || '') + '\n' + answer;

    this.setData({ answer: '', thinking: true, statusText: '正在思考…', liveText: '' });
    const that = this;
    const phase = this.phaseMain;
    setTimeout(function () {
      if (that.finished) return;
      that.setData({ thinking: false });
      if (phase) {
        const q = that.questions[idx];
        const follow = ai.generateFollowUp ? ai.generateFollowUp(q, answer, idx) : '能结合具体例子再展开讲讲吗？';
        that.phaseMain = false;
        that.setData({ speaking: true, statusText: 'AI 正在提问…', liveText: follow });
        if (that.speakTimer) clearTimeout(that.speakTimer);
        that.speakTimer = setTimeout(function () {
          that.setData({ speaking: false, statusText: '请作答…', liveText: '' });
        }, Math.min(6000, 2200 + follow.length * 90));
      } else {
        const next = that.data.currentIndex + 1;
        if (next >= that.questions.length) { that.finishInterview(); return; }
        that.phaseMain = true;
        that.setData({ currentIndex: next });
        that.speakQuestion();
      }
    }, 900);
  },

  requestHangup: function () { this.setData({ showExit: true }); },
  cancelExit: function () { this.setData({ showExit: false }); },

  confirmHangup: function () {
    this.setData({ showExit: false });
    this.finishInterview();
  },

  clearTimer: function () {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.speakTimer) { clearTimeout(this.speakTimer); this.speakTimer = null; }
    if (this.recording && this.recorder) { try { this.recorder.stop(); } catch (e) {} }
  },

  finishInterview: function () {
    if (this.finished) return;
    this.finished = true;
    this.clearTimer();
    this.setData({ phase: 'hangup' });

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
    historyStore.add(record);
    app.globalData.lastReport = record;
    app.globalData.lastParams = { position: this.positionId, difficulty: this.difficultyId };

    const that = this;
    setTimeout(function () {
      wx.redirectTo({
        url: '/pages/report/report?id=' + record.id,
      });
    }, 1200);
  },
});
