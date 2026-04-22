# 2D 刚体动力学仿真平台 - 软件开发工程规范

> **注意**: 本项目所有"开发者"均为 **AI Agent** (如 Sisyphus、其子 Agent、Plan Agent 等)。
> 本规范基于此假设制定，人工代码审查要求已被自动化替代。

本文档定义面向 AI Agent 开发群体的软件工程规范，确保多人协作开发的一致性、可维护性和可追溯性。

---

## 1. 基础程序 (Foundation)

### 1.1 开发环境标准

| 组件 | 版本要求 | 说明 |
|------|----------|------|
| Node.js | ≥18.x (LTS) | 推荐 20.x |
| npm | ≥9.x | 随 Node.js 安装 |
| TypeScript | ~5.8.x | 项目锁定版本 |
| Vite | ^6.2.x | 构建工具 |
| Vitest | ^4.1.x | 单元测试框架 |

### 1.2 项目结构规范

```
src/
├── physics/              # 物理引擎内核 (核心算法)
│   ├── __tests__/        # 内核单元测试
│   ├── math2d.ts         # 2D 向量/矩阵运算
│   ├── transform.ts      # 坐标变换
│   ├── rigidbody.ts      # 刚体抽象
│   ├── shapes.ts         # 形状定义 (Circle, Polygon)
│   ├── aabb.ts           # AABB 包围盒
│   ├── collision.ts      # GJK/EPA 碰撞检测
│   ├── contact_generator.ts  # 碰撞流形生成
│   ├── solver.ts         # 约束求解器
│   └── world.ts          # 物理世界入口
├── components/          # React 组件层
│   └── PhysicsCanvas.tsx # Canvas 渲染系统
├── scenes/              # 仿真场景定义
│   ├── Scene.ts         # 场景接口
│   └── *.ts             # 具体场景实现
├── App.tsx              # 应用入口
└── main.tsx             # React 挂载点
```

### 1.3 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 文件名 | kebab-case | `rigidbody.ts`, `physics-canvas.tsx` |
| 类名 | PascalCase | `class RigidBody`, `class World` |
| 接口名 | PascalCase + I 前缀 | `interface Scene` |
| 常量 | UPPER_SNAKE_CASE | `const BAUMGARTE_FACTOR = 0.2` |
| 枚举成员 | PascalCase | `BodyType.Dynamic` |
| 函数 | camelCase | `function computeMass()` |
| 私有属性 | _camelCase (可选) | `private _nextId` |

### 1.4 代码风格标准

- **缩进**: 2 空格 (不可使用 Tab)
- **行尾**: LF (Unix)
- **引号**: 单引号 `'` (JS/TS)
- **分号**: 必须
- **类型声明**: 显式类型 + 推断类型混合使用
  - 函数参数必须标注类型
  - 公共 API 必须标注返回类型
  - 复杂类型可省略以提高可读性

### 1.5 Git Commit 规范

采用 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Type 类型:**

| Type | 说明 | 示例 |
|------|------|------|
| `feat` | 新功能 | `feat(solver): add warm starting` |
| `fix` | Bug 修复 | `fix(collision): GJK epsilon handling` |
| `refactor` | 代码重构 | `refactor(world): extract broadphase` |
| `docs` | 文档更新 | `docs: update API reference` |
| `test` | 测试相关 | `test: add solver unit tests` |
| `chore` | 构建/工具 | `chore: upgrade vitest` |
| `perf` | 性能优化 | `perf(shapes): cache AABB computation` |

**Scope 范围:**

- `physics` - 物理引擎内核
- `render` - 渲染系统
- `scene` - 场景系统
- `ui` - 用户界面
- `docs` - 文档
- `infra` - 基础设施

**示例:**

```bash
# 功能提交
git commit -m "feat(solver): add DistanceJoint constraint

- Implement distance constraint between two points
- Support for rigid connections and linkages
- Includes warm starting support"

# 修复提交
git commit -m "fix(collision): resolve EPA edge case

When two polygons have parallel edges, EPA could produce
incorrect normals. Added edge deduplication step.

Closes #42"

# 重构提交  
git commit -m "refactor(physics): extract broadphase to separate module

Moved AABB overlap checks from World.step() to new
BroadPhase class for better separation of concerns."
```

---

## 2. 职责划分 (Role Division)

### 2.1 代码owner制度

| 模块 | Owner | 职责 |
|------|-------|------|
| `physics/*` | @physics-team | 物理引擎核心算法维护 |
| `components/*` | @render-team | 渲染系统与交互 |
| `scenes/*` | @app-team | 场景定义与应用逻辑 |
| `docs/*` | @docs-team | 文档维护 |

> 注: 本项目所有开发者均为 AI Agent，无人类开发者。

### 2.2 代码审查责任 (Agent 自动化)

由于所有开发者均为 Agent，采用自动化审查流程:

| 修改类型 | 审查方式 | 工具 |
|----------|----------|------|
| 物理核心算法 | **必须** Oracle Agent 审查 | `task(subagent_type="oracle")` |
| 公共 API 变更 | **必须** Review Work Agent | `skill("review-work")` |
| 复杂任务 (2+ 步骤) | **必须** Plan Agent 分解 | `task(subagent_type="plan")` |
| 场景逻辑 | 自动化测试验证 | `npm test` |
| 文档修改 | 自动格式化检查 | - |
| 测试代码 | 自动化执行 | `npm test` |

**Agent 代码审查流程:**

```
1. 任务发起 → Plan Agent 分解 (如需要)
2. 实现代码 → 相应 Category Agent 执行
3. 代码完成 → 运行 npm test (必须通过)
4. 复杂逻辑 → Oracle Agent 架构验证
5. 代码质量 → Review Work Agent 审查
6. 合并前 → lsp_diagnostics 检查 (必须无错误)
```

### 2.3 Agent 任务分配原则 (强制规范)

当执行开发任务时，**必须遵循以下规则**:

#### 2.3.1 任务复杂度判断

| 复杂度 | 判断标准 | 处理方式 |
|--------|----------|----------|
| **Trivial** | <10 行, 单文件, 模式明确 | 直接执行 |
| **Moderate** | 单域, <100 行, 模式已知 | 直接执行 |
| **Complex** | 多文件, >100 行, 需要专业知识 | **必须** Delegate 给对应 Agent |
| **Research** | 需要广泛上下文或外部文档 | **必须** Delegate 给 explore/librarian |

#### 2.3.2 Agent 选型规则

| 任务类型 | 必须使用的 Agent |
|----------|------------------|
| 代码库模式探索 | `task(subagent_type="explore")` |
| 外部库/文档查询 | `task(subagent_type="librarian")` |
| 硬问题 (架构/调试) | `task(subagent_type="oracle")` |
| 复杂任务规划 (5+ 步骤) | `task(subagent_type="plan")` |
| 前端/UI/渲染 | `task(category="visual-engineering")` |
| 硬逻辑问题 | `task(category="ultrabrain")` |
| 代码审查 | `skill("review-work")` |

#### 2.3.3 委托执行规范 (关键)

> **核心原则**: Agent 不应自己完成专业领域的工作，应委托给专业 Agent。

**正确示范:**
```typescript
// 物理算法修改 → 委托给 ultrabrain
task(category="ultrabrain", load_skills=["typescript-programmer"], 
     prompt="修改 solver.ts 添加新约束...")

// 代码审查 → 委托给 review-work
skill("review-work")
```

**错误示范:**
- Agent 自己搜索整个代码库寻找模式 (应使用 explore)
- Agent 自己阅读外部库文档 (应使用 librarian)
- Agent 自己实现复杂物理算法而不咨询 Oracle

#### 2.3.4 Session 连续性规范

所有委托任务 **必须** 使用返回的 `session_id`:

```typescript
// 正确: 保持会话连续
task(session_id="ses_abc123", prompt="继续修复这个问题...")

// 错误: 每次都是新会话，丢失上下文
task(prompt="修复这个问题...")  // 无 session_id
```

---

## 3. 测试准则 (Testing Standards)

### 3.1 测试分层

```
tests/
├── 单元测试 (Unit Tests)      # src/physics/__tests__/
│   ├── math2d.test.ts        # 向量运算
│   ├── shapes.test.ts        # 形状计算
│   ├── collision.test.ts    # GJK/EPA
│   ├── solver.test.ts       # 约束求解
│   ├── rigidbody.test.ts    # 刚体动力学
│   ├── world.test.ts        # 世界管理
│   └── bounce.test.ts       # 物理行为验证
└── 集成测试 (Integration)    # 未来扩展
```

### 3.2 单元测试标准

**必须覆盖的场景:**

| 模块 | 测试内容 | 通过标准 |
|------|----------|----------|
| `math2d` | 向量加减乘除、点积、叉积、归一化 | 数值误差 < 1e-10 |
| `shapes` | 质量/惯量计算、AABB、containsPoint | 与手算结果一致 |
| `transform` | 局部/世界坐标转换、旋转变换 | 逆变换可还原 |
| `collision` | GJK 相交检测、EPA 深度/法线 | 标准测试用例通过 |
| `solver` | 单约束求解、迭代收敛 | 残差 < 1e-6 |
| `rigidbody` | 速度积分、力矩计算 | 能量守恒 (误差 < 1%) |
| `world` | 多体碰撞、关节约束 | 堆叠稳定 |

### 3.3 物理验证测试

物理引擎必须通过以下行为验证:

1. **落体测试**: 自由落体位移 s = 0.5 * g * t² (误差 < 1%)
2. **弹性碰撞**: 动量守恒、能量守恒 (误差 < 2%)
3. **摩擦斜面**: 物体在斜面上静止/滑动行为正确
4. **单摆周期**: T = 2π√(L/g) (误差 < 2%)
5. **堆叠稳定性**: 10+ 箱子堆叠不爆炸

### 3.4 测试代码规范

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { Vector2 } from '../math2d';

describe('Vector2', () => {
  describe('add', () => {
    it('should add two vectors correctly', () => {
      const a = new Vector2(1, 2);
      const b = new Vector2(3, 4);
      const result = a.add(b);
      
      expect(result.x).toBeCloseTo(4, 10);
      expect(result.y).toBeCloseTo(6, 10);
    });
    
    // 必须包含边界情况测试
    it('should handle zero vector', () => {
      const a = new Vector2(1, 2);
      const b = new Vector2(0, 0);
      const result = a.add(b);
      
      expect(result.x).toBe(1);
      expect(result.y).toBe(2);
    });
  });
  
  // 物理相关测试应包含数值容差
  describe('dot', () => {
    it('should compute dot product with tolerance', () => {
      const a = new Vector2(1/3, 2/3);
      const b = new Vector2(0.333333, 0.666667);
      
      // 使用 toBeCloseTo 而非精确相等
      expect(a.dot(b)).toBeCloseTo(0.740741, 5);
    });
  });
});
```

### 3.5 测试执行规范

| 场景 | 命令 | 频率 |
|------|------|------|
| 开发时 | `npm test -- --watch` | 每次保存 |
| 提交前 | `npm test` | 必须通过 |
| CI/CD | `npm test` | 自动触发 |

**测试失败处理:**

1. **新增测试失败**: 修复代码，不修改测试
2. **测试不可靠 (Flaky)**: 标记 `@flaky`，后续修复
3. **已知失败**: 记录在 `KNOWN_ISSUES.md`，保持测试运行

---

## 4. 版本留档 (GitHub)

### 4.1 分支策略

```
main (或 master)
├── develop                 # 开发分支
│   ├── feature/xxx        # 功能分支
│   ├── fix/xxx            # 修复分支
│   └── refactor/xxx       # 重构分支
└── release/x.y.z          # 发布分支
```

**分支命名规范:**

- 功能: `feature/<ticket>-<short-description>`
  - `feature/42-add-distance-joint`
  - `feature/15-scene-serialization`
- 修复: `fix/<ticket>-<short-description>`
  - `fix/23-gjk-edge-case`
- 重构: `refactor/<scope>-<description>`
  - `refactor/solver-extraction`

### 4.2 Issue 管理

**Issue 类型:**

| Label | 用途 |
|-------|------|
| `feature` | 新功能请求 |
| `bug` | 问题报告 |
| `enhancement` | 改进建议 |
| `physics` | 物理引擎相关 |
| `ui` | 用户界面相关 |
| `documentation` | 文档相关 |
| `priority:high` | 高优先级 |
| `priority:medium` | 中优先级 |

**Issue 模板:**

```markdown
## 描述
[清晰描述问题或功能]

## 复现步骤 (Bug)
1. 打开场景...
2. 执行操作...
3. 出现结果...

## 预期行为
[期望的结果]

## 实际行为
[实际发生的情况]

## 环境信息
- 浏览器:
- 操作系统:
- 物理引擎版本:
```

### 4.3 Pull Request 规范

**PR 标题格式:**

```
[TYPE] <简短描述>

TYPE: Feature / Fix / Refactor / Docs / Test
```

**PR 描述模板:**

```markdown
## 概述
[简述本次变更]

## 变更内容
- [ ] 新增: xxx
- [ ] 修改: xxx
- [ ] 删除: xxx

## 测试
- [ ] 单元测试通过
- [ ] 手动测试场景: [场景名]
- [ ] 物理验证: [通过的验证项]

## 截图/录屏 (如适用)
[添加相关可视化]

## 相关 Issue
Closes #123
```

**PR 合并要求 (含人类监察者):**

| 条件 | 要求 | 责任人 |
|------|------|----------|
| 代码审查 | Review Work Agent 通过 | Agent |
| 测试通过 | CI 必须全部通过 | Agent |
| 人类监察 | **人类 approve** (可选/按需) | 👤 人类 |
| 冲突解决 | 合并前必须解决 | Agent |
| 延迟合并 | 需要额外说明 | Agent |

> **重要**: 重大功能/架构变更需人类监察者审批，常规修复可由 Agent 自动合并。

### 4.4 发布版本管理

**版本号格式:** `MAJOR.MINOR.PATCH`

| 类型 | 升级规则 | 示例 |
|------|----------|------|
| MAJOR | 破坏性 API 变更 | 1.0.0 → 2.0.0 |
| MINOR | 新功能 (向后兼容) | 1.0.0 → 1.1.0 |
| PATCH | Bug 修复 (向后兼容) | 1.0.0 → 1.0.1 |

**发布流程:**

1. 创建发布分支: `release/v1.1.0`
2. 更新版本号: `package.json`, `CHANGELOG.md`
3. 测试验证: 完整回归测试
4. 合并到 main: `git merge --no-ff release/v1.1.0`
5. 打标签: `git tag -a v1.1.0 -m "Release v1.1.0"`
6. 发布: GitHub Release + npm publish (如适用)

### 4.5 CHANGELOG 规范

采用 [Keep a Changelog](https://keepachangelog.com/) 格式:

```markdown
# Changelog

All notable changes to this project will be documented in this file.

## [1.1.0] - 2024-01-15

### Added
- DistanceJoint constraint for linkages
- WeldJoint for rigid connections
- Scene serialization support

### Fixed
- EPA edge case with parallel polygons (#42)
- Stack stability with >10 bodies

### Changed
- Solver iterations configurable via SolverConfig

## [1.0.0] - 2024-01-01

### Added
- Initial release
- Physics engine core (GJK/EPA, Sequential Impulse)
- 4 demo scenes
- Canvas rendering
```

---

## 5. 文档规范

### 5.1 必需文档

| 文档 | 位置 | 更新要求 |
|------|------|----------|
| API 文档 | 代码内 (`/** */` JSDoc) | 必须 |
| README | `README.md` | 功能变更时 |
| 架构文档 | `docs/ARCHITECTURE.md` | 架构变更时 |
| 物理文档 | `docs/PHYSICS_ENGINE.md` | 算法变更时 |
| 开发规范 | `docs/ENGINEERING_STANDARDS.md` | 规范变更时 |

### 5.2 代码内文档标准

```typescript
/**
 * 计算多边形的质量和转动惯量
 * 
 * 使用格林公式 (Shoelace Formula) 计算面积和转动惯量。
 * 假设多边形顶点在局部坐标系下按逆时针顺序排列。
 * 
 * @param density - 材料密度 (kg/m²)
 * @returns 包含质量和转动惯量的对象
 * 
 * @example
 * ```ts
 * const box = Polygon.createBox(2, 1);
 * const { mass, inertia } = box.computeMass(1.0);
 * console.log(`Mass: ${mass}, Inertia: ${inertia}`);
 * ```
 */
computeMass(density: number): { mass: number; inertia: number } {
  // ... implementation
}
```

---

## 6. 持续集成 (CI)

### 6.1 GitHub Actions 工作流

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Type check
        run: npm run lint
      
      - name: Run tests
        run: npm test
      
      - name: Build
        run: npm run build

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run lint
```

---

## 7. 人类监察者 (Human Supervisor)

> **核心原则**: AI Agent 执行开发工作，但**人类监察者拥有最终审批权和监督权**。

### 7.1 监察者角色定义

| 角色 | 权限 | 职责 |
|------|------|------|
| **人类监察者 (Human Supervisor)** | 最终审批、架构决策、需求确认 | 审核 Agent 工作、批准重大变更 |

### 7.2 需要人类审批的操作

**必须由人类监察者审批 (Agent 不可自行执行):**

| 操作 | 审批方式 | 说明 |
|------|----------|------|
| 合并到 main 分支 | PR 评论 "Approved" 或 "LGTM" | 重大功能/架构变更 |
| 删除生产数据 | 明确文字确认 | 不可逆操作 |
| 发布新版本 | Release 审批 | 版本管理 |
| 添加新依赖 | 代码审查时确认 | 安全影响 |
| 更改核心物理算法 | Oracle + 人类双重确认 | 可能影响精度 |
| 创建 Issue 分类/标签 | 人类确认 | 规范变更 |

**Agent 可自动执行的操作:**

| 操作 | 前提条件 |
|------|----------|
| 提交到 feature 分支 | 测试通过 + lint 通过 |
| 创建 PR | 代码符合规范 |
| 运行测试 | 所有测试必须通过 |
| 代码审查 | Review Work Agent 通过 |
| 文档更新 | 格式正确 |

### 7.3 人类审批流程

```
Agent 工作流程:
┌─────────────────┐
│  1. Agent 接受任务  │
└────────┬────────┘
         ▼
┌─────────────────┐
│  2. Plan Agent   │ ← 必须 (2+ 步骤)
│     分解任务     │
└────────┬────────┘
         ▼
┌─────────────────┐
│  3. 执行实现    │ ← Agent 委托执行
│    (测试通过)  │
└────────┬────────┘
         ▼
┌─────────────────┐
│  4. 代码审查   │ ← Review Work Agent
└────────┬────────┘
         ▼
┌─────────────────┐
│  5. 创建 PR    │
└────────┬────────┘
         ▼
    ┌────┴────┐
    │         ▼
 👤 人类    ⚠️ 需要审批
 审批    (自动合并)
    │         │
    ▼         ▼
┌─────────────────┐
│  6. 合并代码   │ ← Agent 执行
└─────────────────┘
```

### 7.4 人类审批检查清单

当人类监察者审批时，检查以下内容:

- [ ] **功能完整性**: 是否实现了要求的所有功能?
- [ ] **测试覆盖**: 是否有足够的测试用例?
- [ ] **代码质量**: 是否有明显的代码异味?
- [ ] **文档更新**: 相关文档是否已更新?
- [ ] **物理验证**: 物理行为是否正确?
- [ ] **安全性**: 是否有安全漏洞?

> **提示**: 使用 `skill("review-work")` 辅助审查。

### 7.5 人类干预触发条件

**以下情况人类监察者应主动干预:**

| 触发条件 | 行动 |
|----------|------|
| Agent 连续 3 次失败 | 检查问题，必要时人工修复 |
| 测试覆盖率下降 >10% | 要求 Agent 补充测试 |
| 物理验证失败 | 检查算法，咨询 Oracle |
| 安全漏洞报告 | 立即修复 |
| 架构重大变更 | 人工审批流程 |

### 7.6 沟通规范

**Agent 与人类监察者沟通:**

```markdown
## Agent 工作报告

### 任务概述
[简述完成的工作]

### 变更内容
- 文件变更���表

### 验证结果
- ✅ npm test: 通过
- ✅ lsp_diagnostics: 无错误
- ✅ 物理验证: [测试项]

### 待审批项
[需要人类确认的事项]

### 问题/疑问
[如有需要人类决策的问题]
```

**人类反馈格式:**

| 格式 | 含义 |
|------|------|
| "Approved" / "LGTM" | 同意合并 |
| "Needs changes" | 需要修改，附具体意见 |
| "Hold" | 暂停，等待进一步讨论 |
| "Request review" | 要求更多 Agent 审查 |

---

## 8. Agent 接力开发日志规范 (Relay Logging)

> **核心原则**: 每个 Agent 完成工作后，必须留下足够的上下文信息，确保下一个 Agent 可以无缝接管。

### 8.1 日志文件位置

```
.sisyphus/
├── sessions/              # Agent 会话日志
│   └── {session_id}/
│       ├── context.md    # 当前会话上下文
│       ├── todo.md       # 待办事项跟踪
│       └── decisions.md  # 关键决策记录
├── plans/                 # 计划文件
│   └── *.md             # 任务分解计划
└── handover/             # 交接日志
    └── {timestamp}-{action}.md
```

### 8.2 会话上下文 (Context) 规范

每个 Agent **必须** 在以下情况下更新上下文文件:

- 任务开始时
- 任务完成时
- 发现关键信息时
- 需要交接时

**上下文文件格式:**

```markdown
# Agent 会话上下文

## 会话信息
- Session ID: ses_xxx
- 当前 Agent: [agent-type]
- 创建时间: 2026-04-22 10:00:00
- 父会话: ses_parent (如有)

## 当前任务
- 任务: [任务描述]
- 状态: in_progress | completed | failed | pending
- 进度: [百分比或具体步骤]

## 已完成工作
1. [已完成项 1]
2. [已完成项 2]

## 待完成工作
1. [待完成项 1]
2. [待完成项 2]

## 关键上下文
### 已探索的文件
- src/physics/solver.ts (理解约束求解)
- src/scenes/PendulumScene.ts (参考实现)

### 已验证的假设
- [假设 1]: 已通过测试验证

### 遗留问题
- 问题描述 (@pending-resolution)

## 下一步行动
[具体指示给下一个 Agent]
```

### 8.3 关键决策记录 (Decisions)

当 Agent 做出重要决策时，必须记录:

```markdown
# 决策记录

## 决策 1: 选择约束求解算法

### 背景
需要为新关节类型选择求解算法。

### 选项
1. Gauss-Seidel (当前使用)
2. Jacobian 方法

### 决策
选择 Gauss-Seidel

### 理由
- 与现有 ContactConstraint 一致
- 实现简单，调试方便
- 性能足够

### 影响
- 需要保持与现有约束求解器的兼容性
- 无破坏性变更

### 验证
- [ ] 单元测试通过
- [ ] 手动场景测试通过
- [ ] Oracle Agent 确认架构合理

### 日期
2026-04-22
```

### 8.4 任务交接 (Handover) 规范

当一个 Agent 需要将工作交接给另一个 Agent 时，**必须** 创建交接日志:

```markdown
# Agent 任务交接日志

## 交接信息
- 交接时间: 2026-04-22 14:30:00
- 来自 Agent: task(category="ultrabrain", session_id=ses_abc)
- 交给 Agent: [下一个 Agent 类型]
- 目的: [继续开发 / 修复问题 / 代码审查]

## 工作摘要
### 已完成
- 实现了 DistanceJoint 类
- 添加了基本测试用例
- 修复了 warm starting bug

### 未完成
- 集成测试
- 文档更新
- 性能优化

## 关键上下文
### 代码状态
- 修改文件: src/physics/solver.ts (新增 DistanceJoint)
- 相关文件: src/physics/rigidbody.ts, src/scenes/Scene.ts

### 测试状态
- 单元测试: 通过
- 手动测试: 通过 PendulumScene
- 待测试: StackingScene 堆叠稳定性

### 问题/风险
- ⚠️ 暂未处理 Edge Case: 两物体分离时约束行为
- 📝 需要更新 docs/PHYSICS_ENGINE.md

## 下一步指示
1. 运行完整测试套件: `npm test`
2. 验证堆叠场景稳定性
3. 更新物理引擎文档
4. 如测试失败，使用 session_id=ses_abc 继续

## 依赖资源
- Oracle 审查记录: 见 session ses_oracle_xyz
- 设计文档: docs/ARCHITECTURE.md (约束系统部分)
```

### 8.5 Todo 跟踪规范

使用 `todowrite` 工具创建的任务列表，**必须** 包含以下字段:

```markdown
# 任务: 实现 DistanceJoint

## Todo 列表

- [ ] 任务 1: 设计 DistanceJoint 接口
  - 状态: completed
  - QA: 已通过代码审查
  - session: ses_task1

- [ ] 任务 2: 实现约束求解逻辑
  - 状态: in_progress
  - QA: 待测试
  - session: ses_task2

- [ ] 任务 3: 添加单元测试
  - 状态: pending
  - QA: 将运行 npm test
  - session: -

## 验收标准
- [ ] DistanceJoint 可连接两个刚体
- [ ] 保持固定距离 (误差 < 0.01)
- [ ] 支持 warm starting
- [ ] 单元测试覆盖率 > 80%
```

### 8.6 自动上下文恢复

当 Agent 恢复会话时，**必须** 执行以下步骤:

1. **读取父会话上下文** (如适用)
   ```typescript
   // 使用 session_id 恢复
   session_read(session_id="ses_parent")
   ```

2. **检查待办事项**
   ```typescript
   session_info(session_id="ses_current")
   ```

3. **读取最近的决策记录**
   ```typescript
   session_search(query="decision", session_id="ses_parent")
   ```

### 8.7 Agent 接力检查清单

**Agent 启动时检查:**

- [ ] 是否存在父 session_id?
- [ ] 父会话的上下文文件内容是什么?
- [ ] 父会话的待办事项状态?
- [ ] 是否有待处理的决策?

**Agent 完成时必须:**

- [ ] 更新会话上下文 (context.md)
- [ ] 记录关键决策 (decisions.md)
- [ ] 标记 todo 完成状态
- [ ] 如需交接，创建交接日志 (handover/)

**Agent 失败时必须:**

- [ ] 记录失败原因
- [ ] 记录已尝试的解决方案
- [ ] 留下给下一个 Agent 的指示
- [ ] 使用 session_id 保持上下文以便继续

---

## 附录: 快速参考

### Git 常用命令

```bash
# 创建功能分支
git checkout -b feature/42-add-distance-joint

# 提交更改
git add -A
git commit -m "feat(solver): add DistanceJoint"

# 推送到远程
git push -u origin feature/42-add-distance-joint

# 创建 PR (通过 gh CLI)
gh pr create --title "feat: Add DistanceJoint" --body "$(cat <<'EOF'
## 概述
新增距离约束，用于连杆建模

## 变更
- 新增 DistanceJoint 类
- 支持固定两点间距离
- 包含暖启动支持
EOF
)"
```

### npm 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建 |
| `npm run lint` | 类型检查 |
| `npm test` | 运行测试 |
| `npm run preview` | 预览构建结果 |

---

---

**文档版本**: v1.2.0  
**最后更新**: 2026-04-22  
**维护者**: AI Agent Team + Human Supervisor
