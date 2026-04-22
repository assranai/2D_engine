# 系统架构与可视化说明

系统整体被分为两大部分：**物理引擎计算内核（Backend/Core）** 和 **Canvas 可视化层（Frontend/React）**。通过严格的状态解耦，开发者可以非常轻松地仅修改渲染表现或者直接抽出物理引擎复用到其他框架（如 PixiJS, Three.js 等）当中。

## 目录结构划分

```text
src/
├── components/          # React 组件层
│   └── PhysicsCanvas.tsx  # 可视化系统的主入口，负责 Canvas 挂载、重绘循环和鼠标交互。
├── physics/             # 物理引擎内核（核心算法）
│   ├── math2d.ts          # 高精度 2D 向量与矩阵计算
│   ├── rigidbody.ts       # 刚体抽象（属性定义、动量、速度积分）
│   ├── shapes.ts          # 形状抽象
│   ├── collision.ts       # 广义碰撞检测 (GJK/EPA 算法支持)
│   ├── contact_generator.ts # 碰撞流形与接触点生成
│   ├── solver.ts          # 约束求解器 (Contact, Mouse, Revolute, Prismatic 等)
│   └── world.ts           # 引擎入口，统一调度 Step、预处理和更新
└── scenes/              # 场景配置逻辑
    ├── Scene.ts           # 场景接口定义
    ├── BasicFallScene.ts  # 基本落地场景
    ├── PendulumScene.ts   # 单摆场景（演示 RevoluteJoint）
    ├── PrismaticScene.ts  # 平移副场景（演示 PrismaticJoint）
    └── StackingScene.ts   # 叠木箱混合场景
```

## 可视化系统运行机制

可视化系统主要集中在 `PhysicsCanvas.tsx` 中。这部分采用 **React Hook + Canvas API** 范式实现。

1. **场景初始化**: `useEffect` 挂载时，根据当前选中的 `Scene` 对象实例化一个 `World` 实例，将世界的所有数据注入内存。
2. **重绘循环**: 借助原生的 `requestAnimationFrame` 发起无限循环 (Game Loop)。
3. **物理步进 (Tick)**: 每次循环中，调用 `world.step(dt, velocityIterations, positionIterations)` 使物理核心推演到下一个时间片段。
4. **状态渲染 (Draw)**: 重新清空 Canvas 背景，将 `world.bodies` 数组内所有刚体对象的 `transform`（位置和旋转）结合 `shape` 绘制到画布上。

## 系统的改造建议

如果您是未来希望继续扩建或改造该系统的开发者，可以按照以下思路：

### 1. 新增一个示例场景
在 `src/scenes/` 下新建一个 TS 文件（例如 `CarScene.ts`）。
让它实现 `Scene` 接口（配置 `name`，`description` 和 `init()` 方法）。
在 `init(world: World)` 函数中，向 `world` 中推入各种 `RigidBody` 和 `Constraint` 即可完成组装。
进入 `PhysicsCanvas.tsx`，将新建的场景加入到 `SCENES` 导入数组中，界面下拉菜单就会自动出现您的新场景。

### 2. 改进 Canvas 渲染（更换渲染引擎）
本系统当前基于 Canvas 2D CanvasRenderingContext2D 进行绘图。如果物理对象数量暴增导致性能瓶颈，您可以：
1. 剥离 `PhysicsCanvas.tsx` 中的渲染部分。
2. 引入 `Pixi.js`，将 `RigidBody` 对象的 `position` 与 `Pixi.Sprite.position` 绑定，在渲染循环中直接更新坐标即可享受 WebGL 的高性能渲染引擎。

### 3. 可视化调试工具 (Debug Draw)
`PhysicsCanvas.tsx` 中已经默认配有了简单的绘制调试选项 (`debugDraw`)，支持在界面中展示形体的 AABB 边界框、碰撞连线以及质心等要素。您可以进一步扩充用于渲染法线、法向冲量等高级数值。 
