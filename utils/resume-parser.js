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

// 按 profile 里实际有值的字段，动态生成板块列表。
function buildSections(profile) {
  if (!profile) return [];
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
      title: def.title,
      icon: def.icon,
      count: present.length,
      summary: summaryParts.join(' · ') + (present.length > 3 || summaryParts.length < present.length ? ' …' : ''),
    });
  });
  return sections;
}

// ---------- 真实识别：云端视觉模型 ----------

// 视觉模型 system prompt。要求严格按图提取，字段缺失留空，不编造。
var RESUME_SYSTEM_PROMPT = [
  '你是一个严谨的简历信息提取助手。用户会给你一张简历图片（照片或截图）。',
  '请仔细识别图片中的真实文字内容，只提取图片上实际存在的信息，绝对不要编造、猜测或补充不存在的字段。',
  '简历里有哪个板块、哪些字段，就填哪些；图片上没有的信息，字符串字段填空字符串 ""，skills 字段填空数组 []。',
  '只输出一个 JSON 对象，不要输出任何解释、注释或 Markdown 代码块标记。JSON 字段如下：',
  '{',
  '  "name": "姓名",',
  '  "gender": "性别（男/女，无法判断填空字符串）",',
  '  "age": "年龄（数字文本）",',
  '  "phone": "手机号",',
  '  "email": "邮箱",',
  '  "education": "学历（大专/本科/硕士/博士，无法判断填空字符串）",',
  '  "school": "学校名称",',
  '  "major": "专业",',
  '  "experienceYears": "工作年限，如 5年",',
  '  "targetPosition": "求职意向岗位",',
  '  "summary": "个人简介/自我评价原文，尽量完整",',
  '  "projects": "项目/工作经历原文，尽量完整，多项用换行分隔",',
  '  "skills": ["技能1", "技能2"]',
  '}',
  '注意：phone/email 等隐私信息如果图片上没有，就填空字符串，不要编造。',
  '再次强调：只输出纯 JSON 对象本身，不要任何多余文字。',
].join('\n');

var RESUME_USER_PROMPT = '请严格按图片内容提取简历信息，输出 JSON。';

// 文本版 system prompt：PDF 走文字提取后，用文本模型结构化。
// 输出字段与图片版完全一致，保证两条链路结果格式统一。
var RESUME_TEXT_SYSTEM_PROMPT = [
  '你是一个严谨的简历信息提取助手。用户会给你一段从简历文件（PDF/Word/文本）中提取出来的纯文字。',
  '请只根据这段文字里真实出现的信息做结构化，绝对不要编造、猜测或补充原文不存在的字段。',
  '文字里有哪个板块、哪些信息就填哪些；没有的字符串字段填空字符串 ""，skills 字段填空数组 []。',
  '输出格式与字段必须与图片识别完全一致，只输出一个 JSON 对象，不要解释、注释或 Markdown 代码块标记：',
  '{',
  '  "name": "姓名",',
  '  "gender": "性别（男/女，无法判断填空字符串）",',
  '  "age": "年龄（数字文本）",',
  '  "phone": "手机号",',
  '  "email": "邮箱",',
  '  "education": "学历（大专/本科/硕士/博士，无法判断填空字符串）",',
  '  "school": "学校名称",',
  '  "major": "专业",',
  '  "experienceYears": "工作年限，如 5年",',
  '  "targetPosition": "求职意向岗位",',
  '  "summary": "个人简介/自我评价原文，尽量完整",',
  '  "projects": "项目/工作经历原文，尽量完整，多项用换行分隔",',
  '  "skills": ["技能1", "技能2"]',
  '}',
  '再次强调：只输出纯 JSON 对象本身，不要任何多余文字，不要编造文字里没有的信息。',
].join('\n');

var RESUME_TEXT_USER_PREFIX = '请严格按下面这段文字提取简历信息，只输出 JSON：\n';

// 把模型返回的文本解析成扁平 profile（容错：去代码块标记、多余文字）。
function parseResumeText(text) {
  var raw = String(text || '').trim();
  // 去掉 ```json ... ``` 包裹
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  // 截取第一个 { 到最后一个 }
  var start = raw.indexOf('{');
  var end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) raw = raw.slice(start, end + 1);

  var obj;
  try {
    obj = JSON.parse(raw);
  } catch (e) {
    return null;
  }
  var profile = {};
  PROFILE_KEYS.forEach(function (k) {
    var v = obj[k];
    if (v === undefined || v === null) { profile[k] = ''; return; }
    profile[k] = String(v).trim();
  });
  var skills = obj.skills;
  if (Array.isArray(skills)) {
    profile.skills = skills.map(function (s) { return String(s).trim(); }).filter(Boolean);
  } else {
    profile.skills = [];
  }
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
    if (draft.base64) {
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
  hasValue: hasValue,
  resolveOptions: resolveOptions,
  SECTION_DEFS: SECTION_DEFS,
  MOCK_PROFILE: MOCK_PROFILE,
  SKILL_OPTIONS: SKILL_OPTIONS,
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
};
