# 物理引擎核心说明

该引擎是纯手工打造的一个 **2D Rigid Body Physics Engine (二维刚体物理引擎)**。它主要基于“序列冲量 (Sequential Impulse)”方法进行约束求解。如果您熟悉 Erin Catto 开发的 Box2D，会发现该系统的算法原理与之高度同源。

## 核心算法管线 (Pipeline)

`world.ts` 中的 `step(dt)` 方法组织了物理计算的整个管线生命周期：

1. **数值积分 (Integrate Velocities)**: 遍历刚体，根据其受力与重力环境计算新的瞬时速度 `v = v + g * dt`，但是此时暂时不会更新空间坐标坐标位置。
2. **宽相检测 (Broad-phase)**: 将系统内的碰撞体进行初步排查过滤（当前基于双重嵌套循环的 AABB 包围盒实现。可通过更换 Quadtree 或 Spatial Hashing 升级提速）。
3. **窄相检测 (Narrow-phase / GJK & EPA)**: 计算真正发生交叠的几何体：
   - 依赖 `collision.ts` 中的 [GJK (Gilbert-Johnson-Keerthi)](https://en.wikipedia.org/wiki/Gilbert%E2%80%93Johnson%E2%80%93Keerthi_distance_algorithm) 判定是否严格重叠。
   - 依赖 **EPA (Expanding Polytope Algorithm)** 算法提取两个几何体的 **最小穿透深度(Penetration Depth)** 以及 **碰撞法线(Normal)**方向。
   - 依赖 `contact_generator.ts` 计算碰撞流形 (Manifold)，包括寻找实际碰撞点接触对。
4. **约束预检阶段 (Pre-Step)**: 系统包含若干类型的 Constraint 约束（如接触碰撞约束、旋转副、平移副等）。在这一阶段，由 `solver.ts` 将约束转换为雅可比矩阵，计算有效质量与初始位置纠正偏置值 (Correction Bias)。
5. **脉冲迭代求解 (Impulse Iterations)**: 在同一时间步内，循环数十次反复调用各个 Constraint 的 `applyImpulse()`，修正速度消除穿透与偏差，这一步主要基于 Gauss-Seidel 方法让冲量逐步收敛到稳态。
6. **最终位移积分 (Integrate Positions)**: 在所有计算完成后，将收敛确认无误的速度积分应用到对象的位置坐标系统：`p = p + v * dt`。

## 核心骨架（模块设计）

### 1. 数学底层支持 (`math2d.ts` / `transform.ts`)
提供二维向量 `Vector2` 支持与 `Transform`（世界坐标与本地坐标、旋转和平移矩阵转换）抽象，向量计算以只读不变形式为主。
- 建议：如需性能极限优化，可以将基于 Object 的向量替换为 Float32Array 获取更佳内存连续性支持。

### 2. 刚体（`rigidbody.ts`）
所有场景参与仿真的最小单元，维护着：
- **物控属性**: 是否为 `Static`, `Kinematic` 还是 `Dynamic`。
- **质量属性**: 包括 `mass` / `invMass` (质量与质量倒数)、`inertia` / `invInertia`（转动惯量）。我们通过保留倒数，有效规避了运行时的高开销除法运算。
- **材质表**: 包含默认弹性（`restitution`）和摩擦（`friction`）因子。

### 3. 约束和关节系统（`solver.ts`）
- `Constraint` 是基类，具有 `collideConnected`（两个物体间是否豁免物理碰撞）参数。
- **接触约束 (`ContactConstraint`)**: 引擎隐式创建的约束对象。用于弹开或抵住互相接触碰撞的刚体，带有 Warm-starting (暖启动系统，可以复用上一帧冲量结果加快收敛从而让堆叠箱子变得更稳定)。
- **旋转副 (`RevoluteJoint`)**: 利用约束将两个点死死钉在一起（例如用于单摆或者轮轴）。
- **平移副 (`PrismaticJoint`)**: 类似活塞或者滑轨，使约束件只能沿着指定的相对轴线进行平动。
- **鼠标交互接头 (`MouseJoint`)**: 基于弹簧阻尼振子公式通过光标鼠标拖动刚体。

## 引擎升级演进建议

1. **增加连续碰撞检测 CCD (Continuous Collision Detection)**：当前采用离散检测，由于步长有限，子弹等高速物体直接穿透一堵薄墙壁。未来可以添加 Time Of Impact (TOI) 计算扫描算法解决高速穿模。
2. **升级 Broad-phase**：将原本的 `O(N^2)` AABB 检测循环升级成更低时空复杂度的四叉树(Quad-tree) 或动态 AABB 树，以支持千人同屏级规模的碰撞检测。 
