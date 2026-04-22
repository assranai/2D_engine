import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { RigidBody, BodyType } from '../rigidbody';
import { ContactConstraint, RevoluteJoint, Solver } from '../solver';

describe('Constraint Solver', () => {
  it('should resolve ContactConstraint (Bouncing)', () => {
    const bodyA = new RigidBody(BodyType.Static, new Vector2(0, 0)); // 地面
    const bodyB = new RigidBody(BodyType.Dynamic, new Vector2(0, 10)); // 掉落的箱子
    bodyB.setMass(1);
    bodyB.velocity = new Vector2(0, -10); // 以 10m/s 的速度砸向地面

    // 假设发生碰撞，接触点在 (0, 0)，法线向上 (0, 1)
    const contact = new ContactConstraint(
      bodyA, bodyB,
      new Vector2(0, 0), // contactPoint
      new Vector2(0, 1), // normal
      0.1,               // penetration
      1.0,               // restitution (完全弹性碰撞)
      0.0                // friction
    );

    const solver = new Solver();
    solver.addConstraint(contact);

    // 求解 1 帧 (dt = 1/60)
    solver.solve(1 / 60, 10);

    // 完全弹性碰撞，速度应该反转 (接近 10)
    expect(bodyB.velocity.y).toBeGreaterThan(9);
  });

  it('should resolve RevoluteJoint (Pendulum)', () => {
    const bodyA = new RigidBody(BodyType.Static, new Vector2(0, 10)); // 天花板
    const bodyB = new RigidBody(BodyType.Dynamic, new Vector2(10, 10)); // 摆锤
    bodyB.setMass(1);
    bodyB.setInertia(1); // 必须设置惯量，否则无法产生角速度
    
    // 给摆锤一个向下的初始速度
    bodyB.velocity = new Vector2(0, -10);

    // 在 (0, 10) 处建立旋转副
    // A 的局部锚点是 (0, 0)
    // B 的局部锚点是 (-10, 0)
    const joint = new RevoluteJoint(bodyA, bodyB, new Vector2(0, 0), new Vector2(-10, 0));

    const solver = new Solver();
    solver.addConstraint(joint);

    solver.solve(1 / 60, 10);

    // 由于被铰链拉住，向下的速度会转化为绕 A 点的角速度，同时线速度方向会发生改变
    // 铰链会施加一个向上的冲量抵消部分向下速度
    expect(bodyB.velocity.y).toBeGreaterThan(-10);
    // 摆锤会产生角速度
    expect(bodyB.angularVelocity).not.toBe(0);
  });
});
