import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { RigidBody, BodyType } from '../rigidbody';
import { Polygon } from '../shapes';
import { World } from '../world';

describe('Physics World', () => {
  it('should integrate velocities and positions correctly (Free fall)', () => {
    const world = new World(new Vector2(0, -10)); // 重力向下 10
    
    const body = new RigidBody(BodyType.Dynamic, new Vector2(0, 100));
    body.setMass(1);
    const shape = Polygon.createBox(1, 1);
    
    world.addBody(body, shape);

    // 模拟 1 秒 (60 帧)
    const dt = 1 / 60;
    for (let i = 0; i < 60; i++) {
      world.step(dt);
    }

    // v = v0 + a*t = 0 + (-10) * 1 = -10
    expect(body.velocity.y).toBeCloseTo(-10);
    
    // p = p0 + v0*t + 0.5*a*t^2 = 100 + 0 - 5 = 95
    // 注意：由于我们使用的是半隐式欧拉积分 (p = p + v*dt)，
    // 它在离散时间下的结果会略微偏离解析解，这是正常的。
    // 1 帧后的速度是 -10/60，位置是 100 - 10/3600
    // 60 帧后的位置大约是 94.91
    expect(body.transform.position.y).toBeLessThan(96);
    expect(body.transform.position.y).toBeGreaterThan(94);
  });

  it('should handle collision and bouncing', () => {
    const world = new World(new Vector2(0, -10));
    
    // 地面 (Static)
    const ground = new RigidBody(BodyType.Static, new Vector2(0, 0));
    const groundShape = Polygon.createBox(100, 10); // 宽 100，高 10，顶部在 y=5
    world.addBody(ground, groundShape);

    // 掉落的箱子 (Dynamic)
    const box = new RigidBody(BodyType.Dynamic, new Vector2(0, 20)); // 底部在 y=15
    box.setMass(1);
    box.setInertia(1);
    const boxShape = Polygon.createBox(10, 10);
    world.addBody(box, boxShape);

    const dt = 1 / 60;
    
    let bounced = false;
    for (let i = 0; i < 120; i++) {
      const prevVel = box.velocity.y;
      world.step(dt);
      // 如果速度从负变正，说明发生了反弹
      if (prevVel < 0 && box.velocity.y > 0) {
        bounced = true;
        break;
      }
    }

    expect(bounced).toBe(true);
    expect(box.transform.position.y).toBeGreaterThan(9.8);
  });
});
