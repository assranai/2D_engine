import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';
import { Transform } from '../transform';
import { Circle, Polygon } from '../shapes';

describe('Shapes', () => {
  describe('Circle', () => {
    it('should compute AABB correctly', () => {
      const circle = new Circle(5);
      const transform = new Transform(new Vector2(10, 10));
      const aabb = circle.computeAABB(transform);

      expect(aabb.min.x).toBe(5);
      expect(aabb.min.y).toBe(5);
      expect(aabb.max.x).toBe(15);
      expect(aabb.max.y).toBe(15);
    });

    it('should return correct support point', () => {
      const circle = new Circle(5);
      const transform = new Transform(new Vector2(10, 10));
      
      // 向右的方向
      const supportRight = circle.getSupport(new Vector2(1, 0), transform);
      expect(supportRight.x).toBeCloseTo(15);
      expect(supportRight.y).toBeCloseTo(10);

      // 向上的方向
      const supportUp = circle.getSupport(new Vector2(0, 1), transform);
      expect(supportUp.x).toBeCloseTo(10);
      expect(supportUp.y).toBeCloseTo(15);
    });

    it('should compute mass and inertia correctly', () => {
      const circle = new Circle(2); // r = 2
      const density = 1;
      const { mass, inertia } = circle.computeMass(density);
      
      // mass = pi * r^2 = 4pi
      expect(mass).toBeCloseTo(Math.PI * 4);
      // inertia = 0.5 * m * r^2 = 0.5 * 4pi * 4 = 8pi
      expect(inertia).toBeCloseTo(Math.PI * 8);
    });
  });

  describe('Polygon', () => {
    it('should create box correctly', () => {
      const box = Polygon.createBox(10, 20);
      expect(box.localVertices.length).toBe(4);
      expect(box.localVertices[0].x).toBe(-5);
      expect(box.localVertices[0].y).toBe(-10);
      expect(box.localVertices[2].x).toBe(5);
      expect(box.localVertices[2].y).toBe(10);
    });

    it('should compute AABB correctly', () => {
      const box = Polygon.createBox(10, 10); // 10x10 的正方形
      const transform = new Transform(new Vector2(0, 0), Math.PI / 4); // 旋转 45 度
      
      const aabb = box.computeAABB(transform);
      // 旋转 45 度后，半对角线长度为 sqrt(5^2 + 5^2) = sqrt(50) ≈ 7.071
      expect(aabb.max.x).toBeCloseTo(Math.sqrt(50));
      expect(aabb.min.x).toBeCloseTo(-Math.sqrt(50));
    });

    it('should return correct support point', () => {
      const box = Polygon.createBox(10, 10);
      const transform = new Transform(new Vector2(10, 10)); // 平移到 (10, 10)
      
      // 寻找右上角
      const support = box.getSupport(new Vector2(1, 1), transform);
      expect(support.x).toBeCloseTo(15);
      expect(support.y).toBeCloseTo(15);
    });

    it('should compute mass and inertia correctly for a box', () => {
      const box = Polygon.createBox(2, 4); // w=2, h=4
      const density = 1;
      const { mass, inertia } = box.computeMass(density);
      
      // mass = w * h * density = 8
      expect(mass).toBeCloseTo(8);
      // 矩形的转动惯量公式: I = m * (w^2 + h^2) / 12
      // I = 8 * (4 + 16) / 12 = 8 * 20 / 12 = 160 / 12 = 13.333...
      expect(inertia).toBeCloseTo(13.333333);
    });
  });
});
