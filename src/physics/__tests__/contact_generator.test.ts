import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { Transform } from '../transform';
import { Circle, Polygon } from '../shapes';
import { CollisionDetector } from '../collision';

describe('Contact Generation', () => {
  it('should generate 1 contact point for Circle vs Circle', () => {
    const circleA = new Circle(5);
    const transformA = new Transform(new Vector2(0, 0));
    
    const circleB = new Circle(5);
    const transformB = new Transform(new Vector2(8, 0)); // 相交深度 2

    const manifold = CollisionDetector.detectCollision(circleA, transformA, circleB, transformB);
    
    expect(manifold.isColliding).toBe(true);
    expect(manifold.contacts.length).toBe(1);
    // 接触点应该在重叠区域的中点，即 A 的中心向法线方向移动 (radiusA - depth/2)
    // radiusA = 5, depth = 2, 移动距离 = 5 - 1 = 4
    expect(manifold.contacts[0].x).toBeCloseTo(4);
    expect(manifold.contacts[0].y).toBeCloseTo(0);
  });

  it('should generate 2 contact points for Box vs Box (Face to Face)', () => {
    const boxA = Polygon.createBox(10, 10);
    const transformA = new Transform(new Vector2(0, 0));
    
    const boxB = Polygon.createBox(10, 10);
    const transformB = new Transform(new Vector2(8, 0)); // A的右边缘在 x=5，B的左边缘在 x=3

    const manifold = CollisionDetector.detectCollision(boxA, transformA, boxB, transformB);
    
    expect(manifold.isColliding).toBe(true);
    // 面贴面碰撞，应该产生 2 个接触点
    expect(manifold.contacts.length).toBe(2);
    
    // 接触点应该在重叠区域的边缘，y 坐标应该是 5 和 -5
    // x 坐标取决于哪条边被选为入射边。
    // 假设 B 的左边缘是入射边，那么接触点的 x 应该是 3
    const yValues = manifold.contacts.map(c => c.y).sort((a, b) => a - b);
    expect(yValues[0]).toBeCloseTo(-5);
    expect(yValues[1]).toBeCloseTo(5);
  });

  it('should generate 1 contact point for Box vs Box (Vertex to Face)', () => {
    const boxA = Polygon.createBox(10, 10);
    const transformA = new Transform(new Vector2(0, 0));
    
    const boxB = Polygon.createBox(10, 10);
    // B 旋转 45 度，顶点刺入 A 的顶部
    const transformB = new Transform(new Vector2(0, 10), Math.PI / 4);

    const manifold = CollisionDetector.detectCollision(boxA, transformA, boxB, transformB);
    
    expect(manifold.isColliding).toBe(true);
    // 顶点撞击平面，应该产生 1 个接触点
    expect(manifold.contacts.length).toBe(1);
    
    // 接触点应该在 x=0 附近
    expect(manifold.contacts[0].x).toBeCloseTo(0);
  });
});
