// 简历识别解析层
// 当前为本地 mock：延时返回一份结构化样例数据，便于完整走通交互。
// 后续接入真实 OCR / AI 时，只替换 parseResume 内部实现，页面与跳转无需改动。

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

var SKILL_OPTIONS = [
  'JavaScript', 'TypeScript', 'Vue', 'React', 'Node.js', 'Python',
  'Java', '产品策划', '数据分析', '项目管理', 'UI 设计', '用户研究',
  '内容运营', '增长运营', '机器学习', 'CUDA',
];

var GENDER_OPTIONS = ['男', '女'];
var EDUCATION_OPTIONS = ['大专', '本科', '硕士', '博士', '其他'];

// callback(err, profile)
function parseResume(draft, callback) {
  // 小程序用 path（临时文件路径），H5 预览用 url（ObjectURL），两者都视为有效。
  if (!draft || !(draft.path || draft.url)) {
    setTimeout(function () { callback(new Error('简历文件不可用')); }, 400);
    return;
  }
  // 真实 OCR / AI 接入点：在此把 draft.path 交给识别服务，并把返回结果映射成下面的字段。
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
  MOCK_PROFILE: MOCK_PROFILE,
  SKILL_OPTIONS: SKILL_OPTIONS,
  GENDER_OPTIONS: GENDER_OPTIONS,
  EDUCATION_OPTIONS: EDUCATION_OPTIONS,
};
