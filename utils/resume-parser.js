// 简历识别解析层
// 当前为本地 mock：延时返回一份结构化样例数据，便于完整走通交互。
// 后续接入真实 OCR / AI 时，只替换 parseResume 内部实现，页面与跳转无需改动。

// 板块定义：真实简历里有几个板块，就按其返回的字段动态生成几个分组。
// 每个板块的字段 type：text | picker | textarea | tags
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

var OPTION_MAP = {
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
  SKILL_OPTIONS: SKILL_OPTIONS,
};

function resolveOptions(key) {
  return OPTION_MAP[key] || [];
}

// 判断字段是否有值（数组看长度，字符串去空格）
function hasValue(v) {
  if (Array.isArray(v)) return v.length > 0;
  if (v === undefined || v === null) return false;
  return String(v).trim() !== '';
}

// 按 profile 里实际有值的字段，动态生成板块列表。
// 某板块一个字段都没有值 → 不生成，实现"简历里有几大板块就显示几大板块"。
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

// callback(err, profile)
function parseResume(draft, callback) {
  // 小程序用 path（临时文件路径），H5 预览用 url（ObjectURL），两者都视为有效。
  if (!draft || !(draft.path || draft.url)) {
    setTimeout(function () { callback(new Error('简历文件不可用')); }, 400);
    return;
  }
  // 真实 OCR / AI 接入点：在此把 draft.path 交给识别服务，并把返回结果映射成下面的字段。
  // 只需保证返回扁平字段（哪些有值就填哪些），buildSections 会自动决定生成几个板块。
  setTimeout(function () {
    var profile = {};
    Object.keys(MOCK_PROFILE).forEach(function (key) {
      var value = MOCK_PROFILE[key];
      profile[key] = Array.isArray(value) ? value.slice() : value;
    });
    callback(null, profile);
  }, 1800);
}

function emptyProfile() {
  var profile = {};
  Object.keys(MOCK_PROFILE).forEach(function (key) {
    profile[key] = Array.isArray(MOCK_PROFILE[key]) ? [] : '';
  });
  return profile;
}

module.exports = {
  parseResume: parseResume,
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
