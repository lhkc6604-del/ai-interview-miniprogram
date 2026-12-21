// H5 实时预览版逻辑：与小程序页面行为一致，数据来自 AppData（由 sync-data.js 自动同步）
(function () {
  'use strict';

  var bank = window.AppData.bank;
  var ai = window.AppData.ai;
  var store = window.AppData.store;
  var parser = window.AppData.resumeParser;
  var practical = window.AppData.practicalEngine;
  var resumeStore = window.AppData.resumeStore;
  var pdfText = window.AppData.pdfText;

  // ---------- 云端视觉识别（真实读取简历图片）----------
  // publicConfig 来自已激活的云服务环境；endpoint/publishableKey 可放前端。
  var CLOUD_ENDPOINT = 'https://mp-api.app.workbuddy.host';
  var CLOUD_PUBKEY = 'wbpk_2NehPYJbm5oKAPbXjzj2Kx_CwKWbNytUCJjH2ZSqDDo3KCQ7li3poQY';
  var VISION_MODEL = 'glm-5.3-flash'; // 原生多模态、视觉理解专长、成本低
  var cloud = null;
  var cloudReady = false;

  function initCloud() {
    try {
      if (!window.WorkBuddyCloud || !window.WorkBuddyCloud.createWorkBuddyCloud) return false;
      cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
        endpoint: CLOUD_ENDPOINT,
        publishableKey: CLOUD_PUBKEY,
      });
      cloudReady = true;
      // 注入真实识别器：把图片 base64 交给视觉模型，收集流式文本后交回 parser 解析。
      parser.setRecognizer(function (source, cb) {
        recognizeWithVision(source, cb);
      });
      // 注入文本识别器：PDF 提取文字后交给文本模型结构化，输出与图片链路同格式。
      parser.setTextRecognizer(function (text, cb) {
        recognizeWithText(text, cb);
      });
      // 注入 PDF 文字提取器（pdf.js）
      if (pdfText) pdfText.setExtractor(function (source, cb) { extractPdfText(source, cb); });
      // 注入实战面试 chat：同一云端客户端，文本模型出题/追问/评分。
      practical.setChat(function (messages, cb) {
        chatWithCloud(messages, cb);
      });
      return true;
    } catch (e) {
      console.warn('[cloud] init failed', e && e.message);
      return false;
    }
  }

  function recognizeWithVision(source, cb) {
    if (!cloudReady || !cloud) { cb(new Error('云服务未就绪')); return; }
    var dataUrls = [];
    if (source.type === 'images' && Array.isArray(source.data) && source.data.length) {
      // 图片型 PDF 渲染出的多页图片
      source.data.forEach(function (b64) {
        dataUrls.push('data:image/jpeg;base64,' + b64);
      });
    } else if (source.type === 'base64') {
      dataUrls.push('data:' + (source.mime || 'image/jpeg') + ';base64,' + source.data);
    } else if (source.type === 'url') {
      dataUrls.push(source.data);
    } else {
      cb(new Error('不支持的图片来源，缺少 base64'));
      return;
    }
    if (!dataUrls.length) { cb(new Error('图片数据为空')); return; }
    var imageParts = dataUrls.map(function (u) {
      return { type: 'image_url', image_url: { url: u, detail: 'high' } };
    });
    var messages = [
      { role: 'system', content: parser.RESUME_SYSTEM_PROMPT },
      { role: 'user', content: [
        { type: 'text', text: parser.RESUME_USER_PROMPT + (imageParts.length > 1 ? '（共 ' + imageParts.length + ' 页，请合并识别）' : '') },
      ].concat(imageParts) },
    ];
    var text = '';
    (async function () {
      try {
        for await (var chunk of cloud.llm.chat.completions.create({
          model: VISION_MODEL,
          messages: messages,
          stream: true,
        })) {
          var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
          if (delta && delta.content) text += delta.content;
        }
        cb(null, text);
      } catch (e) {
        cb(e);
      }
    })();
  }

  // 文本识别：PDF 提取出的文字 → 文本模型结构化为同格式 profile
  function recognizeWithText(text, cb) {
    if (!cloudReady || !cloud) { cb(new Error('云服务未就绪')); return; }
    var out = '';
    (async function () {
      try {
        for await (var chunk of cloud.llm.chat.completions.create({
          model: VISION_MODEL,
          messages: [
            { role: 'system', content: parser.RESUME_TEXT_SYSTEM_PROMPT },
            { role: 'user', content: parser.RESUME_TEXT_USER_PREFIX + text },
          ],
          stream: true,
        })) {
          var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
          if (delta && delta.content) out += delta.content;
        }
        cb(null, out);
      } catch (e) {
        cb(e);
      }
    })();
  }

  // PDF 文字提取（pdf.js）：source.data = ArrayBuffer / base64 / url
  function extractPdfText(source, cb) {
    var pdfjs = window.pdfjsLib;
    if (!pdfjs) { cb(new Error('文档解析组件未加载')); return; }
    if (pdfjs.GlobalWorkerOptions) {
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.worker.min.js';
    }
    var dataPromise;
    if (source.arrayBuffer) {
      dataPromise = Promise.resolve(source.arrayBuffer);
    } else if (source.base64) {
      var bin = atob(source.base64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      dataPromise = Promise.resolve(bytes);
    } else if (source.url) {
      dataPromise = fetch(source.url).then(function (r) { return r.arrayBuffer(); });
    } else {
      cb(new Error('文档数据不可用'));
      return;
    }
    dataPromise.then(function (data) {
      return pdfjs.getDocument({ data: new Uint8Array(data), useSystemFonts: true, disableFontFace: true }).promise;
    }).then(function (pdf) {
      var jobs = [];
      for (var p = 1; p <= Math.min(pdf.numPages, 10); p++) {
        jobs.push(pdf.getPage(p).then(function (page) {
          return page.getTextContent().then(function (tc) {
            return tc.items.map(function (it) { return it.str; }).join(' ');
          });
        }));
      }
      return Promise.all(jobs).then(function (arr) { return arr.join('\n'); });
    }).then(function (text) {
      cb(null, text);
    }).catch(function (e) {
      cb(e);
    });
  }

  // PDF 渲染兜底：图片型 PDF（扫描件/截图转PDF）没有文字层时，
  // 把页面渲染成图片交给视觉模型，与截图走同一条识别链路。
  function renderPdfImages(source, cb) {
    var pdfjs = window.pdfjsLib;
    if (!pdfjs) { cb(new Error('文档解析组件未加载')); return; }
    if (pdfjs.GlobalWorkerOptions) {
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@2.16.105/build/pdf.worker.min.js';
    }
    var dataPromise;
    if (source.arrayBuffer) {
      dataPromise = Promise.resolve(source.arrayBuffer);
    } else if (source.base64) {
      var bin = atob(source.base64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      dataPromise = Promise.resolve(bytes);
    } else if (source.url) {
      dataPromise = fetch(source.url).then(function (r) { return r.arrayBuffer(); });
    } else {
      cb(new Error('文档数据不可用')); return;
    }
    dataPromise.then(function (data) {
      return pdfjs.getDocument({ data: new Uint8Array(data), useSystemFonts: true, disableFontFace: true }).promise;
    }).then(function (pdf) {
      // 只渲染前 3 页，避免过多请求；scale 提高到 2 提升中文小字识别率
      var n = Math.min(pdf.numPages, 3);
      var jobs = [];
      for (var p = 1; p <= n; p++) {
        jobs.push(pdf.getPage(p).then(function (page) {
          var viewport = page.getViewport({ scale: 2 });
          var canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          var ctx = canvas.getContext('2d');
          return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
            return canvas.toDataURL('image/jpeg', 0.92).split(',')[1] || '';
          });
        }));
      }
      return Promise.all(jobs);
    }).then(function (images) {
      cb(null, images.filter(Boolean));
    }).catch(function (e) {
      cb(e);
    });
  }

  // 识别结果质量校验：避免只提取到一个空标题（如 "Personal resume"）就当成功。
  // 真实简历至少有一个大项且含有实质内容；空大项/极少内容视为质量不达标，触发降级。
  function isProfileUsable(profile) {
    if (!profile || !Array.isArray(profile.sections) || !profile.sections.length) return false;
    var totalItems = 0;
    var totalChars = 0;
    profile.sections.forEach(function (s) {
      var items = Array.isArray(s.items) ? s.items : [];
      totalItems += items.length;
      items.forEach(function (it) { totalChars += String(it).length; });
    });
    if (totalItems < 1 || totalChars < 20) return false;
    if (profile.sections.length === 1 && totalChars < 30) return false;
    return true;
  }

  // 通用文本对话：实战面试出题/追问/评分复用云端客户端。
  function chatWithCloud(messages, cb) {
    if (!cloudReady || !cloud) { cb(new Error('云服务未就绪')); return; }
    var text = '';
    (async function () {
      try {
        for await (var chunk of cloud.llm.chat.completions.create({
          model: practical.PRACTICAL_MODEL || 'deepseek-v4.1-flash',
          messages: messages,
          stream: true,
          reasoning: { effort: 'low' },
        })) {
          var delta = chunk && chunk.choices && chunk.choices[0] && chunk.choices[0].delta;
          if (delta && delta.content) text += delta.content;
        }
        cb(null, text);
      } catch (e) {
        cb(e);
      }
    })();
  }

  var state = {
    tab: 'home',
    view: 'home',            // home | prepare | setup | resumeConfirm | resumeRecognizing | resumeProfile | resumeSectionEdit
    resumeDraft: null,
    resumeProfile: null,
    sectionKey: '',
    recognizeProgress: 8,
    recognizeTip: '正在读取简历截图…',
    recognizeTimer: null,
    recognizeTipTimer: null,
    recognizeToken: 0,
    selectedPosition: 'frontend',
    selectedDifficulty: 'basic',
    prepare: {
      activeGroup: 'tech',
      selectedGroupId: '',
      selectedChildId: '',
      selectedPositionName: '',
      selectedBank: '',
      difficulty: 'basic',
      resumeName: '',
      resumeKind: '',
      showPicker: false,
    },
    // 面试运行时
    iv: null,
    // 实战面试运行时
    pv: null,
    pp: { selectedGroupId: '', selectedChildId: '', selectedBank: '', selectedName: '', activeGroupId: 'tech', jd: '', count: 5, showPicker: false },
    // 报告当前记录
    report: null,
  };

  var $ = function (id) { return document.getElementById(id); };
  var viewport = $('viewport');
  var navTitle = $('navTitle');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---------- 通用 UI ----------
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  function showModal(opts) {
    $('modalTitle').textContent = opts.title || '';
    $('modalContent').textContent = opts.content || '';
    var actions = $('modalActions');
    actions.innerHTML = '';
    (opts.buttons || [{ text: '知道了', primary: true }]).forEach(function (b) {
      var btn = document.createElement('button');
      btn.className = 'modal-btn ' + (b.primary ? 'primary' : 'ghost');
      btn.textContent = b.text;
      btn.onclick = function () { hideModal(); if (b.onClick) b.onClick(); };
      actions.appendChild(btn);
    });
    $('modalMask').classList.add('show');
  }
  function hideModal() { $('modalMask').classList.remove('show'); }
  $('modalMask').addEventListener('click', function (e) { if (e.target === this) hideModal(); });

  // ---------- 路由 / 页面切换 ----------
  function setTab(tab, skipNav) {
    state.tab = tab;
    if ($('navBack')) $('navBack').style.display = 'none';
    document.querySelectorAll('.tab-item').forEach(function (el) {
      el.classList.toggle('active', el.dataset.tab === tab);
    });
    var titles = { home: 'AI面试', history: '面试记录', profile: '我的', interview: '模拟面试', report: '面试报告' };
    navTitle.textContent = titles[tab] || 'AI面试';

    ['home', 'interview', 'report', 'history', 'profile'].forEach(function (p) {
      $('page-' + p).classList.toggle('active', p === tab);
    });
    viewport.scrollTop = 0;

    if (tab === 'home') renderHome();
    else if (tab === 'history') renderHistory();
    else if (tab === 'profile') renderProfile();
    else if (tab === 'report') renderReport();
    if (!skipNav) { /* hash 更新在 navigate 内处理 */ }
  }

  document.querySelectorAll('.tab-item').forEach(function (el) {
    el.addEventListener('click', function () { navigate(el.dataset.tab); });
  });

  function navigate(route, params) {
    var hash = '#' + route + (params ? '?' + params : '');
    if (location.hash === hash) { applyRoute(); return; }
    location.hash = hash;
  }

  function parseHash() {
    var h = location.hash.replace(/^#/, '') || 'home';
    var parts = h.split('?');
    var route = parts[0];
    var query = {};
    (parts[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var arr = kv.split('=');
      query[decodeURIComponent(arr[0])] = decodeURIComponent(arr[1] || '');
    });
    return { route: route, query: query };
  }

  function applyRoute() {
    var r = parseHash();
    var route = r.route;
    if (route === 'interview') {
      startInterview(r.query.position, r.query.difficulty, r.query.label);
    } else if (route === 'voice') {
      startVoiceInterview(r.query.position, r.query.difficulty, r.query.label);
    } else if (route === 'report') {
      var rec = store.get(r.query.id) || window.__lastReport;
      state.report = rec || null;
      setTab('report');
      if (!rec) toast('未找到报告数据');
    } else {
      if (route === 'home') { state.view = 'home'; }
      setTab(route);
    }
  }
  window.addEventListener('hashchange', applyRoute);

  // ---------- 首页 ----------
  function renderHome() {
    if (state.view === 'prepare') { renderPrepare(); return; }
    if (state.view === 'setup') { renderSetup(); return; }
    if (state.view === 'resumeConfirm') { renderResumeConfirm(); return; }
    if (state.view === 'resumeRecognizing') { renderResumeRecognizing(); return; }
    if (state.view === 'resumeProfile') { renderResumeProfile(); return; }
    if (state.view === 'resumeSectionEdit') { renderResumeSectionEdit(); return; }
    if (state.view === 'practicePrepare') { renderPracticePrepare(); return; }
    if (state.view === 'practiceInterview') { renderPracticeInterview(); return; }
    if ($('navBack')) $('navBack').style.display = 'none';
    var html = ''
      + '<div class="hero"><img src="/mini-assets/hero-scene.jpg" alt=""><div class="hero-fade"></div></div>'
      + '<div class="home-content">'
      + '  <div class="eyebrow-row"><span class="green-dot"></span><span class="eyebrow">AI INTERVIEW</span></div>'
      + '  <div class="headline"><span class="headline-line">下一场面试，</span><span class="headline-line accent">从容一点。</span></div>'
      + '  <span class="subtitle">让每一次练习，更接近实战。</span>'
      + '  <div class="entry-card simulate" id="cardSimulate">'
      + '    <div class="entry-text"><span class="entry-title">模拟面试</span><span class="entry-desc">选择岗位 开口练习</span></div>'
      + '    <div class="entry-side"><img class="entry-icon" src="/mini-assets/icon-mic.png" alt=""><span class="arrow-circle"><span class="arrow">›</span></span></div>'
      + '  </div>'
      + '  <div class="entry-card practical" id="cardPractice">'
      + '    <div class="entry-text"><span class="entry-title">实战面试</span><span class="entry-desc">结合简历与JD</span><span class="entry-desc">定制真实面试场景</span></div>'
      + '    <div class="entry-side"><img class="entry-icon" src="/mini-assets/icon-video.png" alt=""><span class="arrow-circle"><span class="arrow">›</span></span></div>'
      + '  </div>'
      + '</div>';
    $('page-home').innerHTML = html;
    $('cardSimulate').onclick = function () { state.view = 'prepare'; renderHome(); };
    $('cardPractice').onclick = function () {
      state.view = 'practicePrepare'; initPracticePrepare(); renderHome();
    };
  }

  function renderSetup() {
    var diff = bank.findDifficulty(state.selectedDifficulty);
    var count = diff ? diff.count : 5;
    var minutes = diff ? diff.minutes : 8;
    var posHtml = bank.POSITIONS.map(function (p) {
      var active = p.id === state.selectedPosition ? ' active' : '';
      var check = p.id === state.selectedPosition ? '<span class="position-check">✓</span>' : '';
      return '<div class="position-card' + active + '" data-id="' + p.id + '">'
        + '<div class="position-icon" style="background:' + p.color + ';color:' + p.accent + '">' + esc(p.icon) + '</div>'
        + '<span class="position-name">' + esc(p.name) + '</span>'
        + '<span class="position-desc">' + esc(p.desc) + '</span>' + check + '</div>';
    }).join('');
    var diffHtml = bank.DIFFICULTIES.map(function (d) {
      var active = d.id === state.selectedDifficulty ? ' active' : '';
      return '<div class="difficulty-item' + active + '" data-id="' + d.id + '">'
        + '<span class="difficulty-name">' + esc(d.name) + '</span>'
        + '<span class="difficulty-desc">' + esc(d.desc) + '</span></div>';
    }).join('');

    $('page-home').innerHTML = ''
      + '<div class="setup-page">'
      + ' <div class="setup-top" id="setupBack"><span class="back-arrow">‹</span><span>返回</span></div>'
      + ' <span class="setup-title">模拟面试</span>'
      + ' <span class="setup-subtitle">选好岗位和难度，开始你的练习。</span>'
      + ' <div class="section-head"><span class="section-title">选择岗位</span><span class="section-note">4 个方向</span></div>'
      + ' <div class="position-grid">' + posHtml + '</div>'
      + ' <div class="section-head"><span class="section-title">面试难度</span><span class="section-note">模拟真实面试节奏</span></div>'
      + ' <div class="difficulty-row">' + diffHtml + '</div>'
      + ' <div class="info-card"><div class="info-icon">✧</div><div class="info-content">'
      + '   <span class="info-title">本场面试说明</span>'
      + '   <span class="info-text">' + count + ' 道精选题目 · 约 ' + minutes + ' 分钟 · 文字作答</span>'
      + '   <span class="info-text">提交后即时生成多维评分与逐题点评</span>'
      + ' </div></div>'
      + ' <div class="bottom-bar"><button class="primary-btn" id="btnStart">开始模拟面试 →</button></div>'
      + '</div>';

    $('setupBack').onclick = function () { state.view = 'home'; renderHome(); };
    document.querySelectorAll('.position-card').forEach(function (el) {
      el.onclick = function () { state.selectedPosition = el.dataset.id; renderSetup(); };
    });
    document.querySelectorAll('.difficulty-item').forEach(function (el) {
      el.onclick = function () { state.selectedDifficulty = el.dataset.id; renderSetup(); };
    });
    $('btnStart').onclick = function () {
      navigate('interview', 'position=' + state.selectedPosition + '&difficulty=' + state.selectedDifficulty);
    };
  }

  // ---------- 准备页（方案 C：岗位主卡 + 简历可选横条）----------
  function renderPrepare() {
    var p = state.prepare;
    var diff = bank.findDifficulty(p.difficulty);
    var count = diff ? diff.count : 5;
    var minutes = diff ? diff.minutes : 8;

    var activeGroup = bank.findGroup(p.activeGroup) || bank.POSITION_GROUPS[0];
    var groupHtml = bank.POSITION_GROUPS.map(function (g) {
      var active = g.id === p.activeGroup ? ' active' : '';
      var badge = g.id === p.selectedGroupId ? '<span class="group-badge">1</span>' : '';
      return '<div class="group-item' + active + '" data-id="' + g.id + '">'
        + '<span class="group-name">' + esc(g.name) + '</span>' + badge + '</div>';
    }).join('');
    var childHtml = activeGroup.children.map(function (c) {
      var active = (c.id === p.selectedChildId && p.activeGroup === p.selectedGroupId) ? ' active' : '';
      var check = active ? '<span class="child-check">✓</span>' : '';
      return '<div class="child-item' + active + '" data-id="' + c.id + '">'
        + '<span class="child-name">' + esc(c.name) + '</span>' + check + '</div>';
    }).join('');
    var sheetHtml = p.showPicker ? ''
      + '<div class="picker-mask" id="pickerMask">'
      + ' <div class="picker-sheet" id="pickerSheet">'
      + '  <div class="picker-head"><span class="picker-title">选择面试岗位</span><span class="picker-close" id="pickerClose">✕</span></div>'
      + '  <div class="picked-row"><span class="picked-label">已选岗位（' + (p.selectedPositionName ? '1' : '0') + '/1）</span>'
      + '   ' + (p.selectedPositionName ? '<span class="picked-tag"><span>' + esc(p.selectedPositionName) + '</span><span class="picked-x" id="pickedX">×</span></span>' : '')
      + '  </div>'
      + '  <div class="two-col">'
      + '   <div class="group-col">' + groupHtml + '</div>'
      + '   <div class="child-col">' + childHtml + '</div>'
      + '  </div>'
      + '  <button class="sheet-btn" id="sheetConfirm">确定岗位</button>'
      + ' </div></div>' : '';

    var saved = state.resumeDraft && state.resumeDraft.confirmed;
    var savedMeta = '';
    var savedSections = 0;
    if (saved && resumeStore) {
      var rec = resumeStore.load();
      if (rec) {
        savedMeta = rec.confirmedAt || '已保存';
        savedSections = resumeStore.sectionCount(rec);
      }
    }
    var resumeHtml = saved
      ? ' <div class="resume-card">'
        + '  <div class="saved-head" id="savedEdit">'
        + '   <div class="resume-icon">简</div>'
        + '   <div class="resume-text"><div class="saved-title-row"><span class="resume-title">已保存简历</span><span class="saved-badge">已确认</span></div>'
        + '    <span class="resume-desc file">' + esc(p.resumeName) + '</span>'
        + '    <span class="saved-meta">' + esc(savedMeta) + ' · 已识别 ' + savedSections + ' 个板块</span></div>'
        + '   <span class="resume-arrow">›</span>'
        + '  </div>'
        + '  <div class="saved-actions"><button class="saved-btn primary" id="savedReupload">重新上传</button>'
        + '   <button class="saved-btn ghost" id="savedDel">删除</button></div>'
        + '  <div class="resume-privacy">简历支持自主修改、删除隐私信息，改动后请保存</div>'
        + ' </div>'
      : ' <div class="resume-card">'
        + '  <div class="resume-entry" id="resumeCard">'
        + '   <div class="resume-icon">简</div>'
        + '   <div class="resume-text"><span class="resume-title">上传简历</span>'
        + '    <span class="resume-desc">' + esc(p.resumeName || '可直接在微信聊天里选中简历 PDF 或截图上传') + '</span></div>'
        + '   ' + (p.resumeName ? '<span class="resume-del" id="resumeDel">×</span>' : '')
        + '   <span class="resume-arrow">›</span>'
        + '  </div>'
        + '  <div class="resume-privacy">简历支持自主修改、删除隐私信息，改动后请保存</div>'
        + ' </div>';

    $('page-home').innerHTML = ''
      + '<div class="prepare-page">'
      + ' <div class="head"><span class="title">开始模拟面试</span>'
      + '  <span class="subtitle">选好岗位就能开口练习，简历可以稍后再补。</span></div>'
      + ' <div class="main-card" id="mainCard">'
      + '  <div class="main-icon">◎</div>'
      + '  <div class="main-text"><span class="main-title">选择岗位</span><span class="main-desc">必选 · 决定出题方向</span>'
      + '   <span class="main-value' + (p.selectedPositionName ? ' chosen' : '') + '">' + (p.selectedPositionName ? esc(p.selectedPositionName) : '技术研发 / 产品设计 / 数据智能 / 市场运营') + '</span></div>'
      + '  <span class="main-arrow">›</span></div>'
      + resumeHtml
      + ' <input type="file" id="resumeInput" accept="image/*,.pdf,.doc,.docx,.txt" style="display:none">'
      + ' <div class="bottom-bar"><button class="primary-btn" id="btnPrepareStart">开始模拟面试 →</button></div>'
      + '</div>'
      + sheetHtml;
    $('navBack').style.display = 'block';

    $('mainCard').onclick = function () {
      p.activeGroup = p.selectedGroupId || p.activeGroup;
      p.showPicker = true; renderPrepare();
    };
    if ($('resumeCard')) $('resumeCard').onclick = function () { $('resumeInput').click(); };
    if ($('savedEdit')) $('savedEdit').onclick = function () {
      var rec = resumeStore && resumeStore.load();
      if (rec) {
        state.resumeProfile = rec.profile;
        state.resumeDraft = Object.assign({}, rec.draft, { confirmed: true });
      }
      state.view = 'resumeProfile'; renderHome();
    };
    if ($('savedReupload')) $('savedReupload').onclick = function () { $('resumeInput').click(); };
    if ($('savedDel')) $('savedDel').onclick = function () {
      showModal({
        title: '删除简历', content: '删除后将不再保存这份简历，下次需要重新上传。确定删除吗？',
        buttons: [{ text: '取消' }, { text: '删除', primary: true, onClick: function () {
          if (resumeStore) resumeStore.clear();
          state.resumeDraft = null; state.resumeProfile = null;
          p.resumeName = ''; p.resumeKind = '';
          toast('已删除'); renderPrepare();
        } }],
      });
    };
    $('resumeInput').onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) { e.target.value = ''; return; }
      var isImg = /\.(png|jpe?g|gif|webp|bmp|heic)$/i.test(f.name) || (f.type && f.type.indexOf('image') >= 0);
      var draft = {
        kind: isImg ? 'image' : 'file', name: f.name, displayName: f.name,
        url: URL.createObjectURL(f), mime: f.type || 'image/jpeg',
        remark: '', tags: [], confirmed: false,
      };
      state.resumeDraft = draft;
      if (isImg) {
        // 图片：base64 交给视觉模型
        var reader = new FileReader();
        reader.onload = function () {
          draft.base64 = String(reader.result || '').split(',')[1] || '';
          state.view = 'resumeRecognizing'; renderHome(); startResumeRecognize();
        };
        reader.onerror = function () {
          state.view = 'resumeRecognizing'; renderHome(); startResumeRecognize();
        };
        reader.readAsDataURL(f);
      } else {
        // PDF/文档：读成 ArrayBuffer，统一进同一识别页（提取文字链路）
        var r2 = new FileReader();
        r2.onload = function () {
          draft.arrayBuffer = r2.result;
          state.view = 'resumeRecognizing'; renderHome(); startResumeRecognize();
        };
        r2.onerror = function () {
          state.view = 'resumeRecognizing'; renderHome(); startResumeRecognize();
        };
        r2.readAsArrayBuffer(f);
      }
      e.target.value = '';
    };
    if ($('resumeDel')) $('resumeDel').onclick = function (e) {
      e.stopPropagation();
      p.resumeName = ''; p.resumeKind = '';
      state.resumeDraft = null; state.resumeProfile = null;
      renderPrepare();
    };
    $('navBack').onclick = function () { state.view = 'home'; renderHome(); };
    $('btnPrepareStart').onclick = function () {
      if (!p.selectedBank) { p.showPicker = true; renderPrepare(); toast('请先选择岗位'); return; }
      state.selectedPosition = p.selectedBank;
      state.selectedDifficulty = p.difficulty;
      navigate('voice', 'position=' + p.selectedBank + '&difficulty=' + p.difficulty + '&label=' + encodeURIComponent(p.selectedPositionName));
    };

    if (p.showPicker) {
      $('pickerClose').onclick = function () { p.showPicker = false; renderPrepare(); };
      $('pickerMask').onclick = function (e) { if (e.target === $('pickerMask')) { p.showPicker = false; renderPrepare(); } };
      $('pickerSheet').onclick = function (e) { e.stopPropagation(); };
      document.querySelectorAll('.group-col .group-item').forEach(function (el) {
        el.onclick = function () { p.activeGroup = el.dataset.id; renderPrepare(); };
      });
      document.querySelectorAll('.child-col .child-item').forEach(function (el) {
        el.onclick = function () {
          var child = bank.findChild(p.activeGroup, el.dataset.id);
          if (!child) return;
          p.selectedGroupId = p.activeGroup;
          p.selectedChildId = child.id;
          p.selectedPositionName = child.name;
          p.selectedBank = child.bank;
          renderPrepare();
        };
      });
      if ($('pickedX')) $('pickedX').onclick = function () {
        p.selectedGroupId = ''; p.selectedChildId = ''; p.selectedPositionName = ''; p.selectedBank = '';
        renderPrepare();
      };
      $('sheetConfirm').onclick = function () { p.showPicker = false; renderPrepare(); };
    }
  }

  // ---------- 简历预览 / 编辑 / 确认 ----------
  var TAG_OPTIONS = ['应届生', '1-3年', '3-5年', '5年以上', '技术岗', '产品岗', '运营岗', '设计岗'];
  function renderResumeConfirm() {
    var d = state.resumeDraft;
    if (!d) { state.view = 'prepare'; renderHome(); return; }
    var isImg = d.kind === 'image';
    var previewHtml = isImg && d.url
      ? '<img class="rc-preview-img" src="' + d.url + '" alt="">'
      : '<div class="rc-doc-icon">' + (isImg ? '图' : '文') + '</div>'
        + '<div class="rc-doc-name">' + esc(d.name) + '</div>'
        + '<div class="rc-doc-hint">点击预览完整内容</div>';
    var tagHtml = TAG_OPTIONS.map(function (t) {
      var active = d.tags.indexOf(t) >= 0 ? ' active' : '';
      return '<span class="rc-tag' + active + '" data-tag="' + t + '">' + t + '</span>';
    }).join('');

    $('page-home').innerHTML = ''
      + '<div class="rc-page">'
      + ' <div class="rc-preview" id="rcPreview">' + previewHtml
      + '  <span class="rc-badge">' + (isImg ? '截图' : '文档') + '</span></div>'
      + ' <div class="rc-section"><div class="rc-label">简历名称</div>'
      + '  <input class="rc-input" id="rcName" value="' + esc(d.displayName) + '" maxlength="40"></div>'
      + ' <div class="rc-section"><div class="rc-label">备注</div>'
      + '  <textarea class="rc-textarea" id="rcRemark" maxlength="200" placeholder="补充说明，比如目标岗位、重点经历（选填）">' + esc(d.remark) + '</textarea></div>'
      + ' <div class="rc-section"><div class="rc-label">标签 <span class="rc-label-tip">可多选</span></div>'
      + '  <div class="rc-tags" id="rcTags">' + tagHtml + '</div></div>'
      + ' <div class="rc-notice">简历支持自主修改、删除隐私信息，改动后请保存</div>'
      + ' <div class="rc-bar">'
      + '  <button class="rc-btn rc-ghost" id="rcReupload">重新上传</button>'
      + '  <button class="rc-btn rc-danger" id="rcDelete">删除</button>'
      + '  <button class="rc-btn rc-primary" id="rcConfirm">确认使用</button>'
      + ' </div>'
      + '</div>';

    $('navBack').style.display = 'block';
    $('navBack').onclick = function () { state.view = 'prepare'; renderHome(); };
    $('rcPreview').onclick = function () {
      if (!d.url) { toast('此格式暂不支持内嵌预览'); return; }
      if (isImg) window.open(d.url, '_blank');
      else window.open(d.url, '_blank');
    };
    $('rcName').oninput = function (e) { d.displayName = e.target.value; };
    $('rcRemark').oninput = function (e) { d.remark = e.target.value; };
    document.querySelectorAll('#rcTags .rc-tag').forEach(function (el) {
      el.onclick = function () {
        var t = el.dataset.tag;
        var idx = d.tags.indexOf(t);
        if (idx >= 0) d.tags.splice(idx, 1); else d.tags.push(t);
        el.classList.toggle('active');
      };
    });
    $('rcConfirm').onclick = function () {
      d.displayName = (d.displayName || d.name || '').trim();
      d.confirmed = true;
      state.prepare.resumeName = d.displayName;
      state.prepare.resumeKind = d.kind;
      state.resumeDraft = d;
      toast('简历已确认');
      state.view = 'prepare'; renderHome();
    };
    $('rcReupload').onclick = function () {
      state.resumeDraft = null;
      state.view = 'prepare'; renderHome();
    };
    $('rcDelete').onclick = function () {
      showModal({
        title: '删除简历', content: '确定删除这份简历吗？',
        buttons: [
          { text: '取消' },
          { text: '删除', primary: true, onClick: function () {
            state.resumeDraft = null;
            state.prepare.resumeName = ''; state.prepare.resumeKind = '';
            toast('已删除'); state.view = 'prepare'; renderHome();
          } },
        ],
      });
    };
  }

  // ---------- 简历识别：识别中过渡页 → 结构化资料页 ----------
  function stopRecognizeTimers() {
    if (state.recognizeTimer) { clearInterval(state.recognizeTimer); state.recognizeTimer = null; }
    if (state.recognizeTipTimer) { clearInterval(state.recognizeTipTimer); state.recognizeTipTimer = null; }
  }

  function backFromRecognize() {
    stopRecognizeTimers();
    state.recognizeToken += 1;
    state.view = 'prepare'; renderHome();
  }

  function updateRecognizeVisual() {
    var bar = $('rrFill');
    var pct = $('rrPercent');
    var tip = $('rrTip');
    if (bar) bar.style.width = state.recognizeProgress + '%';
    if (pct) pct.textContent = state.recognizeProgress + '%';
    if (tip) tip.textContent = state.recognizeTip;
  }

  function startResumeRecognize() {
    var token = ++state.recognizeToken;
    var draft = state.resumeDraft;
    var isDoc = draft && draft.kind === 'file' && !draft.text;
    state.recognizeProgress = 8;
    var tips = isDoc ? [
      '正在读取简历文档…',
      '正在提取文档中的文字…',
      '正在识别简历中的各大项…',
      '正在整理各项描述内容…',
    ] : [
      '正在读取简历截图…',
      '正在识别简历中的各大项…',
      '正在提取每个大项的描述…',
      '正在整理识别结果…',
    ];
    state.recognizeTip = tips[0];
    var tipIndex = 0;
    stopRecognizeTimers();

    state.recognizeTimer = setInterval(function () {
      if (state.view !== 'resumeRecognizing' || token !== state.recognizeToken) { stopRecognizeTimers(); return; }
      var p = state.recognizeProgress;
      if (p < 88) { state.recognizeProgress = p + Math.ceil((88 - p) * 0.2); updateRecognizeVisual(); }
    }, 220);
    state.recognizeTipTimer = setInterval(function () {
      if (state.view !== 'resumeRecognizing' || token !== state.recognizeToken) return;
      tipIndex = Math.min(tipIndex + 1, tips.length - 1);
      state.recognizeTip = tips[tipIndex];
      updateRecognizeVisual();
    }, 460);

    // 把 PDF 渲染成图片，走视觉模型链路（中文/图形化标题都能读）
    var fallbackToImages = function (tip, failMsg) {
      state.recognizeTip = tip;
      updateRecognizeVisual();
      renderPdfImages(
        { arrayBuffer: draft.arrayBuffer, base64: draft.base64, url: draft.url },
        function (e2, images) {
          if (token !== state.recognizeToken) return;
          if (e2 || !images || !images.length) {
            stopRecognizeTimers();
            state.recognizeError = failMsg || '这份 PDF 没有可识别内容，请改上传截图';
            renderResumeRecognizing(true);
            return;
          }
          // 清掉文字源，强制 parseResume 走图片链路
          draft.images = images;
          draft.text = '';
          runParse(true, true);
        }
      );
    };

    // fromImage=true 表示当前已是图片链路，质量不达标时不再重复降级，直接判失败
    var runParse = function (allowFallback, fromImage) {
      parser.parseResume(draft, function (err, profile, meta) {
        stopRecognizeTimers();
        if (token !== state.recognizeToken) return;
        if (err) { state.recognizeError = err.message || '识别失败'; renderResumeRecognizing(true); return; }

        // 质量校验：文本链路若只提到空标题/极少内容，自动降级到图片链路重识别
        if (allowFallback && !isProfileUsable(profile) && draft.kind === 'file') {
          var canRender = draft.arrayBuffer || draft.base64 || draft.url;
          if (canRender) {
            fallbackToImages('文字层内容不足，正在转为图片重新识别…', '文字层内容不足且图片转换失败，请改上传截图');
            return;
          }
        }
        // 图片链路仍质量不达标 → 明确失败，不展示空结果
        if (fromImage && !isProfileUsable(profile)) {
          state.recognizeError = '没能从简历里读出有效内容，请上传更清晰的 PDF 或截图';
          renderResumeRecognizing(true);
          return;
        }

        var isText = meta && meta.source === 'text';
        state.resumeProfile = Object.assign({}, profile, {
          source: isText ? 'file' : 'image',
          imagePath: isText ? '' : (draft.url || ''),
          imageName: draft.name || '',
          recognizedBy: (meta && meta.isReal) ? 'ai' : 'mock',
          fileKind: draft.kind,
        });
        state.recognizeProgress = 100;
        state.recognizeTip = (meta && meta.isReal) ? '识别完成，正在整理结果…' : '识别完成（演示数据）';
        updateRecognizeVisual();
        setTimeout(function () {
          if (token !== state.recognizeToken) return;
          state.view = 'resumeProfile'; renderHome();
        }, 320);
      });
    };

    // PDF/文档：先提取文字，再走同一解析链路（输出格式完全一致）
    if (isDoc && pdfText && pdfText.hasExtractor()) {
      pdfText.extractText(
        { arrayBuffer: draft.arrayBuffer, base64: draft.base64, url: draft.url, name: draft.name },
        function (err, text) {
          if (token !== state.recognizeToken) return;
          if (err) {
            // 文字提取失败：渲染成图片走视觉链路（兼容特殊 PDF）
            fallbackToImages('正在读取文档图片…', (err && err.message) || '文档读取失败');
            return;
          }
          var trimmed = String(text || '').trim();
          if (trimmed) {
            // 有文字层：走文本模型结构化；结果质量不达标会自动降级到图片
            draft.text = text;
            runParse(true, false);
          } else {
            // 图片型 PDF（扫描件/截图转PDF）无文字层：渲染成图片走视觉模型
            fallbackToImages('简历是图片版，正在转为图片识别…', '这份 PDF 没有可识别内容，请改上传截图');
          }
        }
      );
    } else {
      runParse(false, false);
    }
  }

  function renderResumeRecognizing(failed) {
    navTitle.textContent = '识别简历';
    $('navBack').style.display = 'block';
    $('navBack').onclick = backFromRecognize;

    var stage = failed
      ? '<div class="rr-fail">!</div>'
      : '<div class="rr-card"><div class="rr-scan"></div>'
        + '<i class="rr-line short"></i><i class="rr-line long"></i><i class="rr-line mid"></i>'
        + '<i class="rr-line long"></i><i class="rr-line mid"></i><i class="rr-line short"></i></div>';

    var failReason = '没能读取到简历内容，可以重新上传或手动填写。';
    var ferr = String(state.recognizeError || '');
    if (ferr.indexOf('login') >= 0 || ferr.indexOf('登录') >= 0) {
      failReason = 'AI 识别需要先登录，请登录后重试，或选择手动填写。';
    } else if (ferr.indexOf('quota') >= 0 || ferr.indexOf('额度') >= 0) {
      failReason = 'AI 识别额度暂时用完，请稍后重试，或选择手动填写。';
    } else if (ferr.indexOf('网络') >= 0 || ferr.indexOf('network') >= 0 || ferr.indexOf('fetch') >= 0) {
      failReason = '网络连接失败，请检查网络后重试。';
    } else if (ferr) {
      failReason = '识别失败：' + esc(ferr.slice(0, 80));
    }
    var status = failed
      ? '<div class="rr-title">识别失败</div><div class="rr-tip">' + failReason + '</div>'
      : '<div class="rr-title">正在识别简历</div><div class="rr-tip" id="rrTip">' + esc(state.recognizeTip) + '</div>'
        + '<div class="rr-progress"><div class="rr-track"><div class="rr-fill" id="rrFill" style="width:' + state.recognizeProgress + '%"></div></div>'
        + '<span class="rr-percent" id="rrPercent">' + state.recognizeProgress + '%</span></div>';

    var actions = failed
      ? '<div class="rr-actions"><button class="rr-btn ghost" id="rrReupload">重新上传</button>'
        + '<button class="rr-btn primary" id="rrManual">手动填写</button></div>'
      : '';

    $('page-home').innerHTML = ''
      + '<div class="rr-page"><div class="rr-glow"></div>'
      + ' <div class="rr-stage">' + stage + '</div>'
      + status + actions
      + ' <div class="rr-footnote">简历支持自主修改、删除隐私信息，改动后请保存</div></div>';

    if (failed) {
      $('rrReupload').onclick = function () { state.resumeDraft = null; backFromRecognize(); };
      $('rrManual').onclick = function () {
        var d = state.resumeDraft || {};
        state.resumeProfile = Object.assign(window.AppData.resumeParser.emptyProfile(), {
          source: 'manual', imagePath: d.url || '', imageName: d.name || '',
        });
        state.view = 'resumeProfile'; renderHome();
      };
    }
  }

  function renderResumeProfile() {
    var d = state.resumeProfile;
    if (!d) { state.view = 'prepare'; renderHome(); return; }
    var parser = window.AppData.resumeParser;
    var isManual = d.source === 'manual';
    var sections = parser.buildSections(d);
    navTitle.textContent = '简历信息';
    $('navBack').style.display = 'block';
    $('navBack').onclick = function () { state.view = 'prepare'; renderHome(); };

    var cards = sections.map(function (s) {
      return '<div class="rp-section" data-key="' + s.key + '">'
        + '<div class="rp-sec-icon">' + s.icon + '</div>'
        + '<div class="rp-sec-body"><div class="rp-sec-line"><span class="rp-sec-title">' + s.title + '</span>'
        + '<span class="rp-sec-count">' + s.count + ' 项</span></div>'
        + '<div class="rp-sec-summary">' + esc(s.summary) + '</div></div>'
        + '<span class="rp-sec-arrow">›</span></div>';
    }).join('');

    var customCount = parser.countCustomSections(d);
    var maxCustom = parser.MAX_CUSTOM_SECTIONS;
    var addCard = customCount < maxCustom
      ? '<div class="rp-add" id="rpAdd">'
        + '<div class="rp-add-icon">＋</div>'
        + '<div class="rp-add-text"><span class="rp-add-title">新增自定义大项</span>'
        + '<span class="rp-add-desc">补充简历里没有的内容 · 最多 ' + maxCustom + ' 项（' + customCount + '/' + maxCustom + '）</span></div>'
        + '<span class="rp-add-arrow">›</span></div>'
      : '';

    $('page-home').innerHTML = ''
      + '<div class="rp-page rp-profile-page">'
      + ' <div class="rp-top">'
      + (d.imagePath ? '<img class="rp-image" src="' + d.imagePath + '" alt="">' : '<div class="rp-doc">文</div>')
      + '  <span class="rp-badge">' + (isManual ? '手动填写' : (d.recognizedBy === 'mock' ? '演示数据' : 'AI 已识别')) + '</span></div>'
      + ' <div class="rp-tip"><i></i>' + (isManual ? '手动填写模式' : 'AI 已按简历原文提取以下大项') + '，点开大项可编辑</div>'
      + ' <div class="rp-section-list" id="rpSectionList">' + cards + '</div>'
      + addCard
      + ' <div class="rp-notice">简历支持自主修改、删除隐私信息，改动后请保存</div>'
      + ' <div class="rp-actions"><button class="rp-btn ghost" id="rpReupload">重新上传</button>'
      + '  <button class="rp-btn danger" id="rpDelete">删除</button>'
      + '  <button class="rp-btn primary" id="rpConfirm">确认使用</button></div>'
      + '</div>';

    $('rpSectionList').onclick = function (e) {
      var el = e.target.closest ? e.target.closest('.rp-section') : null;
      if (!el) return;
      state.sectionKey = el.dataset.key;
      state.view = 'resumeSectionEdit'; renderHome();
    };
    if ($('rpAdd')) $('rpAdd').onclick = function () {
      if (parser.countCustomSections(d) >= parser.MAX_CUSTOM_SECTIONS) {
        toast('最多新增 ' + parser.MAX_CUSTOM_SECTIONS + ' 个大项'); return;
      }
      state.sectionKey = 'new';
      state.view = 'resumeSectionEdit'; renderHome();
    };
    $('rpConfirm').onclick = function () {
      // 兼容真实大项结构：姓名不是必填
      var displayName = (d.name || '').trim() || '我的简历';
      d.name = displayName;
      state.resumeProfile = d;
      state.resumeDraft = Object.assign({}, state.resumeDraft || {}, {
        kind: 'image', name: displayName + '的简历', displayName: displayName + '的简历',
        remark: (d.summary || '').slice(0, 200), tags: (d.skills || []).slice(), confirmed: true,
      });
      // 写入本机存档：下次进入准备页直接复用
      if (resumeStore) {
        var record = resumeStore.buildRecord(d, state.resumeDraft);
        record.sections = parser.buildSections(d).length;
        resumeStore.save(record);
      }
      state.prepare.resumeName = state.resumeDraft.displayName;
      state.prepare.resumeKind = 'image';
      toast('简历已保存');
      state.view = 'prepare'; renderHome();
    };
    $('rpReupload').onclick = function () {
      state.resumeDraft = null; state.resumeProfile = null;
      state.view = 'prepare'; renderHome();
    };
    $('rpDelete').onclick = function () {
      showModal({
        title: '删除简历', content: '确定删除这份简历吗？',
        buttons: [{ text: '取消' }, { text: '删除', primary: true, onClick: function () {
          if (resumeStore) resumeStore.clear();
          state.resumeDraft = null; state.resumeProfile = null;
          state.prepare.resumeName = ''; state.prepare.resumeKind = '';
          toast('已删除'); state.view = 'prepare'; renderHome();
        } }],
      });
    };
  }

  function renderResumeSectionEdit() {
    var d = state.resumeProfile;
    var parser = window.AppData.resumeParser;
    if (!d) { state.view = 'prepare'; renderHome(); return; }
    var section = parser.getSectionForEdit(d, state.sectionKey);
    if (!section) { state.view = 'resumeProfile'; renderHome(); return; }
    var editType = section.type;
    var isNew = state.sectionKey === 'new';
    var headTitle = isNew ? '新增自定义大项' : (section.title || '编辑大项');
    navTitle.textContent = headTitle;
    $('navBack').style.display = 'block';
    $('navBack').onclick = function () { state.view = 'resumeProfile'; renderHome(); };

    var bodyHtml = '';

    if (editType === 'real') {
      // 真实大项 / 新增大项：标题 + 一个大文本框直接显示全部描述（每行一条，点击即可编辑）
      var itemsText = (section.items || []).join('\n');
      bodyHtml = ''
        + '<div class="rp-field"><label class="rp-field-label">板块名称</label>'
        + '<input class="rp-input" id="secTitle" type="text" value="' + esc(isNew ? '' : section.title) + '" placeholder="如：教育背景"></div>'
        + '<div class="rp-field"><label class="rp-field-label">板块内容（每行一条，点击直接编辑）</label>'
        + '<textarea class="rp-area rp-content-area" id="secItems" placeholder="输入板块内容，每行一条">' + esc(itemsText) + '</textarea></div>';
    } else {
      // 旧固定字段（兼容历史数据 / 手动填写）
      function fieldHtml(f) {
        var v = d[f.key];
        var label = '<label class="rp-field-label">' + f.label + '</label>';
        if (f.type === 'picker') {
          var list = parser.resolveOptions(f.options) || [];
          var opts = list.map(function (o) {
            return '<option value="' + esc(o) + '"' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>';
          }).join('');
          return '<div class="rp-field">' + label + '<select class="rp-input" data-field="' + f.key + '">' + opts + '</select></div>';
        }
        if (f.type === 'textarea') {
          return '<div class="rp-field">' + label + '<textarea class="rp-area" data-field="' + f.key + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(v || '') + '</textarea></div>';
        }
        if (f.type === 'tags') {
          var list2 = parser.resolveOptions(f.options) || [];
          var cur = Array.isArray(v) ? v : [];
          var tags = list2.map(function (o) {
            return '<span class="rp-skill' + (cur.indexOf(o) >= 0 ? ' active' : '') + '" data-tag="' + esc(o) + '">' + esc(o) + '</span>';
          }).join('');
          return '<div class="rp-field">' + label + '<div class="rp-skills" data-tags="' + f.key + '">' + tags + '</div></div>';
        }
        return '<div class="rp-field">' + label + '<input class="rp-input" data-field="' + f.key + '" type="' + (f.type === 'number' ? 'number' : 'text') + '" value="' + esc(v || '') + '" placeholder="' + esc(f.placeholder || '') + '"></div>';
      }
      bodyHtml = (section.def.fields || []).map(fieldHtml).join('');
    }

    $('page-home').innerHTML = ''
      + '<div class="rp-page rp-edit-page">'
      + ' <div class="rp-edit-head"><div class="rp-edit-icon">✎</div><div>'
      + '  <div class="rp-edit-title">' + esc(headTitle) + '</div><div class="rp-edit-sub">简历支持自主修改、删除隐私信息，改动后请保存</div></div></div>'
      + ' <div class="rp-field-list" id="rpFieldList">' + bodyHtml + '</div>'
      + ' <div class="rp-actions"><button class="rp-btn primary" id="rpSave">保存</button></div>'
      + '</div>';

    // legacy 固定字段：标签点击切换（真实大项无需要监听的事件）
    if (editType !== 'real') {
      $('rpFieldList').onclick = function (e) {
        var tagEl = e.target.closest ? e.target.closest('[data-tag]') : null;
        if (!tagEl) return;
        var box = tagEl.parentNode;
        var key = box.dataset.tags;
        var t = tagEl.dataset.tag;
        var arr = (state.resumeProfile[key] || []).slice();
        var i = arr.indexOf(t);
        if (i >= 0) arr.splice(i, 1); else arr.push(t);
        state.resumeProfile[key] = arr;
        tagEl.classList.toggle('active');
      };
    }

    $('rpSave').onclick = function () {
      if (editType === 'real') {
        var titleEl = $('secTitle');
        var title = titleEl ? titleEl.value.trim() : '未命名板块';
        var itemsEl = $('secItems');
        var itemsText = itemsEl ? itemsEl.value : '';
        // 按换行拆分，每行一条；兼容中文分号/换行
        var items = itemsText.split(/\r?\n/).map(function (v) { return v.trim(); }).filter(Boolean);
        if (!Array.isArray(state.resumeProfile.sections)) state.resumeProfile.sections = [];
        if (isNew) {
          if (parser.countCustomSections(state.resumeProfile) >= parser.MAX_CUSTOM_SECTIONS) {
            toast('最多新增 ' + parser.MAX_CUSTOM_SECTIONS + ' 个大项'); return;
          }
          state.resumeProfile.sections.push({ title: title || '未命名板块', items: items, custom: true });
        } else {
          var idx = section.index;
          var prevCustom = !!(state.resumeProfile.sections[idx] && state.resumeProfile.sections[idx].custom);
          state.resumeProfile.sections[idx] = { title: title || '未命名板块', items: items, custom: prevCustom };
        }
      } else {
        document.querySelectorAll('#rpFieldList [data-field]').forEach(function (el) {
          state.resumeProfile[el.dataset.field] = el.value;
        });
      }
      toast('已保存');
      state.view = 'resumeProfile'; renderHome();
    };
  }

  // ---------- 实战面试：AI 定制出题 → 动态追问 → 智能评分 ----------
  function initPracticePrepare() {
    var pp = state.pp;
    if (!pp.activeGroupId) pp.activeGroupId = 'tech';
  }

  function renderPracticePrepare() {
    var pp = state.pp;
    navTitle.textContent = '实战面试';
    if ($('navBack')) {
      $('navBack').style.display = 'block';
      $('navBack').onclick = function () { state.view = 'home'; renderHome(); };
    }
    var groups = bank.POSITION_GROUPS;
    var group = bank.findGroup(pp.activeGroupId) || groups[0];
    var children = group.children || [];
    var profile = state.resumeProfile;
    var hasResume = !!profile;
    var resumeName = profile ? (profile.name || '已识别简历') : '';
    var profileSummary = hasResume ? practical.profileToText(profile).split('\n').slice(0, 3).join(' · ') : '';

    var tabsHtml = groups.map(function (g) {
      return '<div class="pp-group-tab' + (g.id === pp.activeGroupId ? ' active' : '') + '" data-g="' + g.id + '">' + esc(g.name) + '</div>';
    }).join('');
    var childHtml = children.map(function (c) {
      var active = c.id === pp.selectedChildId && pp.selectedGroupId === pp.activeGroupId;
      return '<div class="pp-child' + (active ? ' active' : '') + '" data-c="' + c.id + '">'
        + '<span class="pp-child-name">' + esc(c.name) + '</span>' + (active ? '<span class="pp-child-check">✓</span>' : '') + '</div>';
    }).join('');
    var countHtml = [3, 5, 8].map(function (n) {
      return '<div class="pp-count' + (pp.count === n ? ' active' : '') + '" data-n="' + n + '">' + n + ' 题</div>';
    }).join('');

    $('page-home').innerHTML = ''
      + '<div class="pp-page">'
      + ' <div class="pp-head"><span class="pp-tag">AI 实战</span><div class="pp-title">实战面试</div>'
      + '  <div class="pp-subtitle">AI 结合你的简历与岗位 JD，定制真实面试场景</div></div>'
      + ' <div class="pp-card" id="ppPick"><div class="pp-card-icon">◎</div><div class="pp-card-text">'
      + '  <span class="pp-card-title">选择岗位</span><span class="pp-card-desc">必选 · 决定出题方向</span>'
      + '  <span class="pp-card-value' + (pp.selectedName ? ' chosen' : '') + '">' + esc(pp.selectedName || '技术研发 / 产品设计 / 数据智能 / 市场运营') + '</span></div><span class="pp-arrow">›</span></div>'
      + ' <div class="pp-card ' + (hasResume ? 'resume-on' : '') + '" id="ppResume"><div class="pp-card-icon">简</div><div class="pp-card-text">'
      + '  <span class="pp-card-title">' + (hasResume ? '已加载简历' : '上传简历') + '</span>'
      + '  <span class="pp-card-desc' + (hasResume ? ' chosen' : '') + '">' + (hasResume ? esc(resumeName) : '建议上传 · 让 AI 结合你的经历出题') + '</span>'
      + '  ' + (hasResume ? '<span class="pp-profile-summary">' + esc(profileSummary) + '</span>' : '') + '</div><span class="pp-arrow">›</span></div>'
      + ' <div class="pp-card jd-card"><div class="pp-card-icon">JD</div><div class="pp-card-body">'
      + '  <div class="pp-card-text"><span class="pp-card-title">岗位 JD</span><span class="pp-card-desc">选填 · 粘贴招聘要求，出题更精准</span></div>'
      + '  <textarea class="pp-jd-input" id="ppJD" placeholder="粘贴你想应聘岗位的 JD，例如：负责 B 端中台开发，要求 3 年以上 React 经验…">' + esc(pp.jd) + '</textarea>'
      + '  <span class="pp-jd-count" id="ppJDCount">' + (pp.jd || '').length + '/1500</span></div></div>'
      + ' <div class="pp-section"><div class="pp-section-title">题目数量</div><div class="pp-count-row" id="ppCounts">' + countHtml + '</div></div>'
      + ' <div class="pp-notice"><span class="pp-notice-dot"></span><span>AI 出题 · 动态追问 · 智能点评' + (practical.hasChat() ? '' : '（当前为演示模式）') + '</span></div>'
      + ' <div class="pp-bottom"><button class="pp-primary" id="ppStart">开始实战面试 →</button></div>'
      + '</div>'
      + (pp.showPicker ? '<div class="pp-mask" id="ppMask"><div class="pp-sheet">'
        + '<div class="pp-sheet-head"><span class="pp-sheet-title">选择面试岗位</span><span class="pp-sheet-close" id="ppClose">✕</span></div>'
        + '<div class="pp-sheet-body"><div class="pp-group-tabs" id="ppTabs">' + tabsHtml + '</div>'
        + '<div class="pp-child-list" id="ppChildren">' + childHtml + '</div></div></div></div>' : '');

    $('ppPick').onclick = function () { pp.showPicker = true; renderPracticePrepare(); };
    var resumeEl = $('ppResume');
    if (resumeEl) resumeEl.onclick = function () {
      showModal({ title: '上传简历', content: '请在「模拟面试」里上传简历并确认后，再回到实战面试，AI 就能结合你的经历定制题目。', buttons: [{ text: '知道了' }] });
    };
    $('ppJD').oninput = function (e) { pp.jd = e.target.value; $('ppJDCount').textContent = pp.jd.length + '/1500'; };
    $('ppCounts').onclick = function (e) {
      var el = e.target.closest ? e.target.closest('.pp-count') : null;
      if (!el) return;
      pp.count = Number(el.dataset.n);
      renderPracticePrepare();
    };
    $('ppStart').onclick = function () {
      if (!pp.selectedBank) { toast('请先选择岗位'); pp.showPicker = true; renderPracticePrepare(); return; }
      startPracticeInterview();
    };
    if (pp.showPicker) {
      $('ppClose').onclick = function () { pp.showPicker = false; renderPracticePrepare(); };
      $('ppMask').onclick = function (e) { if (e.target.id === 'ppMask') { pp.showPicker = false; renderPracticePrepare(); } };
      $('ppTabs').onclick = function (e) {
        var el = e.target.closest ? e.target.closest('.pp-group-tab') : null;
        if (!el) return;
        pp.activeGroupId = el.dataset.g; renderPracticePrepare();
      };
      $('ppChildren').onclick = function (e) {
        var el = e.target.closest ? e.target.closest('.pp-child') : null;
        if (!el) return;
        var child = bank.findChild(pp.activeGroupId, el.dataset.c);
        var g = bank.findGroup(pp.activeGroupId);
        if (!child || !g) return;
        pp.selectedChildId = child.id; pp.selectedGroupId = g.id;
        pp.selectedBank = child.bank; pp.selectedName = child.name;
        pp.showPicker = false; renderPracticePrepare();
      };
    }
  }

  var pvTimer = null;
  function startPracticeInterview() {
    var pp = state.pp;
    state.pv = {
      positionName: pp.selectedName,
      profile: state.resumeProfile,
      jd: pp.jd || '',
      questions: [], answers: [], index: 0, phase: 'main',
      messages: [], msgSeq: 0, thinking: false, finished: false,
      preparing: true, isRealAI: practical.hasChat(), startAt: Date.now(),
    };
    state.view = 'practiceInterview';
    renderPracticeInterview();
    practical.planInterview({
      profile: state.pv.profile, jd: state.pv.jd,
      positionName: state.pv.positionName, count: pp.count,
    }, function (plan) {
      var pv = state.pv;
      if (!pv) return;
      pv.questions = plan.questions;
      pv.isRealAI = !!(plan.isReal && practical.hasChat());
      pv.preparing = false;
      pvPushAI(plan.opening, 'greeting');
      pvAskMain(0);
      renderPracticeInterview();
      if (pvTimer) clearInterval(pvTimer);
      pvTimer = setInterval(function () {
        var el = $('pvTimer');
        if (el && state.pv) el.textContent = ai.formatDuration(Math.floor((Date.now() - state.pv.startAt) / 1000));
      }, 1000);
    });
  }

  function pvNextId() { state.pv.msgSeq += 1; return 'pmsg-' + state.pv.msgSeq; }
  function pvPushAI(text, kind, extra) {
    var m = Object.assign({ id: pvNextId(), role: 'ai', text: text, kind: kind || 'message' }, extra || {});
    state.pv.messages.push(m);
  }
  function pvPushUser(text) { state.pv.messages.push({ id: pvNextId(), role: 'user', text: text }); }
  function pvAskMain(index) {
    var pv = state.pv, q = pv.questions[index];
    pv.phase = 'main';
    pvPushAI(q.text, 'question', { category: q.category });
  }

  function renderPracticeInterview() {
    var pv = state.pv;
    if (!pv) return;
    navTitle.textContent = '实战面试中';
    if ($('navBack')) $('navBack').style.display = 'none';

    if (pv.preparing) {
      $('page-home').innerHTML = ''
        + '<div class="pi-preparing">'
        + ' <div class="pi-prep-ring"><div class="pi-prep-core">AI</div></div>'
        + ' <div class="pi-prep-title">正在定制你的专属面试</div>'
        + ' <div class="pi-prep-tip">AI 正在阅读你的简历与岗位 JD，定制专属面试题…</div>'
        + ' <div class="pi-prep-steps">'
        + '  <div class="pi-prep-step"><span class="pi-step-dot on"></span>读取简历信息</div>'
        + '  <div class="pi-prep-step"><span class="pi-step-dot on"></span>理解岗位 JD</div>'
        + '  <div class="pi-prep-step"><span class="pi-step-dot pulse"></span>生成定制问题</div>'
        + ' </div></div>';
      return;
    }

    var pct = pv.index === 0 ? 8 : Math.round(pv.index / pv.questions.length * 100);
    var msgs = pv.messages.map(function (m) {
      if (m.role === 'user') return '<div class="chat-row user"><div class="chat-bubble user-b">' + esc(m.text) + '</div></div>';
      var cat = m.category ? '<div class="chat-cat">' + esc(m.category) + '</div>' : '';
      var bubbleClass = 'ai-b' + (m.kind === 'greeting' ? ' soft' : '') + (m.kind === 'followup' ? ' follow' : '');
      var av = m.kind === 'followup' ? '追' : 'AI';
      return '<div class="chat-row ai"><div class="chat-avatar">' + av + '</div><div class="chat-col">' + cat
        + '<div class="chat-bubble ' + bubbleClass + '">' + esc(m.text) + '</div></div></div>';
    }).join('');
    var typing = pv.thinking ? '<div class="chat-row ai"><div class="chat-avatar">AI</div><div class="chat-typing"><i></i><i></i><i></i></div></div>' : '';

    $('page-home').innerHTML = ''
      + '<div class="chat-page">'
      + ' <div class="chat-head"><div class="chat-avatar lg">AI</div><div class="chat-head-txt"><b>AI 面试官 · 实战</b><span>' + esc(pv.positionName) + ' · 实战面试</span></div>'
      + '   <span class="chat-timer" id="pvTimer">' + ai.formatDuration(Math.floor((Date.now() - pv.startAt) / 1000)) + '</span><span class="chat-exit" id="pvExit">结束</span></div>'
      + ' <div class="chat-progress"><div class="chat-track"><div class="chat-fill" style="width:' + pct + '%"></div></div><span>第 ' + (pv.index + 1) + ' / ' + pv.questions.length + ' 题</span></div>'
      + ' <div class="chat-list" id="pvList">' + msgs + typing + '</div>'
      + ' <div class="chat-inputbar"><textarea class="chat-input" id="pvAnswer" placeholder="像真实面试一样作答，先给结论再展开…" ' + (pv.thinking ? 'disabled' : '') + '></textarea>'
      + '   <div class="chat-input-actions"><span class="chat-skip" id="pvSkip">跳过</span><span class="chat-send" id="pvSend">发送</span></div></div>'
      + '</div>';
    var list = $('pvList'); if (list) list.scrollTop = list.scrollHeight;
    $('pvExit').onclick = function () {
      showModal({ title: '结束面试', content: '确定要结束吗？本次作答将不会保存。', buttons: [
        { text: '继续面试', primary: true },
        { text: '确认结束', onClick: function () { if (pvTimer) clearInterval(pvTimer); state.view = 'home'; renderHome(); } },
      ] });
    };
    $('pvSkip').onclick = function () { pvCommit(true); };
    $('pvSend').onclick = function () { pvCommit(false); };
    var ta = $('pvAnswer');
    ta.addEventListener('input', function () { $('pvSend').style.opacity = ta.value.trim().length >= 5 ? '1' : '.5'; });
  }

  function pvCommit(skipped) {
    var pv = state.pv;
    if (!pv || pv.thinking || pv.preparing || pv.finished) return;
    var answer = ($('pvAnswer') ? $('pvAnswer').value : '') || '';
    if (!skipped && answer.trim().length < 5) { toast('请先作答，至少写 5 个字'); return; }
    pvPushUser(skipped ? '（跳过此题）' : answer);
    var idx = pv.index;
    if (pv.phase === 'main') pv.answers[idx] = skipped ? '' : answer.trim();
    else pv.answers[idx] = (pv.answers[idx] || '') + '\n' + (skipped ? '' : answer.trim());
    pv.thinking = true;
    renderPracticeInterview();
    var phase = pv.phase;
    if (phase === 'main') {
      practical.followUp({ question: pv.questions[idx].text, answer: answer, round: 1 }, function (err, text) {
        if (!state.pv || state.pv !== pv) return;
        pv.phase = 'followup';
        pvPushAI(text, 'followup', { category: 'AI 追问' });
        pv.thinking = false;
        renderPracticeInterview();
      });
    } else {
      var next = pv.index + 1;
      if (next >= pv.questions.length) { pv.thinking = false; pvFinish(); return; }
      pv.index = next;
      pvAskMain(next);
      pv.thinking = false;
      renderPracticeInterview();
    }
  }

  function pvFinish() {
    var pv = state.pv;
    if (pv.finished) return;
    pv.finished = true;
    if (pvTimer) clearInterval(pvTimer);
    pvPushAI('我已经记录完你的全部回答，正在生成专属评估报告…', 'closing');
    pv.thinking = true;
    renderPracticeInterview();
    var durationSec = Math.floor((Date.now() - pv.startAt) / 1000);
    var answersRef = pv.answers;
    var qaList = pv.questions.map(function (q, i) {
      return { category: q.category, question: q.text, answer: answersRef[i] || '' };
    });
    practical.evaluate({ qaList: qaList, positionName: pv.positionName, profile: pv.profile }, function (report) {
      var isReal = !!(report.isReal && pv.isRealAI);
      var record = {
        id: String(Date.now()), positionId: 'frontend', difficultyId: 'practical',
        positionName: pv.positionName, difficultyName: '实战面试 · ' + (isReal ? 'AI' : '演示'),
        date: ai.formatDate(new Date()), totalScore: report.totalScore, grade: report.grade,
        summary: report.summary, suggestion: report.suggestion,
        dimensions: report.dimensions, reviews: report.reviews,
        answeredCount: report.reviews.filter(function (r) { return (r.answer || '').trim(); }).length,
        durationSec: durationSec, mode: 'practical',
      };
      store.add(record);
      window.__lastReport = record;
      setTimeout(function () { navigate('report', 'id=' + record.id); }, 600);
    });
  }

  // ---------- 面试（对话式：主问题 → 动态追问 → 下一题）----------
  var ivTimer = null;
  function startInterview(positionId, difficultyId, label) {
    var position = bank.findPosition(positionId) || bank.POSITIONS[0];
    var difficulty = bank.findDifficulty(difficultyId) || bank.DIFFICULTIES[0];
    var questions = bank.getQuestions(position.id, difficulty.id);
    var displayName = label ? decodeURIComponent(label) : position.name;

    state.iv = {
      positionId: position.id,
      difficultyId: difficulty.id,
      positionName: displayName,
      difficultyName: difficulty.name,
      questions: questions,
      answers: [],
      index: 0,
      phase: 'main',
      messages: [],
      msgSeq: 0,
      hintVisible: false,
      thinking: false,
      finished: false,
      startAt: Date.now(),
    };

    pushAI('你好，我是今天的 AI 面试官。我们采用对话式面试：我先提问，你作答后我会追问细节。请像真实面试一样，先给结论，再展开理由和案例。', 'greeting');
    askMain(0);

    if (ivTimer) clearInterval(ivTimer);
    ivTimer = setInterval(function () {
      var el = $('ivTimer');
      if (el && state.iv) el.textContent = ai.formatDuration(Math.floor((Date.now() - state.iv.startAt) / 1000));
    }, 1000);

    setTab('interview');
    renderInterview();
  }

  function ivNextId() {
    state.iv.msgSeq += 1;
    return 'imsg-' + state.iv.msgSeq;
  }
  function pushAI(text, kind, extra) {
    var m = Object.assign({ id: ivNextId(), role: 'ai', text: text, kind: kind || 'message' }, extra || {});
    state.iv.messages.push(m);
  }
  function pushUser(text) {
    state.iv.messages.push({ id: ivNextId(), role: 'user', text: text, kind: 'answer' });
  }
  function askMain(index) {
    var iv = state.iv;
    var q = iv.questions[index];
    iv.phase = 'main';
    iv.hintVisible = false;
    pushAI(q.text, 'question', { category: q.category, number: index + 1, hint: q.hint, showHint: true });
  }

  function renderInterview() {
    var iv = state.iv;
    if (!iv) return;
    var pct = iv.index === 0 ? 8 : Math.round(iv.index / iv.questions.length * 100);

    var msgs = iv.messages.map(function (m) {
      if (m.role === 'user') {
        return '<div class="chat-row user"><div class="chat-bubble user-b">' + esc(m.text) + '</div></div>';
      }
      var cat = m.category ? '<div class="chat-cat">' + esc(m.category) + '</div>' : '';
      var hint = '';
      if (m.showHint) {
        hint = (iv.hintVisible ? '<div class="chat-hint"><b>AI 提示</b>' + esc(m.hint) + '</div>' : '')
          + '<span class="chat-hint-toggle" id="ivHint">' + (iv.hintVisible ? '收起答题思路 ↑' : '查看答题思路 ↓') + '</span>';
      }
      var bubbleClass = 'ai-b' + (m.kind === 'greeting' ? ' soft' : '') + (m.kind === 'followup' ? ' follow' : '');
      return '<div class="chat-row ai"><div class="chat-avatar">AI</div><div class="chat-col">' + cat
        + '<div class="chat-bubble ' + bubbleClass + '">' + esc(m.text) + '</div>' + hint + '</div></div>';
    }).join('');

    var typing = iv.thinking ? '<div class="chat-row ai"><div class="chat-avatar">AI</div><div class="chat-typing"><i></i><i></i><i></i></div></div>' : '';

    $('page-interview').innerHTML = ''
      + '<div class="chat-page">'
      + ' <div class="chat-head"><div class="chat-avatar lg">AI</div><div class="chat-head-txt"><b>AI 面试官</b><span>' + esc(iv.positionName) + ' · ' + esc(iv.difficultyName) + '</span></div>'
      + '   <span class="chat-timer" id="ivTimer">' + ai.formatDuration(Math.floor((Date.now() - iv.startAt) / 1000)) + '</span><span class="chat-exit" id="ivExit">结束</span></div>'
      + ' <div class="chat-progress"><div class="chat-track"><div class="chat-fill" style="width:' + pct + '%"></div></div><span>第 ' + (iv.index + 1) + ' / ' + iv.questions.length + ' 题</span></div>'
      + ' <div class="chat-list" id="chatList">' + msgs + typing + '</div>'
      + ' <div class="chat-inputbar"><textarea class="chat-input" id="ivAnswer" placeholder="输入你的回答，像真实面试一样作答…" ' + (iv.thinking ? 'disabled' : '') + '></textarea>'
      + '   <div class="chat-input-actions"><span class="chat-skip" id="ivSkip">跳过</span><span class="chat-send" id="ivSend">发送</span></div></div>'
      + '</div>';

    var list = $('chatList');
    list.scrollTop = list.scrollHeight;

    var hintToggle = $('ivHint');
    if (hintToggle) hintToggle.onclick = function () { iv.hintVisible = !iv.hintVisible; renderInterview(); };
    $('ivExit').onclick = function () {
      showModal({
        title: '结束面试', content: '确定要结束吗？本次作答将不会保存。',
        buttons: [
          { text: '继续面试', primary: true },
          { text: '确认结束', onClick: function () { if (ivTimer) clearInterval(ivTimer); navigate('home'); } },
        ],
      });
    };
    $('ivSkip').onclick = function () { commitAnswer(true); };
    $('ivSend').onclick = function () { commitAnswer(false); };
    var ta = $('ivAnswer');
    ta.addEventListener('input', function () {
      var send = $('ivSend');
      send.style.opacity = ta.value.trim().length >= 5 ? '1' : '.5';
    });
  }

  function commitAnswer(skipped) {
    var iv = state.iv;
    if (!iv || iv.thinking || iv.finished) return;
    var answer = ($('ivAnswer') ? $('ivAnswer').value : '') || '';
    if (!skipped && answer.trim().length < 5) { toast('请先作答，至少写 5 个字'); return; }

    pushUser(skipped ? '（跳过此题）' : answer);
    var idx = iv.index;
    if (iv.phase === 'main') {
      iv.answers[idx] = skipped ? '' : answer.trim();
    } else {
      iv.answers[idx] = (iv.answers[idx] || '') + '\n' + (skipped ? '' : answer.trim());
    }
    iv.thinking = true;
    renderInterview();

    var phase = iv.phase;
    setTimeout(function () {
      if (!state.iv || state.iv !== iv) return;
      if (phase === 'main') {
        var q = iv.questions[idx];
        var followText = ai.generateFollowUp ? ai.generateFollowUp(q, answer, idx) : '能结合一个具体的例子再展开讲讲吗？';
        iv.phase = 'followup';
        pushAI(followText, 'followup', { category: '追问' });
        iv.thinking = false;
        renderInterview();
      } else {
        var next = iv.index + 1;
        if (next >= iv.questions.length) { finishInterview(); return; }
        iv.index = next;
        askMain(next);
        iv.thinking = false;
        renderInterview();
      }
    }, 800);
  }

  function finishInterview() {
    var iv = state.iv;
    if (iv.finished) return;
    iv.finished = true;
    if (ivTimer) clearInterval(ivTimer);
    pushAI('好的，我已经完成对你全部回答的记录。现在生成评估报告，请稍候…', 'closing');
    iv.thinking = false;
    renderInterview();

    var durationSec = Math.floor((Date.now() - iv.startAt) / 1000);
    var report = ai.generateReport({
      questions: iv.questions, answers: iv.answers,
      positionName: iv.positionName, difficultyName: iv.difficultyName, durationSec: durationSec,
    });
    var record = {
      id: String(Date.now()),
      positionId: iv.positionId, difficultyId: iv.difficultyId,
      positionName: iv.positionName, difficultyName: iv.difficultyName,
      date: ai.formatDate(new Date()),
      totalScore: report.totalScore, grade: report.grade,
      summary: report.summary, suggestion: report.suggestion,
      dimensions: report.dimensions, reviews: report.reviews,
      answeredCount: report.answeredCount, durationSec: durationSec,
    };
    store.add(record);
    window.__lastReport = record;
    setTimeout(function () { navigate('report', 'id=' + record.id); }, 900);
  }

  // ============================================================
  // 仿电话语音面试（voice interview）
  // 来电邀请态 → 接听 → 通话态（AI 朗读提问 + 语音识别作答）→ 挂断 → 报告
  // 语音能力用浏览器原生 Web Speech API；不可用时自动降级为打字作答。
  // ============================================================

  var Speech = (function () {
    var synth = window.speechSynthesis || null;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    var speaking = false;

    function supportedTTS() { return !!synth; }
    function supportedASR() { return !!SR; }

    // 朗读文本；onend 在朗读结束（或不支持）时回调
    function speak(text, opts) {
      opts = opts || {};
      if (!synth) { if (opts.onend) opts.onend(); return; }
      try { synth.cancel(); } catch (e) {}
      var u = new SpeechSynthesisUtterance(String(text || ''));
      u.lang = opts.lang || 'zh-CN';
      u.rate = opts.rate || 1.05;
      u.pitch = opts.pitch || 1;
      u.volume = 1;
      // 尽量选中文语音
      try {
        var voices = synth.getVoices() || [];
        var zh = voices.filter(function (v) { return /zh|cmn|Chinese/i.test(v.lang); })[0];
        if (zh) u.voice = zh;
      } catch (e) {}
      speaking = true;
      u.onend = function () { speaking = false; if (opts.onend) opts.onend(); };
      u.onerror = function () { speaking = false; if (opts.onend) opts.onend(); };
      synth.speak(u);
      return u;
    }

    function stopSpeak() {
      speaking = false;
      if (synth) { try { synth.cancel(); } catch (e) {} }
    }

    // 连续识别用户语音；回调：onResult(text, isFinal) / onError(err) / onEnd
    function listen(opts) {
      opts = opts || {};
      if (!SR) { if (opts.onError) opts.onError(new Error('浏览器不支持语音识别')); return null; }
      var rec = new SR();
      rec.lang = opts.lang || 'zh-CN';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      var finalText = '';
      rec.onresult = function (e) {
        var interim = '';
        for (var i = e.resultIndex; i < e.results.length; i++) {
          var r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interim += r[0].transcript;
        }
        if (opts.onResult) opts.onResult(finalText + interim, !!finalText && e.results[e.results.length - 1].isFinal);
      };
      rec.onerror = function (e) { if (opts.onError) opts.onError(e); };
      rec.onend = function () { if (opts.onEnd) opts.onEnd(finalText); };
      try { rec.start(); } catch (e) { if (opts.onError) opts.onError(e); }
      return rec;
    }

    return {
      supportedTTS: supportedTTS, supportedASR: supportedASR,
      speak: speak, stopSpeak: stopSpeak, listen: listen,
      isSpeaking: function () { return speaking; },
    };
  })();

  var voiceTimer = null;
  var voiceRecognizer = null;

  function startVoiceInterview(positionId, difficultyId, label) {
    var position = bank.findPosition(positionId) || bank.POSITIONS[0];
    var difficulty = bank.findDifficulty(difficultyId) || bank.DIFFICULTIES[0];
    var questions = bank.getQuestions(position.id, difficulty.id);
    var displayName = label ? decodeURIComponent(label) : position.name;

    // 复用 state.iv 承载题目/答案/评分数据，电话页只做交互层
    state.iv = {
      positionId: position.id, difficultyId: difficulty.id,
      positionName: displayName, difficultyName: difficulty.name,
      questions: questions, answers: [], index: 0, phase: 'main',
      messages: [], msgSeq: 0, hintVisible: false, thinking: false, finished: false,
      startAt: Date.now(),
    };
    state.voice = { phase: 'incoming', status: '邀请你进行语音面试...', liveText: '', inputMode: 'voice' };

    setTab('interview');
    renderVoice();

    if (voiceTimer) clearInterval(voiceTimer);
    voiceTimer = setInterval(function () {
      var el = $('voiceTimerTop');
      if (el && state.iv) el.textContent = ai.formatDuration(Math.floor((Date.now() - state.iv.startAt) / 1000));
    }, 1000);
  }

  function stopVoiceResources() {
    if (voiceTimer) { clearInterval(voiceTimer); voiceTimer = null; }
    if (voiceRecognizer) { try { voiceRecognizer.stop(); } catch (e) {} voiceRecognizer = null; }
    Speech.stopSpeak();
  }

  // 来电邀请态
  function renderVoiceIncoming() {
    $('page-interview').innerHTML = ''
      + '<div class="call-page incoming">'
      + ' <div class="call-statusbar"><span class="cs-time">' + ai.formatDuration(0) + '</span>'
      + '  <span class="cs-pill"><i></i>' + ai.formatDuration(0) + '</span><span class="cs-mic">◉</span></div>'
      + ' <div class="call-nav"><span class="call-back" id="voiceBack">‹</span><span class="call-nav-title">语音面试</span><span class="call-nav-tools">🎙 ◉</span></div>'
      + ' <div class="call-center">'
      + '  <div class="call-avatar-wrap"><div class="call-avatar"><img src="/mini-assets/interviewer-avatar.png" alt="" onerror="this.style.display=\'none\'"><span class="call-avatar-fb">AI</span></div></div>'
      + '  <div class="call-name">AI 面试官</div>'
      + '  <div class="call-sub">' + esc(state.voice.status) + '</div>'
      + ' </div>'
      + ' <div class="call-actions">'
      + '  <div class="call-btn-wrap"><button class="call-btn reject" id="voiceReject">⌕</button><span>拒绝</span></div>'
      + '  <div class="call-btn-wrap"><button class="call-btn accept" id="voiceAccept">⌁</button><span>接听</span></div>'
      + ' </div>'
      + '</div>';
    $('voiceBack').onclick = function () { stopVoiceResources(); navigate('home'); };
    $('voiceReject').onclick = function () {
      stopVoiceResources();
      showModal({ title: '拒绝来电', content: '确定不接听这次语音面试吗？', buttons: [
        { text: '再想想', primary: true },
        { text: '确定拒绝', onClick: function () { navigate('home'); } },
      ] });
    };
    $('voiceAccept').onclick = function () {
      state.voice.phase = 'connected';
      state.iv.startAt = Date.now();
      renderVoice();
      voiceSpeakCurrent();
    };
  }

  // 通话中态
  function renderVoice() {
    if (!state.iv || !state.voice) return;
    if (state.voice.phase === 'incoming') { renderVoiceIncoming(); return; }

    var v = state.voice;
    var iv = state.iv;
    var speaking = v.status === 'AI 正在提问…';
    var wave = speaking ? '<div class="call-wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' : '';
    var qNo = Math.min(iv.index + 1, iv.questions.length);
    // AI 题目字幕常驻显示；用户语音实时转写单独气泡
    var aiBubble = v.currentText
      ? '<div class="call-ai-text">' + esc(v.currentText) + '</div>' : '';
    var liveBubble = v.liveText
      ? '<div class="call-live-bubble">' + esc(v.liveText) + '</div>' : '';

    $('page-interview').innerHTML = ''
      + '<div class="call-page connected">'
      + ' <div class="call-statusbar"><span class="cs-time">' + ai.formatDuration(Math.floor((Date.now() - iv.startAt) / 1000)) + '</span>'
      + '  <span class="cs-pill"><i></i><span id="voiceTimerTop">' + ai.formatDuration(Math.floor((Date.now() - iv.startAt) / 1000)) + '</span></span><span class="cs-mic">◉</span></div>'
      + ' <div class="call-nav"><span class="call-back" id="voiceBack">‹</span><span class="call-nav-title">语音面试</span><span class="call-nav-tools">🎙 ◉</span></div>'
      + ' <div class="call-center">'
      + '  <div class="call-avatar-wrap' + (speaking ? ' speaking' : '') + '"><div class="call-avatar"><img src="/mini-assets/interviewer-avatar.png" alt="" onerror="this.style.display=\'none\'"><span class="call-avatar-fb">AI</span></div></div>'
      + '  <div class="call-name">AI 面试官</div>'
      + '  <div class="call-sub" id="voiceStatus">' + esc(v.status) + '</div>'
      + '  ' + wave
      + '  <div class="call-qno">第 ' + qNo + ' / ' + iv.questions.length + ' 题</div>'
      + '  ' + aiBubble
      + '  ' + liveBubble
      + ' </div>'
      + ' <div class="call-controls">'
      + '  <div class="call-mode-switch"><span class="' + (v.inputMode === 'voice' ? 'active' : '') + '" id="modeVoice">🎤 说话</span><span class="' + (v.inputMode === 'text' ? 'active' : '') + '" id="modeText">⌨ 打字</span></div>'
      + '  <div id="voiceInputArea">' + (v.inputMode === 'voice'
          ? '<button class="call-ptt ' + (v.listening ? 'listening' : '') + '" id="voicePtt">' + (v.listening ? '松开发送' : '按住说话 / 点击开始') + '</button>'
          : '<div class="call-textbar"><input id="voiceText" type="text" placeholder="输入你的回答…"><button id="voiceTextSend">发送</button></div>') + '</div>'
      + '  <button class="call-hangup" id="voiceHangup">📕 挂断</button>'
      + ' </div>'
      + '</div>';

    $('voiceBack').onclick = function () { confirmVoiceHangup(); };
    $('voiceHangup').onclick = function () { confirmVoiceHangup(); };
    $('modeVoice').onclick = function () { stopListening(); v.inputMode = 'voice'; renderVoice(); };
    $('modeText').onclick = function () { stopListening(); v.inputMode = 'text'; renderVoice(); };
    if (v.inputMode === 'voice') {
      var ptt = $('voicePtt');
      ptt.ontouchstart = function (e) { e.preventDefault(); startListening(); };
      ptt.ontouchend = function (e) { e.preventDefault(); stopListening(true); };
      ptt.onmousedown = function (e) { e.preventDefault(); startListening(); };
      ptt.onmouseup = function (e) { e.preventDefault(); stopListening(true); };
      ptt.onclick = function (e) {
        // 桌面端单击：开始/结束一次识别
        if (!v.listening) startListening(); else stopListening(true);
      };
    } else {
      var input = $('voiceText');
      var send = $('voiceTextSend');
      function sendText() {
        var t = input.value.trim();
        if (t.length < 2) { toast('请多说几句'); return; }
        commitVoiceAnswer(t);
      }
      send.onclick = sendText;
      input.onkeydown = function (e) { if (e.key === 'Enter') sendText(); };
    }
  }

  function confirmVoiceHangup() {
    showModal({ title: '结束面试', content: '确定挂断吗？本次作答将生成评估报告。', buttons: [
      { text: '继续面试', primary: true },
      { text: '确认挂断', onClick: function () { finishVoiceInterview(); } },
    ] });
  }

  // AI 朗读当前问题；朗读中显示波形，结束后进入"请作答"
  function voiceSpeakCurrent() {
    var iv = state.iv;
    var v = state.voice;
    if (!iv || !v || iv.finished) return;
    var q = iv.questions[iv.index];
    if (!q) { finishVoiceInterview(); return; }
    var text = (iv.index === 0 && !iv.messages.length)
      ? '你好，我是今天的 AI 面试官。' + q.text
      : q.text;
    v.status = 'AI 正在提问…';
    v.liveText = '';
    v.currentText = text;   // 题目字幕，常驻显示
    renderVoice();
    Speech.speak(text, {
      onend: function () {
        if (!state.voice || state.voice.phase !== 'connected' || state.iv.finished) return;
        state.voice.status = '请作答…';
        renderVoice();
        if (state.voice.inputMode === 'voice') startListening();
      },
    });
  }

  function startListening() {
    var v = state.voice;
    if (!v || v.listening || state.iv.thinking || state.iv.finished) return;
    v.listening = true;
    v.liveText = '';
    renderVoice();
    voiceRecognizer = Speech.listen({
      onResult: function (text, isFinal) {
        if (!state.voice) return;
        state.voice.liveText = text;
        var el = $('voiceStatus');
        var bubble = document.querySelector('.call-live-bubble');
        if (!bubble && el) {
          bubble = document.createElement('div');
          bubble.className = 'call-live-bubble';
          el.parentNode.appendChild(bubble);
        }
        if (bubble) bubble.textContent = text;
      },
      onError: function (e) {
        if (!state.voice) return;
        state.voice.listening = false;
        toast('语音识别失败，请用打字作答');
        state.voice.inputMode = 'text';
        renderVoice();
      },
      onEnd: function (finalText) {
        if (!state.voice) return;
        state.voice.listening = false;
        if (finalText && finalText.trim().length >= 2) commitVoiceAnswer(finalText.trim());
        else { state.voice.liveText = ''; renderVoice(); }
      },
    });
  }

  function stopListening(commit) {
    var v = state.voice;
    if (!v) return;
    if (voiceRecognizer) {
      try { voiceRecognizer.stop(); } catch (e) {}
      voiceRecognizer = null;
    }
    v.listening = false;
    if (commit) {
      var t = v.liveText && v.liveText.trim();
      if (t && t.length >= 2) commitVoiceAnswer(t);
      else { v.liveText = ''; renderVoice(); }
    }
  }

  // 提交一次作答：写入 state.iv 的答案，AI 追问或进入下一题
  function commitVoiceAnswer(answer) {
    var iv = state.iv;
    var v = state.voice;
    if (!iv || !v || iv.thinking || iv.finished) return;
    stopListening(false);
    Speech.stopSpeak();

    pushUser(answer);
    var idx = iv.index;
    if (iv.phase === 'main') iv.answers[idx] = answer;
    else iv.answers[idx] = (iv.answers[idx] || '') + '\n' + answer;

    iv.thinking = true;
    v.status = '正在思考…';
    v.liveText = '';
    v.currentText = '';
    renderVoice();

    var phase = iv.phase;
    setTimeout(function () {
      if (!state.iv || state.iv !== iv || state.iv.finished) return;
      iv.thinking = false;
      if (phase === 'main') {
        var q = iv.questions[idx];
        var follow = ai.generateFollowUp ? ai.generateFollowUp(q, answer, idx) : '能结合具体例子再展开讲讲吗？';
        iv.phase = 'followup';
        pushAI(follow, 'followup', { category: '追问' });
        // 让追问也走朗读
        v.status = 'AI 正在提问…';
        v.currentText = follow;
        renderVoice();
        Speech.speak(follow, { onend: function () {
          if (!state.voice || state.iv.finished) return;
          state.voice.status = '请作答…';
          renderVoice();
          if (state.voice.inputMode === 'voice') startListening();
        } });
      } else {
        var next = iv.index + 1;
        if (next >= iv.questions.length) { finishVoiceInterview(); return; }
        iv.index = next;
        iv.phase = 'main';
        voiceSpeakCurrent();
      }
    }, 900);
  }

  // 挂断后复用报告生成逻辑，与文字面试一致
  function finishVoiceInterview() {
    var iv = state.iv;
    if (!iv || iv.finished) return;
    stopVoiceResources();
    iv.finished = true;
    iv.thinking = false;
    state.voice.phase = 'hangup';
    state.voice.status = '面试结束，正在生成报告…';
    state.voice.liveText = '';
    renderVoice();

    var durationSec = Math.floor((Date.now() - iv.startAt) / 1000);
    var report = ai.generateReport({
      questions: iv.questions, answers: iv.answers,
      positionName: iv.positionName, difficultyName: iv.difficultyName, durationSec: durationSec,
    });
    var record = {
      id: String(Date.now()),
      positionId: iv.positionId, difficultyId: iv.difficultyId,
      positionName: iv.positionName, difficultyName: iv.difficultyName,
      date: ai.formatDate(new Date()),
      totalScore: report.totalScore, grade: report.grade,
      summary: report.summary, suggestion: report.suggestion,
      dimensions: report.dimensions, reviews: report.reviews,
      answeredCount: report.answeredCount, durationSec: durationSec,
    };
    store.add(record);
    window.__lastReport = record;
    setTimeout(function () { navigate('report', 'id=' + record.id); }, 1200);
  }

  // ---------- 报告 ----------
  function renderReport() {
    var rec = state.report;
    if (!rec) {
      $('page-report').innerHTML = '<div class="empty"><div class="empty-icon">◌</div><div class="empty-text">暂无报告数据</div></div>';
      return;
    }
    var pct = rec.totalScore || 0;
    var dimHtml = (rec.dimensions || []).map(function (d) {
      return '<div class="dim-row"><div class="dim-head"><span class="dim-name">' + esc(d.name) + '</span><span class="dim-score">' + d.score + '</span></div>'
        + '<div class="dim-track"><div class="dim-fill" style="width:' + d.score + '%"></div></div></div>';
    }).join('');
    var reviewHtml = (rec.reviews || []).map(function (rv, i) {
      return '<div class="review-item">'
        + '<div class="review-head" data-i="' + i + '"><div class="review-left"><span class="review-no">' + rv.number + '</span><span class="review-cat">' + esc(rv.category) + '</span></div>'
        + '<span class="review-score">' + rv.score + ' 分</span></div>'
        + '<div class="review-body' + (rv.expanded ? ' open' : '') + '" id="rv' + i + '">'
        + ' <div class="review-q">Q：' + esc(rv.question) + '</div>'
        + ' <div class="review-label">你的回答</div><div>' + esc(rv.answer || '（未作答）') + '</div>'
        + ' <div class="review-label">点评</div><div>' + esc(rv.feedback) + '</div>'
        + ' <div class="review-label">提升建议</div><div>' + esc(rv.improvement) + '</div>'
        + '</div></div>';
    }).join('');

    $('page-report').innerHTML = ''
      + '<div class="report">'
      + ' <div class="score-hero">'
      + '   <div class="score-ring" style="--pct:' + pct + '"><div class="score-inner"><span class="score-num">' + pct + '</span><span class="score-unit">综合得分</span></div></div>'
      + '   <span class="score-grade">' + esc(rec.grade) + '</span>'
      + '   <div class="score-meta">' + esc(rec.positionName) + ' · ' + esc(rec.difficultyName) + ' · ' + esc(ai.formatDuration(rec.durationSec)) + '</div>'
      + ' </div>'
      + ' <div class="card"><div class="card-title">能力维度</div>' + dimHtml + '</div>'
      + ' <div class="card"><div class="card-title">AI 总评</div><div class="summary-text">' + esc(rec.summary) + '</div><div class="suggest-text">' + esc(rec.suggestion) + '</div></div>'
      + ' <div class="card"><div class="card-title">逐题点评</div>' + reviewHtml + '</div>'
      + ' <div class="iv-actions"><button class="ghost-btn" id="rptHome">返回首页</button><button class="main-btn" id="rptAgain">再练一次</button></div>'
      + '</div>';

    document.querySelectorAll('.review-head').forEach(function (el) {
      el.onclick = function () { $('rv' + el.dataset.i).classList.toggle('open'); };
    });
    $('rptHome').onclick = function () { state.view = 'home'; navigate('home'); };
    $('rptAgain').onclick = function () {
      navigate('interview', 'position=' + (rec.positionId || 'frontend') + '&difficulty=' + (rec.difficultyId || 'basic'));
    };
  }

  // ---------- 记录 ----------
  function renderHistory() {
    var records = store.list();
    var stats = store.stats();
    var listHtml;
    if (!records.length) {
      listHtml = '<div class="empty"><div class="empty-icon">◷</div><div class="empty-text">还没有练习记录，去完成一场模拟面试吧</div></div>';
    } else {
      listHtml = records.map(function (r) {
        return '<div class="hist-card" data-id="' + r.id + '">'
          + '<div class="hist-score">' + r.totalScore + '</div>'
          + '<div class="hist-info"><div class="hist-name">' + esc(r.positionName) + ' · ' + esc(r.difficultyName) + '</div>'
          + '<div class="hist-date">' + esc(r.date) + ' · ' + esc(ai.formatDuration(r.durationSec)) + '</div></div>'
          + '<div class="hist-del" data-del="' + r.id + '">✕</div>'
          + '</div>';
      }).join('');
    }
    $('page-history').innerHTML = ''
      + '<div class="history">'
      + ' <div class="hist-title">面试记录</div><div class="hist-sub">每一次练习都算数</div>'
      + ' <div class="stats-bar">'
      + '   <div class="stat-cell"><div class="stat-val">' + stats.count + '</div><div class="stat-key">练习场次</div></div>'
      + '   <div class="stat-cell"><div class="stat-val">' + stats.best + '</div><div class="stat-key">最高分</div></div>'
      + '   <div class="stat-cell"><div class="stat-val">' + stats.average + '</div><div class="stat-key">平均分</div></div>'
      + ' </div>'
      + ' <div class="hist-list">' + listHtml + '</div>'
      + '</div>';

    document.querySelectorAll('.hist-card').forEach(function (el) {
      el.onclick = function (e) {
        if (e.target.dataset.del) {
          showModal({
            title: '删除记录', content: '确定删除这条面试记录吗？删除后无法恢复。',
            buttons: [{ text: '取消', primary: true }, { text: '删除', onClick: function () { store.remove(el.dataset.id); renderHistory(); toast('已删除'); } }],
          });
          return;
        }
        state.report = store.get(el.dataset.id);
        navigate('report', 'id=' + el.dataset.id);
      };
    });
  }

  // ---------- 我的 ----------
  function renderProfile() {
    var stats = store.stats();
    $('page-profile').innerHTML = ''
      + '<div class="profile-page">'
      + ' <div class="profile-hero"><div class="avatar">龙</div><div><div class="prof-name">龙哥</div><div class="prof-sub">保持练习，离 Offer 更近一步</div></div></div>'
      + ' <div class="prof-stats">'
      + '   <div class="ps-card"><div class="ps-val">' + stats.count + '</div><div class="ps-key">练习场次</div></div>'
      + '   <div class="ps-card"><div class="ps-val">' + stats.best + '</div><div class="ps-key">最高分</div></div>'
      + '   <div class="ps-card"><div class="ps-val">' + stats.average + '</div><div class="ps-key">平均分</div></div>'
      + ' </div>'
      + ' <div class="menu-card">'
      + '   <div class="menu-row" data-menu="history"><span>面试记录</span><span class="chev">›</span></div>'
      + '   <div class="menu-row" data-menu="admin"><span>岗位管理后台</span><span class="chev">↗</span></div>'
      + '   <div class="menu-row" data-menu="clear"><span>清除本地记录</span><span class="chev">›</span></div>'
      + '   <div class="menu-row" data-menu="about"><span>关于</span><span class="chev">›</span></div>'
      + ' </div>'
      + ' <div class="about-note">AI 模拟面试 · 本地练习版<br>题库与评分逻辑与小程序完全一致</div>'
      + '</div>';
    document.querySelectorAll('.menu-row').forEach(function (el) {
      el.onclick = function () {
        var m = el.dataset.menu;
        if (m === 'history') navigate('history');
        else if (m === 'admin') window.open('/admin.html', '_blank');
        else if (m === 'clear') {
          showModal({
            title: '清除记录', content: '将删除本机保存的全部面试记录，删除后无法恢复。',
            buttons: [{ text: '取消', primary: true }, { text: '确认清除', onClick: function () { store.clear(); renderProfile(); toast('已清除'); } }],
          });
        } else if (m === 'about') {
          showModal({ title: '关于', content: 'AI 模拟面试 · 本地实时预览版。数据来自小程序源码自动同步，修改源码后页面自动刷新。' });
        }
      };
    });
  }

  // ---------- SSE 自动刷新 ----------
  function connectEvents() {
    var status = $('connStatus');
    try {
      var es = new EventSource('/events');
      es.onmessage = function (e) {
        var data;
        try { data = JSON.parse(e.data); } catch (err) { return; }
        if (data.type === 'connected') {
          status.textContent = '已连接';
          status.classList.remove('err');
        } else if (data.type === 'reload') {
          status.textContent = '已更新 · ' + (data.payload.reason || '');
          setTimeout(function () { window.location.reload(); }, 400);
        } else if (data.type === 'error') {
          status.textContent = '同步出错';
          status.classList.add('err');
        }
      };
      es.onerror = function () {
        status.textContent = '连接断开·重试中';
        status.classList.add('err');
      };
    } catch (e) {
      status.textContent = '预览模式';
    }
  }

  // ---------- 启动 ----------
  // 恢复本机已保存简历：下次打开直接复用，无需二次上传
  try {
    var savedResume = resumeStore && resumeStore.load();
    if (savedResume) {
      state.resumeProfile = savedResume.profile;
      state.resumeDraft = Object.assign({}, savedResume.draft, { confirmed: true });
      state.prepare.resumeName = savedResume.displayName || savedResume.fileName || '我的简历';
      state.prepare.resumeKind = savedResume.fileKind || 'image';
    }
  } catch (e) {}
  initCloud();
  applyRoute();
  connectEvents();
})();
