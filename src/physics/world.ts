import { Vector2 } from './math2d';
import { RigidBody, BodyType } from './rigidbody';
import { Constraint, ContactConstraint, Solver } from './solver';
import { CollisionDetector } from './collision';
import { Shape } from './shapes';
import { PhysicsConfig, createPhysicsConfig, DEFAULT_PHYSICS_CONFIG } from './config';

/**
 * 物理世界：管理所有刚体、约束，并驱动物理主循环
 */
export class World {
  public bodies: RigidBody[] = [];
  public joints: Constraint[] = [];
  public gravity: Vector2;
  public solver: Solver;

  // 物理配置
  private _config: PhysicsConfig;

  // 形状映射表 (在实际工程中，Shape 通常挂载在 Collider 组件上，这里为了简化直接映射)
  public bodyShapes: Map<RigidBody, Shape> = new Map();

  // 缓存上一帧的接触约束，用于 Warm Starting
  private previousContacts: Map<string, ContactConstraint> = new Map();

  /**
   * 构造物理世界
   * @param config 可以是:
   *   - PhysicsConfig 对象 (新 API)
   *   - Partial<PhysicsConfig> 对象
   *   - Vector2 (旧 API 兼容: 重力向量) - 已废弃，请使用配置对象
   */
  constructor(config: PhysicsConfig | Partial<PhysicsConfig> | Vector2 = DEFAULT_PHYSICS_CONFIG) {
    // 向后兼容: 检测旧 API (Vector2 传入)
    if (config instanceof Vector2) {
      console.warn('[World] 警告: 使用 Vector2 构造 World 已废弃，请使用 PhysicsConfig');
      this._config = createPhysicsConfig({ gravity: config as Vector2 });
    } else {
      this._config = createPhysicsConfig(config as PhysicsConfig);
    }
    this.gravity = this._config.gravity;
    this.solver = new Solver(this._config);
  }

  /** 获取当前物理配置 (只读) */
  get config(): Readonly<PhysicsConfig> {
    return this._config;
  }

  /** 动态更新配置 */
  setConfig(partial: Partial<PhysicsConfig>): void {
    this._config = createPhysicsConfig({
      ...this._config,
      ...partial,
    });
    this.gravity = this._config.gravity;
    this.solver.updateConfig(this._config);
  }

  /** 设置重力 (便捷方法, 已废弃，请使用 setConfig) */
  setGravity(x: number, y: number): void {
    this.setConfig({ gravity: new Vector2(x, y) });
  }

  addBody(body: RigidBody, shape: Shape): void {
    this.bodies.push(body);
    this.bodyShapes.set(body, shape);
  }

  addJoint(joint: Constraint): void {
    this.joints.push(joint);
  }

  removeJoint(joint: Constraint): void {
    const index = this.joints.indexOf(joint);
    if (index !== -1) {
      this.joints.splice(index, 1);
    }
  }

  /**
   * 物理引擎主循环
   * @param dt 时间步长 (例如 1/60 秒)
   * @param iterations 求解器迭代次数 (已配置，可选覆盖)
   */
  step(dt: number, iterations?: number): void {
    // 使用配置的迭代次数，或使用参数覆盖
    const velIters = iterations ?? this._config.velocityIterations;
    const posIters = iterations ?? this._config.positionIterations;
    // 1. 积分速度 (Integrate Velocities)
    // v = v + (F/m + g) * dt
    this.integrateVelocities(dt);

    // 2. 碰撞检测 (Collision Detection)
    // O(N^2) 宽相检测 (Broadphase) - 这里为了简化直接双重循环
    this.solver.clear();
    
    // 重新添加用户定义的 Joints
    for (const joint of this.joints) {
      this.solver.addConstraint(joint);
    }

    const newContacts: Map<string, ContactConstraint> = new Map();

    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        const bodyA = this.bodies[i];
        const bodyB = this.bodies[j];

        // 两个静态/运动学物体之间不需要碰撞检测
        if (bodyA.type !== BodyType.Dynamic && bodyB.type !== BodyType.Dynamic) {
          continue;
        }

        // 检查是否由关节连接且不应碰撞
        let connected = false;
        for (const joint of this.joints) {
          if (!joint.collideConnected && 
              ((joint.bodyA === bodyA && joint.bodyB === bodyB) || 
               (joint.bodyA === bodyB && joint.bodyB === bodyA))) {
            connected = true;
            break;
          }
        }
        if (connected) continue;

        const shapeA = this.bodyShapes.get(bodyA);
        const shapeB = this.bodyShapes.get(bodyB);
        if (!shapeA || !shapeB) continue;

        // Broad-phase (AABB)
        const aabbA = shapeA.computeAABB(bodyA.transform);
        const aabbB = shapeB.computeAABB(bodyB.transform);
        if (!aabbA.overlaps(aabbB)) continue;

        // 窄相检测 (GJK & EPA & Contact Generation)
        const manifold = CollisionDetector.detectCollision(
          shapeA, bodyA.transform,
          shapeB, bodyB.transform
        );

        if (manifold.isColliding) {
          // 为每个接触点生成一个 ContactConstraint
          for (const contactPoint of manifold.contacts) {
            const restitution = Math.max(bodyA.restitution, bodyB.restitution);
            const friction = Math.sqrt(bodyA.friction * bodyB.friction);
            
            const contactConstraint = new ContactConstraint(
              bodyA, bodyB,
              contactPoint,
              manifold.normal,
              manifold.depth,
              restitution,
              friction
            );

            // Warm Starting: 尝试匹配上一帧的接触点
            // 使用 bodyA, bodyB 和接触点的近似局部坐标作为 Key
            const localA = bodyA.transform.worldToLocal(contactPoint);
            const localB = bodyB.transform.worldToLocal(contactPoint);
            // 将坐标四舍五入到小数点后 1 位，允许一定的误差
            const key = `${bodyA.id}-${bodyB.id}-${localA.x.toFixed(1)}-${localA.y.toFixed(1)}-${localB.x.toFixed(1)}-${localB.y.toFixed(1)}`;
            
            const oldConstraint = this.previousContacts.get(key);
            if (oldConstraint) {
              contactConstraint.accumulatedNormalImpulse = oldConstraint.accumulatedNormalImpulse;
              contactConstraint.accumulatedTangentImpulse = oldConstraint.accumulatedTangentImpulse;
            }

            newContacts.set(key, contactConstraint);
            this.solver.addConstraint(contactConstraint);
          }
        }
      }
    }

    this.previousContacts = newContacts;

    // 3. 约束求解 (Solve Constraints)
    this.solver.solve(dt, velIters, posIters);

    // 4. 积分位置 (Integrate Positions)
    // p = p + v * dt (半隐式欧拉积分)
    this.integratePositions(dt);

    // 5. 清空受力 (Clear Forces)
    for (const body of this.bodies) {
      body.clearForces();
    }
  }

  private integrateVelocities(dt: number): void {
    for (const body of this.bodies) {
      if (body.type !== BodyType.Dynamic) continue;

      // 施加重力
      body.velocity = body.velocity.add(this.gravity.mul(dt));

      // 施加外部力
      body.velocity = body.velocity.add(body.force.mul(body.invMass * dt));
      body.angularVelocity += body.torque * body.invInertia * dt;
    }
  }

  private integratePositions(dt: number): void {
    for (const body of this.bodies) {
      if (body.type === BodyType.Static) continue;

      // 更新位置
      body.transform.position = body.transform.position.add(body.velocity.mul(dt));
      
      // 更新旋转角度
      body.transform.setRotation(body.transform.rotation + body.angularVelocity * dt);
    }
  }
}
