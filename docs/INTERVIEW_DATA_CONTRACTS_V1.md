# AI 面试引擎 V1.0：共享数据契约

> 状态：MVP 数据契约草案
> 日期：2026-12-22
> 原则：Web、后端和未来微信小程序共用同一业务契约；具体语言实现可以不同。

## 1. 契约设计原则

1. API 输入输出必须使用稳定、可版本化的结构。
2. 模型输出先经过 JSON Schema/Pydantic 校验，再进入业务流程。
3. 用户可见文本与 AI 内部判断字段分离。
4. 每次面试保存岗位模型版本、面试计划版本、提示词版本和评分规则版本。
5. 不能把 LLM 的自由文本直接当作状态机命令。
6. 不保存原始录音作为长期报告数据；MVP保存必要的转写文本和结构化结果，具体保留策略按隐私规则执行。

## 2. 核心对象

### 2.1 Job
- id: string
- name: string
- industry: string
- category: string
- description: string
- status: draft | published | unpublished
- competency_model_version: string

### 2.2 CompetencyModel
- id: string
- job_id: string
- version: string
- competencies: Competency[]
- interview_directions: string[]
- difficulty_guidance: optional string
- created_at: ISO-8601
- published_at: optional ISO-8601

Competency:
- key: string
- name: string
- description: string
- observable_behaviors: string[]
- evidence_examples: string[]
- priority: high | medium | low

岗位能力模型可以包含岗位特有能力；面试报告的五个展示维度仍固定为回答内容、逻辑思维、表达能力、应变能力、岗位匹配度。岗位能力与五个报告维度不是同一概念。

### 2.3 InterviewSession
- id: string
- user_id: string
- mode: simulation | real_interview
- job_id: string
- status: draft | preparing | ready | in_progress | completing | completed | interrupted | failed | abandoned
- resume_id: optional string
- jd_document_ids: string[] (实战面试)
- interview_plan_id: optional string
- started_at: optional ISO-8601
- completed_at: optional ISO-8601
- counted_at: optional ISO-8601
- failure_code: optional string

### 2.4 InterviewPlan
- id: string
- session_id: string
- version: string
- objective: string
- core_question_count: number
- follow_up_limit_per_slot: number
- slots: QuestionSlot[]
- generation_model: string
- prompt_version: string
- created_at: ISO-8601

模拟面试当前规则：core_question_count = 5，follow_up_limit_per_slot = 2。实战面试不能默认使用这两个值。

### 2.5 QuestionSlot
- id: string
- sequence: number
- competency_keys: string[]
- assessment_intent: string
- expected_evidence: string[]
- difficulty: easy | medium | hard
- completion_criteria: string[]
- generated_question: optional string
- status: pending | active | completed | skipped
- follow_up_count: number

QuestionSlot 是“考察任务”，不是固定题库题目。实际问句可以在面试中按上下文生成。

### 2.6 Turn
- id: string
- session_id: string
- slot_id: string
- sequence: number
- turn_type: core_question | follow_up
- speaker: interviewer | candidate
- text: string
- transcript_status: pending | final | failed
- created_at: ISO-8601
- metadata: object

### 2.7 AnswerAnalysis
- turn_id: string
- answer_summary: string
- relevance: on_topic | partially_relevant | off_topic
- evidence_found: Evidence[]
- evidence_gap: string[]
- answer_completeness: insufficient | partial | sufficient
- follow_up_decision: follow_up | next_slot | skip | finish
- follow_up_intent: optional string
- user_facing_text: optional string
- confidence: number (0..1)

约束：
- follow_up_decision 是模型建议，不是最终状态更新命令。
- 服务端必须检查剩余追问次数、用户跳过状态、会话状态和核心题进度。
- 模型返回不合法 JSON 或缺字段时，走受控重试/安全兜底。

### 2.8 Evidence
- competency_key: string
- evidence_text: string
- source_turn_id: string
- evidence_type: example | action | reasoning | result | metric | reflection
- strength: weak | moderate | strong

证据必须能够追溯到具体回答轮次。不得生成简历或用户没有提供的事实。

### 2.9 Scorecard
- id: string
- session_id: string
- rubric_version: string
- model_version: string
- dimensions: ScoreDimension[5]
- total_score: number (0..100)
- overall_level: string
- summary: string
- strengths: string[]
- improvement_areas: string[]
- recommendations: string[]
- evidence_coverage: object
- generated_at: ISO-8601

ScoreDimension:
- key: answer_content | logical_thinking | expression | adaptability | job_fit
- score: number (0..100)
- level: string
- rationale: string
- evidence_refs: string[]
- confidence: number (0..1)

综合总分由服务端按已发布权重计算。权重未确认前，不得把任何建议权重写死为正式规则。

### 2.10 ReportSnapshot
- id: string
- session_id: string
- report_schema_version: string
- scorecard_id: string
- report_json: object
- created_at: ISO-8601
- immutable: true

历史报告读取 ReportSnapshot，不重新调用模型生成旧报告。

## 3. 关键 API 草案

### POST /api/v1/interview-sessions
创建面试会话。
请求：mode、job_id、resume_id（可选）、JD文件（实战模式）。
响应：session_id、status。

### POST /api/v1/interview-sessions/{id}/prepare
执行 Prep 阶段，生成 InterviewContext 与 InterviewPlan。
响应：session_id、plan_id、status、first_question_preview（可选）。

### POST /api/v1/interview-sessions/{id}/start
开始会话。计次不得在此接口无条件扣除；计次事件由第一道题成功播放的确认接口触发。

### POST /api/v1/interview-sessions/{id}/turns
提交用户回答或转写文本，返回下一步决策和面向用户的回应。
服务端校验追问上限、当前槽位、会话状态和幂等键。

### POST /api/v1/interview-sessions/{id}/playback-confirmation
确认首题已成功播放。该事件必须幂等，并作为模拟面试计次的唯一触发点。

### POST /api/v1/interview-sessions/{id}/complete
结束会话并触发 Post 评分流程。重复请求应返回同一完成结果。

### GET /api/v1/interview-sessions/{id}
读取会话状态、进度和可恢复信息。

### GET /api/v1/reports/{id}
读取已保存的报告快照。

## 4. 状态与幂等约束

- 会话状态只能按允许的状态迁移变化。
- 同一 turn 的提交必须有 idempotency_key，避免网络重试造成重复追问。
- 首题播放确认必须唯一计次。
- completed 会话不能再次进入 in_progress。
- ReportSnapshot 创建后不可被后续模型调用覆盖。
- 会话中断与失败必须记录原因，不得伪装成正常完成。

## 5. 模型输出校验

建议使用 Pydantic 定义 AnswerAnalysis、Scorecard 等结构，并开启严格字段校验。
校验失败时：
1. 允许有限次数结构化重试；
2. 超过重试上限则采用安全兜底，例如提示用户稍后继续或结束为异常状态；
3. 不得让不合法模型输出直接推进面试状态。

## 6. 暂未冻结的契约

- 实战面试核心问题数量、追问上限和时间限制。
- 五项评分权重和等级分数区间。
- 语音事件的具体协议（WebSocket/WebRTC/LiveKit）。
- 用户认证方式及生产环境部署配置。
