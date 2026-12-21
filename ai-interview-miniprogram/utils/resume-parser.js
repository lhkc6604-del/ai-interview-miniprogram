// 简历识别解析层
// 数据源头。支持两种模式：
//   1) 真实识别：由外部注入 recognize(imageSource, callback)，调用云端视觉大模型读图。
//   2) mock 降级：未注入识别器时返回样例数据，仅供无云网络时演示交互。

var SECTION_DEFS = [
  {
    key: 'basic', title: '基本信息', icon: '基',
    fields: [
      { key: 'name', label: '姓名', type: 'text', placeholder: '请输入姓名' },
      { key: 'gender', label: '性别', type: 'picker', options: 'GENDER_OPTIONS' },
      { key: 'age', label: '年龄', type: 'number', placeholder: '请输入年龄' },
      { key: 'phone', label: '手机', type: 'text', placeholder: '请输入手机号' },
      { key: 'email', label: '邮箱', type: 'text', placeholder: '请输入邮箱' },
    ],
  },
  {
    key: 'education', title: '教育背景', icon: '教',
    fields: [
      { key: 'education', label: '学历', type: 'picker', options: 'EDUCATION_OPTIONS' },
      { key: 'experienceYears', label: '工作年限', type: 'text', placeholder: '如 3年' },
      { key: 'school', label: '学校', type: 'text', placeholder: '请输入学校' },
      { key: 'major', label: '专业', type: 'text', placeholder: '请输入专业' },
    ],
  },
  {
    key: 'intention', title: '求职意向', icon: '求',
    fields: [
      { key: 'targetPosition', label: '期望岗位', type: 'text', placeholder: '请输入期望岗位' },
    ],
  },
  {
    key: 'experience', title: '个人经历', icon: '历',
    fields: [
      { key: 'summary', label: '个人简介', type: 'textarea', placeholder: '简单介绍自己' },
      { key: 'projects', label: '项目经历', type: 'textarea', placeholder: '列出代表性项目' },
    ],
  },
  {
    key: 'skills', title: '技能标签', icon: '技',
    fields: [
      { key: 'skills', label: '技能（可多选）', type: 'tags', options: 'SKILL_OPTIONS' },
    ],
  },
];

var SKILL_OPTIONS = [
  'JavaScript', 'TypeScript', 'Vue', 'React', 'Node.js', 'Python',
  'Java', '产品策划', '数据分析', '项目管理', 'UI 设计', '用户研究',
  '内容运营', '增长运营', '机器学习', 'CUDA',
];

var GENDER_OPTIONS = ['男', '女'];
var EDUCATION_OPTIONS = ['大专', '本科', '硕士', '博士', '其他'];

var MOCK_PROFILE = {
  name: '张明',
  gender: '男',
  age: '28',
  phone: '138****6201',
  email: 'zhangming@example.com',
  education: '本科',
  school: '华南理工大学',
  major: '计算机科学与技术',
  experienceYears: '5年',
  targetPosition: '前端开发工程师',
  summary: '5 年前端开发经验，熟悉企业级 B 端产品与中台系统建设，主导过多个从 0 到 1 的项目落地。注重工程化与用户体验，具备跨团队沟通与推动能力。',
  projects: '1. 企业协作中台：负责前端架构与组件体系建设，交付 30+ 业务模块，首屏性能提升 40%。\n2. 数据可视化平台：基于 React + ECharts 搭建实时看板，支撑日均 10 万次访问。',
  skills: ['JavaScript', 'Vue', 'React', 'TypeScript', 'Node.js'],
};

var PROFILE_KEYS = [
  'name', 'gender', 'age', 'phone', 'email', 'education', 'school',
  'major', 'experienceYears', 'targetPosition', 'summary', 'projects',
];

var OPTION_MAP = {
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
  SKILL_OPTIONS: SKILL_OPTIONS,
};

function resolveOptions(key) {
  return OPTION_MAP[key] || [];
}

function hasValue(v) {
  if (Array.isArray(v)) return v.length > 0;
  if (v === undefined || v === null) return false;
  return String(v).trim() !== '';
}

// 按 profile 生成板块列表。
// 优先使用 AI 识别出的真实大项（profile.sections），旧的扁平字段数据回退到固定板块。
function buildSections(profile) {
  if (!profile) return [];

  // 优先：真实大项（AI 按简历原文提取的 title + items）
  if (Array.isArray(profile.sections) && profile.sections.length) {
    return profile.sections.map(function (sec, idx) {
      var title = String(sec.title || '').trim();
      var items = Array.isArray(sec.items) ? sec.items : [];
      // summary 取前两条要点，超长截断
      var summaryParts = items.slice(0, 2).map(function (v) {
        var s = String(v);
        return s.length > 22 ? s.slice(0, 22) + '…' : s;
      });
      return {
        key: 'sec_' + idx,          // 真实大项用 sec_ 前缀，编辑页据此区分
        type: 'real',
        title: title,
        icon: title.charAt(0) || '项',
        count: items.length,
        custom: !!sec.custom,       // 用户新增的自定义大项
        summary: summaryParts.join(' · ') + (items.length > 2 ? ' …' : ''),
      };
    });
  }

  // 回退：旧扁平字段数据（历史存档 / 手动填写）
  var sections = [];
  SECTION_DEFS.forEach(function (def) {
    var present = def.fields.filter(function (f) { return hasValue(profile[f.key]); });
    if (!present.length) return;
    var summaryParts = present.slice(0, 3).map(function (f) {
      var v = profile[f.key];
      if (Array.isArray(v)) return v.slice(0, 2).join(' · ');
      var s = String(v);
      return s.length > 14 ? s.slice(0, 14) + '…' : s;
    });
    sections.push({
      key: def.key,
      type: 'legacy',
      title: def.title,
      icon: def.icon,
      count: present.length,
      summary: summaryParts.join(' · ') + (present.length > 3 || summaryParts.length < present.length ? ' …' : ''),
    });
  });
  return sections;
}

// 识别结果质量校验：避免只提到一个空标题（如 "Personal resume"）就当成功。
// 真实简历至少有一个大项且含实质内容；空大项/极少内容视为质量不达标。
function isProfileUsable(profile) {
  if (!profile || !Array.isArray(profile.sections) || !profile.sections.length) return false;
  var totalItems = 0;
  var totalChars = 0;
  profile.sections.forEach(function (s) {
    var items = Array.isArray(s.items) ? s.items : [];
    totalItems += items.length;
    items.forEach(function (it) { totalChars += String(it || '').length; });
  });
  if (totalItems < 1 || totalChars < 20) return false;
  if (profile.sections.length === 1 && totalChars < 30) return false;
  return true;
}

// 编辑页读取某个板块的原始内容（真实大项返回 title+items；旧板块返回字段定义+值）
// 用户可新增的自定义大项上限
var MAX_CUSTOM_SECTIONS = 3;

// 统计 profile 中用户新增的自定义大项数量
function countCustomSections(profile) {
  if (!profile || !Array.isArray(profile.sections)) return 0;
  return profile.sections.filter(function (s) { return s && s.custom; }).length;
}

// 新增模式：key === 'new' 时返回一个空的 real 大项，index=-1 表示追加
function getSectionForEdit(profile, key) {
  if (!profile || !key) return null;
  if (key === 'new') {
    return { type: 'real', index: -1, title: '新增自定义大项', items: [] };
  }
  if (key.indexOf('sec_') === 0) {
    var idx = parseInt(key.slice(4), 10);
    var sec = (profile.sections || [])[idx];
    if (!sec) return null;
    return {
      type: 'real',
      index: idx,
      title: sec.title,
      items: (sec.items || []).slice(),
      custom: !!sec.custom,
    };
  }
  var def = SECTION_DEFS.find(function (d) { return d.key === key; });
  if (!def) return null;
  return { type: 'legacy', def: def };
}

// ---------- 真实识别：云端视觉模型 ----------

// 视觉模型 system prompt。要求严格按图提取，字段缺失留空，不编造。
var RESUME_SYSTEM_PROMPT = [
  '你是一个严谨的简历结构提取助手。用户会给你一张简历图片（照片或截图）。',
  '',
  '【最重要】按简历里真实出现的"大项标题"逐块提取，不要套用固定字段模板。',
  '请先通读整张图，识别这份简历实际划分成哪几个大项（例如：基本信息 / 教育背景 / 实习经历 / 项目经历 / 技能特长 / 自我评价 / 荣誉奖项 等，以图片真实标题为准）。',
  '然后把每个大项下面的描述内容原样提取出来。简历里有几个大项就输出几个，不多不少；标题必须用图片上的原文，不要改写、不要翻译、不要编造不存在的大项。',
  '',
  '输出一个 JSON 对象，只包含两个顶层字段：',
  '{',
  '  "sections": [',
  '    { "title": "大项标题原文", "items": ["该大项下的描述1", "描述2"] },',
  '    ...',
  '  ],',
  '  "profile": { "name": "...", "skills": ["..."] }',
  '}',
  '说明：',
  '- sections 是核心：每个大项一个对象，title 用图片上真实的大项名称；items 是该大项下面的描述要点数组，尽量保留原文和时间/数字，一行/一条为一个元素。',
  '- 只有大项标题没有细项时，把标题下的整段文字作为 items 的一个元素。',
  '- profile 只放两个兼容字段：name（姓名，认不出填空字符串）、skills（技能数组，认不出填空数组）。',
  '- 绝对不要编造图片上不存在的内容；某项认不清就少写，不要猜。',
  '只输出纯 JSON 对象本身，不要任何解释、注释或 Markdown 代码块标记。',
].join('\n');

var RESUME_USER_PROMPT = '请按图片里真实的大项标题分块提取，输出 JSON。';

// 文本版 system prompt：PDF 走文字提取后，用文本模型结构化。
// 输出字段与图片版完全一致，保证两条链路结果格式统一。
var RESUME_TEXT_SYSTEM_PROMPT = [
  '你是一个严谨的简历结构提取助手。用户会给你一段从简历文件（PDF/Word/文本）中提取出来的纯文字。',
  '',
  '【最重要】按简历里真实出现的"大项标题"逐块提取，不要套用固定字段模板。',
  '请先通读这段文字，识别这份简历实际划分成哪几个大项（例如：基本信息 / 教育背景 / 实习经历 / 项目经历 / 技能特长 / 自我评价 / 荣誉奖项 等，以原文真实标题为准）。',
  '然后把每个大项下面的描述内容原样提取出来。简历里有几个大项就输出几个，不多不少；标题必须用原文，不要改写、不要编造不存在的大项。',
  '',
  '输出一个 JSON 对象，只包含两个顶层字段：',
  '{',
  '  "sections": [',
  '    { "title": "大项标题原文", "items": ["该大项下的描述1", "描述2"] },',
  '    ...',
  '  ],',
  '  "profile": { "name": "...", "skills": ["..."] }',
  '}',
  '说明：',
  '- sections 是核心：每个大项一个对象，title 用原文里真实的大项名称；items 是该大项下面的描述要点数组，尽量保留原文和时间/数字。',
  '- 只有大项标题没有细项时，把标题下的整段文字作为 items 的一个元素。',
  '- profile 只放两个兼容字段：name（姓名，认不出填空字符串）、skills（技能数组，认不出填空数组）。',
  '- 绝对不要编造原文里不存在的内容；某项认不清就少写，不要猜。',
  '输出格式与图片识别完全一致。只输出纯 JSON 对象本身，不要任何解释、注释或 Markdown 代码块标记。',
].join('\n');

var RESUME_TEXT_USER_PREFIX = '请按下面文字里真实的大项标题分块提取，只输出 JSON：\n';

// 把模型返回的文本解析成 profile（容错：去代码块标记、多余文字、中文引号）。
// 新格式：{ sections:[{title,items}], profile:{name,skills} }
// 旧格式：{ name, gender, ... } 扁平字段（兼容历史存档与旧模型输出）
function parseResumeText(text) {
  var raw = String(text || '').trim();
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  var start = raw.indexOf('{');
  var end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) raw = raw.slice(start, end + 1);

  var obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    // 中文引号容错
    try {
      obj = JSON.parse(raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'"));
    } catch (e2) {
      return null;
    }
  }

  // ---------- 真实大项（核心结构） ----------
  var sections = [];
  var srcSections = obj.sections;
  if (Array.isArray(srcSections)) {
    srcSections.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      var title = String(s.title == null ? '' : s.title).trim();
      if (!title) return;
      var items = [];
      var srcItems = s.items;
      if (Array.isArray(srcItems)) {
        srcItems.forEach(function (it) {
          var v = Array.isArray(it) ? it.join(' ') : String(it == null ? '' : it).trim();
          if (v) items.push(v);
        });
      } else if (srcItems != null && String(srcItems).trim()) {
        items.push(String(srcItems).trim());
      }
      sections.push({ title: title, items: items });
    });
  }

  // ---------- 扁平字段（兼容：实战面试 / 存档 / 旧数据） ----------
  var flat = (obj.profile && typeof obj.profile === 'object') ? obj.profile : obj;
  var profile = {};
  PROFILE_KEYS.forEach(function (k) {
    var v = flat[k];
    if (v === undefined || v === null) { profile[k] = ''; return; }
    profile[k] = String(v).trim();
  });
  var skills = flat.skills;
  if (Array.isArray(skills)) {
    profile.skills = skills.map(function (s) { return String(s).trim(); }).filter(Boolean);
  } else {
    profile.skills = [];
  }

  profile.sections = sections;
  return profile;
}

// 识别器注入点：由小程序/H5 端注入云端调用实现。
// recognize(imageSource, callback)，imageSource = { type:'base64', data } 或 { type:'url', data }
var recognizer = null;
// 文本识别器：PDF 等文档提取文字后，交给文本模型结构化。
// textRecognizer(text, callback)，callback(err, jsonText)
var textRecognizer = null;
function setRecognizer(fn) { recognizer = fn || null; }
function setTextRecognizer(fn) { textRecognizer = fn || null; }
function hasRecognizer() { return typeof recognizer === 'function'; }
function hasTextRecognizer() { return typeof textRecognizer === 'function'; }

// callback(err, profile, meta)
// meta.isReal = true 表示来自真实识别；false 表示 mock 降级。
function parseResume(draft, callback) {
  if (!draft) {
    setTimeout(function () { callback(new Error('简历文件不可用')); }, 200);
    return;
  }

  // 文字链路：PDF/文档已提取出文字，走文本模型结构化。
  // 输出 profile 结构与图片链路完全一致，下游页面无需区分。
  if (draft.text && String(draft.text).trim()) {
    if (!hasTextRecognizer()) {
      callback(new Error('文字识别服务未就绪'));
      return;
    }
    textRecognizer(String(draft.text), function (err, jsonText) {
      if (err) { callback(err); return; }
      var profile = parseResumeText(jsonText);
      if (!profile) { callback(new Error('识别结果格式异常')); return; }
      callback(null, profile, { isReal: true, source: 'text' });
    });
    return;
  }

  if (hasRecognizer()) {
    // 真实识别：把草稿转成识别器需要的图片源
    var source;
    if (Array.isArray(draft.images) && draft.images.length) {
      // 图片型 PDF 渲染出的多页图片
      source = { type: 'images', data: draft.images };
    } else if (draft.base64) {
      source = { type: 'base64', data: draft.base64, mime: draft.mime || 'image/jpeg' };
    } else if (draft.path || draft.url) {
      source = { type: (draft.path ? 'path' : 'url'), data: draft.path || draft.url };
    } else {
      callback(new Error('简历图片数据不可用'));
      return;
    }
    recognizer(source, function (err, text) {
      if (err) { callback(err); return; }
      var profile = parseResumeText(text);
      if (!profile) { callback(new Error('识别结果格式异常')); return; }
      callback(null, profile, { isReal: true, source: 'image' });
    });
    return;
  }

  // mock 降级：无云识别器时使用（本地演示）
  setTimeout(function () {
    var profile = {};
    Object.keys(MOCK_PROFILE).forEach(function (key) {
      var value = MOCK_PROFILE[key];
      profile[key] = Array.isArray(value) ? value.slice() : value;
    });
    callback(null, profile, { isReal: false });
  }, 1200);
}

function emptyProfile() {
  var profile = {};
  PROFILE_KEYS.forEach(function (k) { profile[k] = ''; });
  profile.skills = [];
  return profile;
}

module.exports = {
  parseResume: parseResume,
  parseResumeText: parseResumeText,
  setRecognizer: setRecognizer,
  setTextRecognizer: setTextRecognizer,
  hasRecognizer: hasRecognizer,
  hasTextRecognizer: hasTextRecognizer,
  RESUME_SYSTEM_PROMPT: RESUME_SYSTEM_PROMPT,
  RESUME_USER_PROMPT: RESUME_USER_PROMPT,
  RESUME_TEXT_SYSTEM_PROMPT: RESUME_TEXT_SYSTEM_PROMPT,
  RESUME_TEXT_USER_PREFIX: RESUME_TEXT_USER_PREFIX,
  emptyProfile: emptyProfile,
  buildSections: buildSections,
  isProfileUsable: isProfileUsable,
  MAX_CUSTOM_SECTIONS: MAX_CUSTOM_SECTIONS,
  countCustomSections: countCustomSections,
  getSectionForEdit: getSectionForEdit,
  hasValue: hasValue,
  resolveOptions: resolveOptions,
  SECTION_DEFS: SECTION_DEFS,
  MOCK_PROFILE: MOCK_PROFILE,
  SKILL_OPTIONS: SKILL_OPTIONS,
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
};
