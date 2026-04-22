import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { Transform } from '../transform';
import { Circle, Polygon } from '../shapes';
import { CollisionDetector } from '../collision';

describe('CollisionDetector (GJK & EPA)', () => {
  describe('Circle vs Circle', () => {
    it('should detect collision and calculate depth/normal', () => {
      const circleA = new Circle(5);
      const transformA = new Transform(new Vector2(0, 0));
      
      const circleB = new Circle(5);
      const transformB = new Transform(new Vector2(8, 0)); // 距离 8，半径和 10，应该相交深度 2

      const manifold = CollisionDetector.detectCollision(circleA, transformA, circleB, transformB);
      
      expect(manifold.isColliding).toBe(true);
      expect(manifold.depth).toBeCloseTo(2);
      // 法线应该从 A 指向 B，即 (1, 0)
      expect(manifold.normal.x).toBeCloseTo(1);
      expect(manifold.normal.y).toBeCloseTo(0);
    });

    it('should not detect collision when far apart', () => {
      const circleA = new Circle(5);
      const transformA = new Transform(new Vector2(0, 0));
      
      const circleB = new Circle(5);
      const transformB = new Transform(new Vector2(11, 0)); // 距离 11，半径和 10，不相交

      const manifold = CollisionDetector.detectCollision(circleA, transformA, circleB, transformB);
      expect(manifold.isColliding).toBe(false);
    });
  });

  describe('Box vs Box', () => {
    it('should detect collision and calculate depth/normal', () => {
      const boxA = Polygon.createBox(10, 10);
      const transformA = new Transform(new Vector2(0, 0));
      
      const boxB = Polygon.createBox(10, 10);
      const transformB = new Transform(new Vector2(8, 0)); // A的右边缘在 x=5，B的左边缘在 x=3，穿透深度 2

      const manifold = CollisionDetector.detectCollision(boxA, transformA, boxB, transformB);
      
      expect(manifold.isColliding).toBe(true);
      expect(manifold.depth).toBeCloseTo(2);
      expect(manifold.normal.x).toBeCloseTo(1);
      expect(manifold.normal.y).toBeCloseTo(0);
    });

    it('should detect collision with rotation', () => {
      const boxA = Polygon.createBox(10, 10);
      const transformA = new Transform(new Vector2(0, 0));
      
      const boxB = Polygon.createBox(10, 10);
      // B 旋转 45 度，中心在 (0, 10)。A的顶部在 y=5。
      // B旋转后，底部的角在 (0, 10 - sqrt(50)) ≈ (0, 2.929)
      // 穿透深度 ≈ 5 - 2.929 = 2.071
      const transformB = new Transform(new Vector2(0, 10), Math.PI / 4);

      const manifold = CollisionDetector.detectCollision(boxA, transformA, boxB, transformB);
      
      expect(manifold.isColliding).toBe(true);
      expect(manifold.depth).toBeGreaterThan(0);
      // 法线应该向上 (0, 1)
      expect(manifold.normal.x).toBeCloseTo(0);
      expect(manifold.normal.y).toBeCloseTo(1);
    });
  });

  describe('Box vs Circle', () => {
    it('should detect collision', () => {
      const box = Polygon.createBox(10, 10);
      const transformBox = new Transform(new Vector2(0, 0));
      
      const circle = new Circle(5);
      const transformCircle = new Transform(new Vector2(8, 0)); // Box右边缘5，圆心8，半径5，左边缘3，深度2

      const manifold = CollisionDetector.detectCollision(box, transformBox, circle, transformCircle);
      
      expect(manifold.isColliding).toBe(true);
      expect(manifold.depth).toBeCloseTo(2);
      expect(manifold.normal.x).toBeCloseTo(1);
      expect(manifold.normal.y).toBeCloseTo(0);
    });
  });
});
