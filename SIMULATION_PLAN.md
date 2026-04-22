# 二维刚体动力学仿真软件 - 开发计划与进度跟踪

## 🎯 项目目标
从零构建一个高精度、模块化、严格解耦的二维刚体动力学分析软件。支持从几何建模、物理属性定义、约束设置到数值求解和可视化的完整工作流。

## 🔄 仿真工作流 (Simulation Workflow)
1. **建模阶段 (Modeling / Pre-processing)**
   - 几何定义：创建多边形、圆形等基础几何体。
   - 属性赋予：设置密度、计算质量与转动惯量。
   - 运动学初始态：设置初始位置、姿态、线速度、角速度。
   - 约束拓扑：定义接触对（碰撞层）、运动副（铰链、滑块等）。
2. **求解阶段 (Solving / Processing)**
   - 宽相检测 (Broad-phase)：快速剔除不相交的 AABB。
   - 窄相检测 (Narrow-phase)：GJK/EPA 精确计算穿透深度与法线。
   - 流形生成 (Manifold Generation)：Sutherland-Hodgman 裁剪提取接触点。
   - 约束求解 (Constraint Solving)：构建雅可比矩阵，使用序列冲量法 (Sequential Impulses) 迭代求解。
   - 数值积分 (Integration)：半隐式欧拉积分更新运动学状态。
3. **后处理与可视化 (Post-processing / Visualization)**
   - 渲染引擎：将物理状态映射到屏幕像素。
   - 调试绘制 (Debug Draw)：可视化受力、接触点、法线、AABB 等核心数据。

---

## 📅 进度跟踪 (Progress Tracker)

### 阶段 1：数学与基础几何 (Math & Geometry)
- [x] `Vector2` 高精度向量与叉积重载
- [x] `Transform` 坐标系变换
- [x] `Shape` 体系 (Circle, Polygon) 与惯量积分
- [x] `AABB` 包围盒计算

### 阶段 2：动力学状态 (Dynamics State)
- [x] `RigidBody` 质量、惯量、速度、受力模型
- [x] 静态 (Static)、运动学 (Kinematic)、动力学 (Dynamic) 类型区分

### 阶段 3：碰撞检测管线 (Collision Pipeline)
- [x] GJK 算法 (相交测试)
- [x] EPA 算法 (深度与法线提取)
- [x] Sutherland-Hodgman 接触点裁剪算法

### 阶段 4：统一约束求解器 (Constraint Solver)
- [x] 约束基类与雅可比矩阵框架
- [x] `ContactConstraint` (摩擦力、恢复系数、Baumgarte 稳定化)
- [x] `RevoluteJoint` (旋转副/铰链)
- [x] `PrismaticJoint` (平移副/滑块)
- [x] 冲量截断与暖启动 (Warm Starting) 优化（解决堆叠爆炸问题）

### 阶段 5：物理世界与积分器 (World & Integrator)
- [x] `World` 主循环
- [x] 半隐式欧拉积分

### 阶段 6：表现层与场景管理 (UI & Scene Management)
- [x] 独立场景接口 (`Scene`) 与场景切换器
- [x] 基础渲染器 (Canvas 2D)
- [x] Debug Draw (绘制接触点和法线、运动副)
- [x] 鼠标交互 (`MouseJoint`)

---
*最后更新时间：2026-04-09*
