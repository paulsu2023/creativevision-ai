# 已安装技能清单

## 📅 安装日期

2026-01-23

## 📦 已安装技能包

### 🎨 创意与设计类 (Creative & Design)

#### 1. **ui-ux-pro-max** ⭐ 新安装

- **来源**: nextlevelbuilder/ui-ux-pro-max-skill
- **描述**: UI/UX 设计智能系统
- **功能**:
  - 67种设计风格
  - 96种调色板
  - 56种字体配对
  - 98条UX指南
  - 25种图表类型
  - 支持13种技术栈
- **使用**: `/ui-ux-pro-max [你的设计需求]`

#### 2. **algorithmic-art**

- **来源**: anthropics/skills
- **描述**: 使用 p5.js 创建算法艺术
- **功能**: 生成艺术、流场、粒子系统、可控随机性

#### 3. **canvas-design**

- **来源**: anthropics/skills
- **描述**: 创建精美的视觉艺术（PNG/PDF）
- **功能**: 海报、艺术作品、设计等静态创作

#### 4. **frontend-design**

- **来源**: anthropics/skills
- **描述**: 创建独特的生产级前端界面
- **功能**: 网站、落地页、仪表板、React组件、HTML/CSS布局

#### 5. **slack-gif-creator**

- **来源**: anthropics/skills
- **描述**: 为 Slack 创建优化的动画 GIF
- **功能**: GIF 动画创建、验证工具

#### 6. **theme-factory**

- **来源**: anthropics/skills
- **描述**: 为各类作品应用主题样式
- **功能**: 10种预设主题、可生成新主题

### 📄 文档处理类 (Document Skills)

#### 7. **docx**

- **来源**: anthropics/skills
- **描述**: Word 文档的创建、编辑和分析
- **功能**:
  - 创建新文档
  - 修改现有文档
  - 追踪更改
  - 添加评论
  - 格式保留

#### 8. **pdf**

- **来源**: anthropics/skills
- **描述**: PDF 文档处理工具包
- **功能**:
  - 提取文本和表格
  - 创建新PDF
  - 合并/拆分文档
  - 处理表单

#### 9. **pptx**

- **来源**: anthropics/skills
- **描述**: PowerPoint 演示文稿创建和编辑
- **功能**:
  - 创建新演示文稿
  - 修改内容
  - 处理布局
  - 添加备注

#### 10. **xlsx**

- **来源**: anthropics/skills
- **描述**: Excel 电子表格创建、编辑和分析
- **功能**:
  - 创建带公式和格式的电子表格
  - 读取和分析数据
  - 修改现有电子表格
  - 数据分析和可视化

### 💻 开发与技术类 (Development & Technical)

#### 11. **mcp-builder**

- **来源**: anthropics/skills
- **描述**: 创建高质量的 MCP (Model Context Protocol) 服务器
- **功能**:
  - Python (FastMCP) 和 TypeScript (MCP SDK) 支持
  - 集成外部 API 或服务
  - 工具设计指南

#### 12. **web-artifacts-builder**

- **来源**: anthropics/skills
- **描述**: 创建复杂的多组件 HTML 作品
- **功能**:
  - React、Tailwind CSS、shadcn/ui
  - 状态管理
  - 路由
  - shadcn/ui 组件

#### 13. **webapp-testing**

- **来源**: anthropics/skills
- **描述**: 使用 Playwright 测试本地 Web 应用
- **功能**:
  - 验证前端功能
  - 调试UI行为
  - 捕获浏览器截图
  - 查看浏览器日志

### 📝 企业与沟通类 (Enterprise & Communication)

#### 14. **brand-guidelines**

- **来源**: anthropics/skills
- **描述**: 应用 Anthropic 官方品牌颜色和排版
- **功能**: 品牌颜色、风格指南、视觉格式化

#### 15. **doc-coauthoring**

- **来源**: anthropics/skills
- **描述**: 文档协作指南
- **功能**:
  - 文档撰写工作流
  - 提案、技术规范
  - 决策文档

#### 16. **internal-comms**

- **来源**: anthropics/skills
- **描述**: 内部沟通写作资源
- **功能**:
  - 状态报告
  - 领导层更新
  - 公司通讯
  - 常见问题解答
  - 事件报告

### 🛠️ 实用工具类 (Utilities)

#### 17. **skill-creator**

- **来源**: anthropics/skills
- **描述**: 创建有效技能的指南
- **功能**: 创建或更新技能包的完整工作流

---

## 📍 安装位置

```
c:\Users\Lenovo\Desktop\部署 (2)\copy-of-tk带货多国版本稳定版-heart-部署版\.agent\skills\
```

## 🚀 如何使用技能

### 方式 1: 自动激活

当你的请求与某个技能相关时，Antigravity 会自动加载相应技能。

**示例**:

- "帮我创建一个 Word 文档" → 自动使用 `docx` 技能
- "设计一个落地页" → 自动使用 `frontend-design` 或 `ui-ux-pro-max` 技能
- "分析这个 Excel 文件" → 自动使用 `xlsx` 技能

### 方式 2: 明确调用（仅限某些技能）

某些技能支持斜杠命令调用：

```
/ui-ux-pro-max Build a landing page for my SaaS product
```

### 方式 3: 在对话中提及

你可以在对话中明确提及想要使用的技能：

```
使用 PDF 技能提取这个文件的表单字段
使用 UI-UX-Pro-Max 技能为我的金融科技应用设计界面
```

---

## 📚 了解更多

每个技能的详细文档位于：

```
.agent\skills\[技能名称]\SKILL.md
```

例如：

- `.agent\skills\ui-ux-pro-max\SKILL.md`
- `.agent\skills\docx\SKILL.md`
- `.agent\skills\frontend-design\SKILL.md`

---

## ✅ 验证状态

- ✅ 所有技能已成功安装
- ✅ 文件结构完整
- ✅ 不影响项目现有文件
- ✅ Python 3.12.5 已就绪
- ✅ uipro-cli 已全局安装

---

## 🔄 更新技能

### 更新 UI-UX-Pro-Max

```bash
uipro update
```

### 更新 Anthropic 技能

重新克隆仓库并复制到 `.agent\skills\` 目录

---

## 💡 使用建议

1. **文档处理**: 优先使用 `docx`、`pdf`、`pptx`、`xlsx` 技能
2. **UI/UX 设计**: 结合 `ui-ux-pro-max` 和 `frontend-design` 获得最佳效果
3. **创意项目**: 探索 `algorithmic-art`、`canvas-design`、`slack-gif-creator`
4. **企业工作**: 利用 `internal-comms`、`doc-coauthoring`、`brand-guidelines`
5. **开发工具**: 使用 `mcp-builder`、`webapp-testing`、`web-artifacts-builder`

---

**享受强大的 AI 技能增强功能！** 🚀
