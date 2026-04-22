import { Vector2 } from './math2d';
import { Transform } from './transform';

export enum BodyType {
  Static,    // 静态物体（质量无限大，不受力影响，如地面）
  Kinematic, // 运动学物体（不受力影响，但可手动设置速度，如移动平台）
  Dynamic    // 动力学物体（受力、碰撞影响）
}

export class RigidBody {
  private static nextId = 0;
  public readonly id: number;

  public type: BodyType;
  public transform: Transform;

  // 动力学状态
  public velocity: Vector2 = new Vector2();
  public angularVelocity: number = 0;

  // 质量属性
  public mass: number = 0;
  public invMass: number = 0;
  public inertia: number = 0;
  public invInertia: number = 0;

  // 材质属性
  public restitution: number = 0.2;
  public friction: number = 0.5;

  // 累积的力与力矩
  public force: Vector2 = new Vector2();
  public torque: number = 0;

  constructor(type: BodyType, position: Vector2 = new Vector2(), rotation: number = 0) {
    this.id = RigidBody.nextId++;
    this.type = type;
    this.transform = new Transform(position, rotation);
  }

  /**
   * 设置质量并自动计算逆质量
   * 对于 Static 和 Kinematic 物体，强制逆质量为 0
   */
  setMass(mass: number): void {
    if (this.type === BodyType.Static || this.type === BodyType.Kinematic) {
      this.mass = 0;
      this.invMass = 0;
      return;
    }
    this.mass = mass;
    this.invMass = mass > 0 ? 1.0 / mass : 0;
  }

  /**
   * 设置转动惯量并自动计算逆惯量
   * 对于 Static 和 Kinematic 物体，强制逆惯量为 0
   */
  setInertia(inertia: number): void {
    if (this.type === BodyType.Static || this.type === BodyType.Kinematic) {
      this.inertia = 0;
      this.invInertia = 0;
      return;
    }
    this.inertia = inertia;
    this.invInertia = inertia > 0 ? 1.0 / inertia : 0;
  }

  /** 施加中心力 */
  addForce(f: Vector2): void {
    if (this.type !== BodyType.Dynamic) return;
    this.force = this.force.add(f);
  }

  /** 施加纯力矩 */
  addTorque(t: number): void {
    if (this.type !== BodyType.Dynamic) return;
    this.torque += t;
  }

  /**
   * 在世界坐标的指定点施加力
   * 这会同时产生线性的力和角向的力矩
   */
  addForceAtPoint(f: Vector2, worldPoint: Vector2): void {
    if (this.type !== BodyType.Dynamic) return;
    this.addForce(f);
    
    // 计算从质心指向受力点的向量 r
    const r = worldPoint.sub(this.transform.position);
    // 力矩 tau = r x F
    this.addTorque(r.cross(f));
  }

  /** 积分前清空累积的力与力矩 */
  clearForces(): void {
    this.force = new Vector2(0, 0);
    this.torque = 0;
  }

  /**
   * 约束求解器专用：直接施加瞬时速度冲量
   * @param impulse 冲量向量 (世界坐标)
   * @param r 质心到受力点的向量 (世界坐标)
   */
  applyVelocityImpulse(impulse: Vector2, r: Vector2): void {
    if (this.type !== BodyType.Dynamic) return;
    this.velocity = this.velocity.add(impulse.mul(this.invMass));
    this.angularVelocity += this.invInertia * r.cross(impulse);
  }
}
