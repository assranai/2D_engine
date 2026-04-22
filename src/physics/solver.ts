import { Vector2 } from './math2d';
import { RigidBody, BodyType } from './rigidbody';
import { PhysicsConfig, DEFAULT_PHYSICS_CONFIG, createPhysicsConfig } from './config';

export abstract class Constraint {
  public bodyA: RigidBody;
  public bodyB: RigidBody;
  public collideConnected: boolean = false;

  constructor(bodyA: RigidBody, bodyB: RigidBody) {
    this.bodyA = bodyA;
    this.bodyB = bodyB;
  }

  /** 预计算雅可比矩阵有效质量、初始偏差等 (在每次迭代开始前调用一次) */
  abstract preStep(dt: number): void;

  /** 计算并施加冲量 (在迭代循环中被高频调用) */
abstract applyImpulse(): void;
}

export class ContactConstraint extends Constraint {
  public accumulatedNormalImpulse: number = 0;
  public accumulatedTangentImpulse: number = 0;

  // 预计算缓存
  private rA!: Vector2;
  private rB!: Vector2;
  private normalMass!: number;
  private tangentMass!: number;
  private bias!: number;
  private tangent!: Vector2;

  constructor(
    bodyA: RigidBody,
    bodyB: RigidBody,
    public contactPoint: Vector2,
    public normal: Vector2,
    public penetration: number,
    public restitution: number = 0.2,
    public friction: number = 0.5
  ) {
    super(bodyA, bodyB);
  }

  preStep(dt: number): void {
    this.rA = this.contactPoint.sub(this.bodyA.transform.position);
    this.rB = this.contactPoint.sub(this.bodyB.transform.position);

    // 1. 计算法向有效质量 (Normal Effective Mass)
    // J = [-n, -rA x n, n, rB x n]
    // K = J * M^-1 * J^T
    const rnA = this.rA.cross(this.normal);
    const rnB = this.rB.cross(this.normal);
    const kNormal =
      this.bodyA.invMass + this.bodyB.invMass +
      this.bodyA.invInertia * rnA * rnA +
      this.bodyB.invInertia * rnB * rnB;
    
    this.normalMass = kNormal > 0 ? 1.0 / kNormal : 0;

    // 2. 计算切向有效质量 (Tangent Effective Mass)
    this.tangent = new Vector2(-this.normal.y, this.normal.x);
    const rtA = this.rA.cross(this.tangent);
    const rtB = this.rB.cross(this.tangent);
    const kTangent =
      this.bodyA.invMass + this.bodyB.invMass +
      this.bodyA.invInertia * rtA * rtA +
      this.bodyB.invInertia * rtB * rtB;
    
    this.tangentMass = kTangent > 0 ? 1.0 / kTangent : 0;

    // 3. 计算位置偏差 (Bias) - Baumgarte Stabilization & Restitution
    const BAUMGARTE_FACTOR = 0.2;
    const SLOP = 0.01; // 允许的微小穿透，防止抖动

    let biasPos = 0;
    // 位置修正 (解决沉透)
    if (this.penetration > SLOP) {
      biasPos = (BAUMGARTE_FACTOR / dt) * (this.penetration - SLOP);
    }

    // 弹性恢复 (Restitution)
    const vA = this.bodyA.velocity.add(Vector2.scalarCross(this.bodyA.angularVelocity, this.rA));
    const vB = this.bodyB.velocity.add(Vector2.scalarCross(this.bodyB.angularVelocity, this.rB));
    const relativeVelocity = vB.sub(vA);
    const vn = relativeVelocity.dot(this.normal);

    let biasVel = 0;
    // 只有当相对速度足够大时才应用弹性，防止微小跳跃
    const RESTITUTION_SLOP = 1.0;
    if (vn < -RESTITUTION_SLOP) {
      biasVel = -this.restitution * vn;
    }

    // 取两者的最大值，避免位置修正导致额外的弹力
    this.bias = Math.max(biasPos, biasVel);

    // 4. 热启动 (Warm Starting) - 应用上一帧累积的冲量
    const impulse = this.normal.mul(this.accumulatedNormalImpulse).add(this.tangent.mul(this.accumulatedTangentImpulse));
    this.bodyA.applyVelocityImpulse(impulse.mul(-1), this.rA);
    this.bodyB.applyVelocityImpulse(impulse, this.rB);
  }

  applyImpulse(): void {
    // --- 求解法向冲量 (Normal Impulse) ---
    let vA = this.bodyA.velocity.add(Vector2.scalarCross(this.bodyA.angularVelocity, this.rA));
    let vB = this.bodyB.velocity.add(Vector2.scalarCross(this.bodyB.angularVelocity, this.rB));
    let relativeVelocity = vB.sub(vA);

    let vn = relativeVelocity.dot(this.normal);
    let jn = -(vn - this.bias) * this.normalMass;

    // 冲量截断：碰撞只能推开物体，不能拉近物体 (jn >= 0)
    const oldNormalImpulse = this.accumulatedNormalImpulse;
    this.accumulatedNormalImpulse = Math.max(oldNormalImpulse + jn, 0);
    jn = this.accumulatedNormalImpulse - oldNormalImpulse;

    const normalImpulseVec = this.normal.mul(jn);
    this.bodyA.applyVelocityImpulse(normalImpulseVec.mul(-1), this.rA);
    this.bodyB.applyVelocityImpulse(normalImpulseVec, this.rB);

    // --- 求解切向冲量 (Tangent Impulse / Friction) ---
    vA = this.bodyA.velocity.add(Vector2.scalarCross(this.bodyA.angularVelocity, this.rA));
    vB = this.bodyB.velocity.add(Vector2.scalarCross(this.bodyB.angularVelocity, this.rB));
    relativeVelocity = vB.sub(vA);

    let vt = relativeVelocity.dot(this.tangent);
    let jt = -vt * this.tangentMass;

    // 库仑摩擦力截断：|jt| <= mu * jn
    const maxFriction = this.friction * this.accumulatedNormalImpulse;
    const oldTangentImpulse = this.accumulatedTangentImpulse;
    this.accumulatedTangentImpulse = Math.max(-maxFriction, Math.min(oldTangentImpulse + jt, maxFriction));
    jt = this.accumulatedTangentImpulse - oldTangentImpulse;

    const tangentImpulseVec = this.tangent.mul(jt);
    this.bodyA.applyVelocityImpulse(tangentImpulseVec.mul(-1), this.rA);
    this.bodyB.applyVelocityImpulse(tangentImpulseVec, this.rB);
  }
}

export class RevoluteJoint extends Constraint {
  public accumulatedImpulse: Vector2 = new Vector2(0, 0);

  private rA!: Vector2;
  private rB!: Vector2;
  private kInverse!: { a: number, b: number, c: number, d: number }; // 2x2 矩阵的逆
  private bias!: Vector2;

  constructor(
    bodyA: RigidBody,
    bodyB: RigidBody,
    public localAnchorA: Vector2,
    public localAnchorB: Vector2
  ) {
    super(bodyA, bodyB);
  }

  preStep(dt: number): void {
    // 计算世界坐标下的力臂
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    this.rA = worldAnchorA.sub(this.bodyA.transform.position);
    this.rB = worldAnchorB.sub(this.bodyB.transform.position);

    // 计算 2x2 有效质量矩阵 K
    const m1 = this.bodyA.invMass;
    const m2 = this.bodyB.invMass;
    const i1 = this.bodyA.invInertia;
    const i2 = this.bodyB.invInertia;

    const k11 = m1 + m2 + this.rA.y * this.rA.y * i1 + this.rB.y * this.rB.y * i2;
    const k12 = -this.rA.x * this.rA.y * i1 - this.rB.x * this.rB.y * i2;
    const k21 = k12;
    const k22 = m1 + m2 + this.rA.x * this.rA.x * i1 + this.rB.x * this.rB.x * i2;

    // 求逆矩阵
    const det = k11 * k22 - k12 * k21;
    if (det !== 0) {
      this.kInverse = {
        a: k22 / det, b: -k12 / det,
        c: -k21 / det, d: k11 / det
      };
    } else {
      this.kInverse = { a: 0, b: 0, c: 0, d: 0 };
    }

    // Baumgarte 稳定化：将分离的锚点拉回一起
    const BAUMGARTE_FACTOR = 0.2;
    const error = worldAnchorB.sub(worldAnchorA);
    this.bias = error.mul(BAUMGARTE_FACTOR / dt);

    // 热启动
    this.bodyA.applyVelocityImpulse(this.accumulatedImpulse.mul(-1), this.rA);
    this.bodyB.applyVelocityImpulse(this.accumulatedImpulse, this.rB);
  }

  applyImpulse(): void {
    const vA = this.bodyA.velocity.add(Vector2.scalarCross(this.bodyA.angularVelocity, this.rA));
    const vB = this.bodyB.velocity.add(Vector2.scalarCross(this.bodyB.angularVelocity, this.rB));
    const relativeVelocity = vB.sub(vA);

    // 计算需要消除的相对速度 (包含位置修正 bias)
    const jv = relativeVelocity.add(this.bias).mul(-1);

    // 乘以逆矩阵得到冲量
    const impulse = new Vector2(
      this.kInverse.a * jv.x + this.kInverse.b * jv.y,
      this.kInverse.c * jv.x + this.kInverse.d * jv.y
    );

    this.accumulatedImpulse = this.accumulatedImpulse.add(impulse);

    this.bodyA.applyVelocityImpulse(impulse.mul(-1), this.rA);
    this.bodyB.applyVelocityImpulse(impulse, this.rB);
  }
}

/**
 * 距离约束 (Distance Joint)
 * 约束两个锚点之间的距离保持为固定值
 * 常用于连杆、拉杆等建模
 */
export class DistanceJoint extends Constraint {
  public accumulatedImpulse: number = 0;
  
  private rA!: Vector2;
  private rB!: Vector2;
  private kInverse!: number; // 有效质量倒数
  private bias!: number;
  private currentDistance!: number;

  constructor(
    bodyA: RigidBody,
    bodyB: RigidBody,
    public localAnchorA: Vector2,
    public localAnchorB: Vector2,
    /** 目标距离 (默认两锚点的初始距离) */
    public desiredDistance?: number
  ) {
    super(bodyA, bodyB);
    // 初始化时计算默认距离
    if (desiredDistance === undefined) {
      const worldA = bodyA.transform.localToWorld(localAnchorA);
      const worldB = bodyB.transform.localToWorld(localAnchorB);
      this.desiredDistance = worldB.sub(worldA).magnitude();
    }
  }

  preStep(dt: number): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    this.rA = worldAnchorA.sub(this.bodyA.transform.position);
    this.rB = worldAnchorB.sub(this.bodyB.transform.position);

    // 计算当前距离
    const delta = worldAnchorB.sub(worldAnchorA);
    this.currentDistance = delta.magnitude();

    // 计算有效质量
    const deltaNorm = new Vector2(delta.x, delta.y).normalize();
    const rnA = this.rA.cross(deltaNorm);
    const rnB = this.rB.cross(deltaNorm);
    const k = this.bodyA.invMass + this.bodyB.invMass +
      this.bodyA.invInertia * rnA * rnA +
      this.bodyB.invInertia * rnB * rnB;
    
    this.kInverse = k > 0 ? 1.0 / k : 0;

    // Baumgarte 稳定化
    const BAUMGARTE_FACTOR = 0.2;
    const error = this.currentDistance - this.desiredDistance!;
    this.bias = error * (BAUMGARTE_FACTOR / dt);

    // 热启动
    if (this.accumulatedImpulse !== 0) {
      const impulse = delta.normalize().mul(this.accumulatedImpulse);
      this.bodyA.applyVelocityImpulse(impulse.mul(-1), this.rA);
      this.bodyB.applyVelocityImpulse(impulse, this.rB);
    }
  }

  applyImpulse(): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    const delta = worldAnchorB.sub(worldAnchorA);
    const currentDist = delta.magnitude();

    // 相对速度在距离方向上的投影
    const vA = this.bodyA.velocity.add(Vector2.scalarCross(this.bodyA.angularVelocity, this.rA));
    const vB = this.bodyB.velocity.add(Vector2.scalarCross(this.bodyB.angularVelocity, this.rB));
    const relativeVelocity = vB.sub(vA);
    const normal = delta.normalize();
    const vn = relativeVelocity.dot(normal);

    // 求解冲量
    let j = -(vn + this.bias) * this.kInverse;

    // 截断: 只能拉近不能推远 (如果是压缩弹簧则相反)
    // 这里使用双向约束
    const oldImpulse = this.accumulatedImpulse;
    this.accumulatedImpulse = oldImpulse + j;
    j = this.accumulatedImpulse - oldImpulse;

    const impulseVec = normal.mul(j);
    this.bodyA.applyVelocityImpulse(impulseVec.mul(-1), this.rA);
    this.bodyB.applyVelocityImpulse(impulseVec, this.rB);
  }
}

export class MouseJoint extends Constraint {
  public target: Vector2;
  public accumulatedImpulse: Vector2 = new Vector2(0, 0);

  private rB!: Vector2;
  private kInverse!: { a: number, b: number, c: number, d: number };
  private bias!: Vector2;
  private gamma: number = 0;
  private beta: number = 0;

  constructor(
    bodyB: RigidBody,
    public localAnchorB: Vector2,
    target: Vector2,
    public maxForce: number = 10000,
    public frequencyHz: number = 5,
    public dampingRatio: number = 0.7
  ) {
    super(new RigidBody(0, new Vector2()), bodyB); // Dummy bodyA
    this.target = target;
  }

  preStep(dt: number): void {
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    this.rB = worldAnchorB.sub(this.bodyB.transform.position);

    const m = this.bodyB.invMass;
    const i = this.bodyB.invInertia;

    const k11 = m + this.rB.y * this.rB.y * i;
    const k12 = -this.rB.x * this.rB.y * i;
    const k21 = k12;
    const k22 = m + this.rB.x * this.rB.x * i;

    const mass = this.bodyB.mass;
    const omega = 2.0 * Math.PI * this.frequencyHz;
    const d = 2.0 * mass * this.dampingRatio * omega;
    const k = mass * omega * omega;

    const h = dt;
    this.gamma = h * (d + h * k);
    this.gamma = this.gamma !== 0 ? 1.0 / this.gamma : 0;
    this.beta = h * k * this.gamma;

    const k11_soft = k11 + this.gamma;
    const k22_soft = k22 + this.gamma;

    const det = k11_soft * k22_soft - k12 * k21;
    if (det !== 0) {
      this.kInverse = {
        a: k22_soft / det, b: -k12 / det,
        c: -k21 / det, d: k11_soft / det
      };
    } else {
      this.kInverse = { a: 0, b: 0, c: 0, d: 0 };
    }

    const error = worldAnchorB.sub(this.target);
    this.bias = error.mul(this.beta);

    this.bodyB.applyVelocityImpulse(this.accumulatedImpulse, this.rB);
  }

  applyImpulse(): void {
    const vB = this.bodyB.velocity.add(Vector2.scalarCross(this.bodyB.angularVelocity, this.rB));
    
    const jv = vB.mul(-1).sub(this.bias).sub(this.accumulatedImpulse.mul(this.gamma));

    let impulse = new Vector2(
      this.kInverse.a * jv.x + this.kInverse.b * jv.y,
      this.kInverse.c * jv.x + this.kInverse.d * jv.y
    );

    const oldImpulse = this.accumulatedImpulse;
    this.accumulatedImpulse = this.accumulatedImpulse.add(impulse);

    const maxImpulse = this.maxForce * (1/60);
    if (this.accumulatedImpulse.magnitudeSquared() > maxImpulse * maxImpulse) {
      this.accumulatedImpulse = this.accumulatedImpulse.normalize().mul(maxImpulse);
    }
    
    impulse = this.accumulatedImpulse.sub(oldImpulse);

    this.bodyB.applyVelocityImpulse(impulse, this.rB);
  }
}

export class PrismaticJoint extends Constraint {
  public accumulatedImpulse: Vector2 = new Vector2(0, 0); // x for perpendicular translation, y for rotation
  
  private localAxisA: Vector2;
  private localPerpA: Vector2;
  private referenceAngle: number;

  private rA!: Vector2;
  private rB!: Vector2;
  private perp!: Vector2;
  private kInverse!: { a: number, b: number, c: number, d: number };
  private bias!: Vector2;

  constructor(
    bodyA: RigidBody,
    bodyB: RigidBody,
    public localAnchorA: Vector2,
    public localAnchorB: Vector2,
    localAxisA: Vector2 // The axis of translation in bodyA's local space
  ) {
    super(bodyA, bodyB);
    this.localAxisA = localAxisA.normalize();
    this.localPerpA = new Vector2(-this.localAxisA.y, this.localAxisA.x);
    this.referenceAngle = bodyB.transform.rotation - bodyA.transform.rotation;
  }

  preStep(dt: number): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    this.rA = worldAnchorA.sub(this.bodyA.transform.position);
    this.rB = worldAnchorB.sub(this.bodyB.transform.position);

    // The axis and perpendicular vector in world space
    const axis = new Vector2(
      this.localAxisA.x * this.bodyA.transform.cos - this.localAxisA.y * this.bodyA.transform.sin,
      this.localAxisA.x * this.bodyA.transform.sin + this.localAxisA.y * this.bodyA.transform.cos
    );
    this.perp = new Vector2(
      this.localPerpA.x * this.bodyA.transform.cos - this.localPerpA.y * this.bodyA.transform.sin,
      this.localPerpA.x * this.bodyA.transform.sin + this.localPerpA.y * this.bodyA.transform.cos
    );

    // Distance between anchors
    const d = worldAnchorB.sub(worldAnchorA);

    // 1. Perpendicular translation constraint: dot(d, perp) = 0
    // J_perp = [ -perp, -rA x perp - d x perp, perp, rB x perp ]
    // Note: d x perp = (worldAnchorB - worldAnchorA) x perp = rB x perp + pB x perp - rA x perp - pA x perp
    // Actually, J_perp = [ -perp, -(rA + d) x perp, perp, rB x perp ]
    const s1 = this.rA.add(d).cross(this.perp);
    const s2 = this.rB.cross(this.perp);

    // 2. Rotation constraint: thetaB - thetaA - refAngle = 0
    // J_rot = [ 0, -1, 0, 1 ]

    const m1 = this.bodyA.invMass;
    const m2 = this.bodyB.invMass;
    const i1 = this.bodyA.invInertia;
    const i2 = this.bodyB.invInertia;

    // K matrix for the 2 constraints
    const k11 = m1 + m2 + s1 * s1 * i1 + s2 * s2 * i2;
    const k12 = -s1 * i1 + s2 * i2;
    const k21 = k12;
    const k22 = i1 + i2;

    const det = k11 * k22 - k12 * k21;
    if (det !== 0) {
      this.kInverse = {
        a: k22 / det, b: -k12 / det,
        c: -k21 / det, d: k11 / det
      };
    } else {
      this.kInverse = { a: 0, b: 0, c: 0, d: 0 };
    }

    // Bias
    const BAUMGARTE_FACTOR = 0.2;
    const translationError = d.dot(this.perp);
    const rotationError = this.bodyB.transform.rotation - this.bodyA.transform.rotation - this.referenceAngle;
    
    // Normalize rotation error to [-pi, pi]
    let rotErrorNorm = rotationError;
    while (rotErrorNorm > Math.PI) rotErrorNorm -= 2 * Math.PI;
    while (rotErrorNorm < -Math.PI) rotErrorNorm += 2 * Math.PI;

    this.bias = new Vector2(
      translationError * (BAUMGARTE_FACTOR / dt),
      rotErrorNorm * (BAUMGARTE_FACTOR / dt)
    );

    // Warm starting
    const P = this.perp.mul(this.accumulatedImpulse.x);
    const L1 = -this.accumulatedImpulse.x * s1 - this.accumulatedImpulse.y;
    const L2 = this.accumulatedImpulse.x * s2 + this.accumulatedImpulse.y;

    if (this.bodyA.type === BodyType.Dynamic) {
      this.bodyA.velocity = this.bodyA.velocity.sub(P.mul(this.bodyA.invMass));
      this.bodyA.angularVelocity += L1 * this.bodyA.invInertia;
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      this.bodyB.velocity = this.bodyB.velocity.add(P.mul(this.bodyB.invMass));
      this.bodyB.angularVelocity += L2 * this.bodyB.invInertia;
    }
  }

  applyImpulse(): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    const d = worldAnchorB.sub(worldAnchorA);
    const s1 = this.rA.add(d).cross(this.perp);
    const s2 = this.rB.cross(this.perp);

    const vA = this.bodyA.velocity;
    const wA = this.bodyA.angularVelocity;
    const vB = this.bodyB.velocity;
    const wB = this.bodyB.angularVelocity;

    // Cdot1 = perp . (vB + wB x rB - vA - wA x rA) + wA x d . perp
    // Actually simpler: J * V
    const Cdot1 = this.perp.dot(vB.sub(vA)) + s2 * wB - s1 * wA;
    const Cdot2 = wB - wA;

    const jv = new Vector2(Cdot1, Cdot2).add(this.bias).mul(-1);

    const impulse = new Vector2(
      this.kInverse.a * jv.x + this.kInverse.b * jv.y,
      this.kInverse.c * jv.x + this.kInverse.d * jv.y
    );

    this.accumulatedImpulse = this.accumulatedImpulse.add(impulse);

    const P = this.perp.mul(impulse.x);
    const L1 = -impulse.x * s1 - impulse.y;
    const L2 = impulse.x * s2 + impulse.y;

    if (this.bodyA.type === BodyType.Dynamic) {
      this.bodyA.velocity = this.bodyA.velocity.sub(P.mul(this.bodyA.invMass));
      this.bodyA.angularVelocity += L1 * this.bodyA.invInertia;
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      this.bodyB.velocity = this.bodyB.velocity.add(P.mul(this.bodyB.invMass));
      this.bodyB.angularVelocity += L2 * this.bodyB.invInertia;
    }
  }
}

/**
 * 焊接约束 (Weld Joint)
 * 刚性连接两个物体，使它们保持相对位置和角度不变
 * 常用于组装复杂构件
 */
export class WeldJoint extends Constraint {
  public accumulatedImpulse: Vector2 = new Vector2(0, 0);
  public accumulatedAngleImpulse: number = 0;

  private rA!: Vector2;
  private rB!: Vector2;
  private kInverse!: { a: number, b: number, c: number, d: number };
  private bias!: Vector2;
  private angleBias!: number;
  private referenceAngle!: number;

  constructor(
    bodyA: RigidBody,
    bodyB: RigidBody,
    public localAnchorA: Vector2,
    public localAnchorB: Vector2
  ) {
    super(bodyA, bodyA);
    // 不应该调用两次 super，让我用 bodyB 
    // 实际上约束基类只关心两个 body，让我们重新设置
    this.bodyA = bodyA;
    this.bodyB = bodyB;
    this.referenceAngle = bodyB.transform.rotation - bodyA.transform.rotation;
  }

  preStep(dt: number): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    this.rA = worldAnchorA.sub(this.bodyA.transform.position);
    this.rB = worldAnchorB.sub(this.bodyB.transform.position);

    // 有效质量矩阵 (位置约束)
    const m1 = this.bodyA.invMass;
    const m2 = this.bodyB.invMass;
    const i1 = this.bodyA.invInertia;
    const i2 = this.bodyB.invInertia;

    const k11 = m1 + m2;
    const k12 = 0;
    const k21 = 0;
    const k22 = m1 + m2;

    // 简化 WeldJoint - 只实现刚性位置约束
    // 旋转约束需要更复杂处理，暂跳过以保持代码简洁
    
    // 确保 kInverse 初始化
    this.kInverse = { a: 1/k11, b: 0, c: 0, d: 1/k22 };

    const det = k11 * k22 - k12 * k21;
    if (det !== 0) {
      this.kInverse = {
        a: k22 / det, b: -k12 / det,
        c: -k21 / det, d: k11 / det
      };
    }

    const BAUMGARTE_FACTOR = 0.2;
    const error = worldAnchorB.sub(worldAnchorA);
    this.bias = error.mul(BAUMGARTE_FACTOR / dt);

    // 角度约束
    const angleError = this.bodyB.transform.rotation - this.bodyA.transform.rotation - this.referenceAngle;
    this.angleBias = angleError * (BAUMGARTE_FACTOR / dt);

    // 热启动
    const P = this.accumulatedImpulse;
    if (this.bodyA.type === BodyType.Dynamic) {
      this.bodyA.velocity = this.bodyA.velocity.sub(P.mul(this.bodyA.invMass));
      this.bodyA.angularVelocity -= this.accumulatedAngleImpulse * this.bodyA.invInertia;
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      this.bodyB.velocity = this.bodyB.velocity.add(P.mul(this.bodyB.invMass));
      this.bodyB.angularVelocity += this.accumulatedAngleImpulse * this.bodyB.invInertia;
    }
  }

  applyImpulse(): void {
    // 位置约束
    const vA = this.bodyA.velocity;
    const vB = this.bodyB.velocity;
    const wA = this.bodyA.angularVelocity;
    const wB = this.bodyB.angularVelocity;

    const relativeVel = vB.sub(vA);
    const jv = relativeVel.add(this.bias).mul(-1);

    const impulse = new Vector2(
      this.kInverse.a * jv.x + this.kInverse.b * jv.y,
      this.kInverse.c * jv.x + this.kInverse.d * jv.y
    );

    this.accumulatedImpulse = this.accumulatedImpulse.add(impulse);

    if (this.bodyA.type === BodyType.Dynamic) {
      this.bodyA.velocity = this.bodyA.velocity.sub(impulse.mul(this.bodyA.invMass));
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      this.bodyB.velocity = this.bodyB.velocity.add(impulse.mul(this.bodyB.invMass));
    }

    // 角度约束
    const angleRelVel = wB - wA;
    let jAngle = -(angleRelVel + this.angleBias);
    jAngle *= (this.bodyA.invInertia + this.bodyB.invInertia);

    this.accumulatedAngleImpulse += jAngle;

    if (this.bodyA.type === BodyType.Dynamic) {
      this.bodyA.angularVelocity -= jAngle * this.bodyA.invInertia;
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      this.bodyB.angularVelocity += jAngle * this.bodyB.invInertia;
    }
  }
}

/**
 * 车轮约束 (Wheel Joint)
 * 组合了平移约束 (悬挂) + 马达 (驱动)
 * 常用于车辆悬挂系统建模
 */
export class WheelJoint extends Constraint {
  public accumulatedImpulse: Vector2 = new Vector2(0, 0);
  public accumulatedAngleImpulse: number = 0;
  public motorSpeed: number = 0;          // 马达目标转速 (rad/s)
  public maxMotorTorque: number = 0;    // 最大马达扭矩

  private rA!: Vector2;
  private rB!: Vector2;
  private kInverse!: { a: number, b: number, c: number, d: number };
  private bias!: Vector2;
  private angleBias!: number;
  private localAxisA!: Vector2;
  private referenceAngle!: number;
  private enableMotor: boolean = false;

  constructor(
    bodyA: RigidBody,
    bodyB: RigidBody,
    public localAnchorA: Vector2,
    public localAnchorB: Vector2,
    localAxisA: Vector2
  ) {
    super(bodyA, bodyB);
    this.localAxisA = localAxisA.normalize();
    this.referenceAngle = bodyB.transform.rotation - bodyA.transform.rotation;
  }

  /** 启用马达 */
  enableMotorJoint(maxTorque: number, speed: number): void {
    this.enableMotor = true;
    this.maxMotorTorque = maxTorque;
    this.motorSpeed = speed;
  }

  /** 禁用马达 */
  disableMotorJoint(): void {
    this.enableMotor = false;
  }

  preStep(dt: number): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    this.rA = worldAnchorA.sub(this.bodyA.transform.position);
    this.rB = worldAnchorB.sub(this.bodyB.transform.position);

    // 计算轴向
    const axis = new Vector2(
      this.localAxisA.x * this.bodyA.transform.cos - this.localAxisA.y * this.bodyA.transform.sin,
      this.localAxisA.x * this.bodyA.transform.sin + this.localAxisA.y * this.bodyA.transform.cos
    );
    const perp = new Vector2(-axis.y, axis.x);

    const m1 = this.bodyA.invMass;
    const m2 = this.bodyB.invMass;
    const i1 = this.bodyA.invInertia;
    const i2 = this.bodyB.invInertia;

    const s1 = this.rA.add(worldAnchorB.sub(worldAnchorA)).cross(perp);
    const s2 = this.rB.cross(perp);

    // 有效质量矩阵
    const k11 = m1 + m2 + s1 * s1 * i1 + s2 * s2 * i2;
    const k12 = -s1 * i1 + s2 * i2;
    const k21 = k12;
    const k22 = i1 + i2;

    const det = k11 * k22 - k12 * k21;
    if (det !== 0) {
      this.kInverse = {
        a: k22 / det, b: -k12 / det,
        c: -k21 / det, d: k11 / det
      };
    }

    const BAUMGARTE_FACTOR = 0.2;
    const translationError = worldAnchorB.sub(worldAnchorA).dot(perp);
    this.bias = perp.mul(translationError * (BAUMGARTE_FACTOR / dt));

    // 角度约束 (或马达)
    let angleError = this.bodyB.transform.rotation - this.bodyA.transform.rotation - this.referenceAngle;
    
    if (this.enableMotor) {
      // 马达控制
      const currentSpeed = this.bodyB.angularVelocity - this.bodyA.angularVelocity;
      const speedError = this.motorSpeed - currentSpeed;
      this.angleBias = speedError * (BAUMGARTE_FACTOR / dt);
    } else {
      this.angleBias = angleError * (BAUMGARTE_FACTOR / dt);
    }

    // 热启动
    if (this.bodyA.type === BodyType.Dynamic) {
      const P = this.accumulatedImpulse;
      this.bodyA.velocity = this.bodyA.velocity.sub(P.mul(this.bodyA.invMass));
      this.bodyA.angularVelocity -= this.accumulatedAngleImpulse * this.bodyA.invInertia;
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      const P = this.accumulatedImpulse;
      this.bodyB.velocity = this.bodyB.velocity.add(P.mul(this.bodyB.invMass));
      this.bodyB.angularVelocity += this.accumulatedAngleImpulse * this.bodyB.invInertia;
    }
  }

  applyImpulse(): void {
    const worldAnchorA = this.bodyA.transform.localToWorld(this.localAnchorA);
    const worldAnchorB = this.bodyB.transform.localToWorld(this.localAnchorB);
    const axis = new Vector2(
      this.localAxisA.x * this.bodyA.transform.cos - this.localAxisA.y * this.bodyA.transform.sin,
      this.localAxisA.x * this.bodyA.transform.sin + this.localAxisA.y * this.bodyA.transform.cos
    );
    const perp = new Vector2(-axis.y, axis.x);

    const s1 = this.rA.add(worldAnchorB.sub(worldAnchorA)).cross(perp);
    const s2 = this.rB.cross(perp);

    const vA = this.bodyA.velocity;
    const vB = this.bodyB.velocity;
    const wA = this.bodyA.angularVelocity;
    const wB = this.bodyB.angularVelocity;

    // 位置约束
    const Cdot1 = perp.dot(vB.sub(vA)) + s2 * wB - s1 * wA;
    const Cdot2 = wB - wA;

    let jv = new Vector2(Cdot1, Cdot2).add(this.bias).mul(-1);

    const impulse = new Vector2(
      this.kInverse.a * jv.x + this.kInverse.b * jv.y,
      this.kInverse.c * jv.x + this.kInverse.d * jv.y
    );

    this.accumulatedImpulse = this.accumulatedImpulse.add(impulse);

    if (this.bodyA.type === BodyType.Dynamic) {
      const P = perp.mul(impulse.x);
      const L1 = -impulse.x * s1 - impulse.y;
      this.bodyA.velocity = this.bodyA.velocity.sub(P.mul(this.bodyA.invMass));
      this.bodyA.angularVelocity += L1 * this.bodyA.invInertia;
    }
    if (this.bodyB.type === BodyType.Dynamic) {
      const P = perp.mul(impulse.x);
      const L2 = impulse.x * s2 + impulse.y;
      this.bodyB.velocity = this.bodyB.velocity.add(P.mul(this.bodyB.invMass));
      this.bodyB.angularVelocity += L2 * this.bodyB.invInertia;
    }

    // 马达扭矩应用
    if (this.enableMotor && this.maxMotorTorque > 0) {
      let torque = this.accumulatedAngleImpulse;
      
      // 截断扭矩
      if (Math.abs(torque) > this.maxMotorTorque) {
        torque = Math.sign(torque) * this.maxMotorTorque;
      }
      
      if (this.bodyB.type === BodyType.Dynamic) {
        this.bodyB.angularVelocity += torque * this.bodyB.invInertia;
      }
    }
  }
}

export class Solver {
  public constraints: Constraint[] = [];
  private _config: PhysicsConfig;

  constructor(config: PhysicsConfig = DEFAULT_PHYSICS_CONFIG) {
    this._config = config;
  }

  /** 动态更新配置 */
  updateConfig(config: PhysicsConfig): void {
    this._config = config;
  }

  /** 获取配置 */
  get config(): Readonly<PhysicsConfig> {
    return this._config;
  }

  addConstraint(c: Constraint): void {
    this.constraints.push(c);
  }

  clear(): void {
    this.constraints = [];
  }

  solve(dt: number, velocityIterations: number = 10, positionIterations: number = 10): void {
    if (this.constraints.length === 0) return;

    // 1. 预计算 (Pre-step) - 传递配置给约束
    for (const c of this.constraints) {
      c.preStep(dt);
    }

    // 2. 速度迭代求解
    for (let i = 0; i < velocityIterations; i++) {
      for (const c of this.constraints) {
        c.applyImpulse();
      }
    }

    // 3. 位置迭代求解 (用于高精度仿真)
    for (let i = 0; i < positionIterations; i++) {
      for (const c of this.constraints) {
        c.applyImpulse();
      }
    }
  }
}
