import { describe, it, expect } from 'vitest';
import { Vector2 } from '../math2d';

describe('Vector2', () => {
  it('should initialize correctly', () => {
    const v1 = new Vector2();
    expect(v1.x).toBe(0);
    expect(v1.y).toBe(0);

    const v2 = new Vector2(3, 4);
    expect(v2.x).toBe(3);
    expect(v2.y).toBe(4);
  });

  it('should support immutability via readonly properties', () => {
    const v = new Vector2(1, 2);
    // TypeScript 编译器会阻止 v.x = 3，这里我们测试其加法返回新实例
    const v2 = v.add(new Vector2(2, 3));
    expect(v).not.toBe(v2);
    expect(v.x).toBe(1); // 原向量未改变
  });

  it('should perform basic arithmetic correctly', () => {
    const v1 = new Vector2(2, 3);
    const v2 = new Vector2(4, -1);

    const sum = v1.add(v2);
    expect(sum.x).toBe(6);
    expect(sum.y).toBe(2);

    const diff = v1.sub(v2);
    expect(diff.x).toBe(-2);
    expect(diff.y).toBe(4);

    const scaled = v1.mul(2);
    expect(scaled.x).toBe(4);
    expect(scaled.y).toBe(6);
  });

  it('should calculate dot product correctly', () => {
    const v1 = new Vector2(1, 0);
    const v2 = new Vector2(0, 1);
    expect(v1.dot(v2)).toBe(0); // 正交向量点积为0

    const v3 = new Vector2(2, 3);
    const v4 = new Vector2(4, 5);
    expect(v3.dot(v4)).toBe(2 * 4 + 3 * 5); // 8 + 15 = 23
  });

  it('should calculate 2D cross products correctly', () => {
    const v1 = new Vector2(1, 0);
    const v2 = new Vector2(0, 1);
    
    // v1 x v2 = 1*1 - 0*0 = 1
    expect(v1.cross(v2)).toBe(1);
    // v2 x v1 = 0*0 - 1*1 = -1
    expect(v2.cross(v1)).toBe(-1);

    // v x scalar
    const v3 = new Vector2(2, 3);
    const crossS1 = v3.crossScalar(2);
    expect(crossS1.x).toBe(6);
    expect(crossS1.y).toBe(-4);

    // scalar x v
    const crossS2 = Vector2.scalarCross(2, v3);
    expect(crossS2.x).toBe(-6);
    expect(crossS2.y).toBe(4);
  });

  it('should calculate magnitude and normalize correctly', () => {
    const v = new Vector2(3, 4);
    expect(v.magnitudeSquared()).toBe(25);
    expect(v.magnitude()).toBe(5);

    const norm = v.normalize();
    expect(norm.x).toBeCloseTo(0.6);
    expect(norm.y).toBeCloseTo(0.8);
    expect(norm.magnitude()).toBeCloseTo(1);

    // 测试零向量归一化
    const zero = new Vector2(0, 0);
    const zeroNorm = zero.normalize();
    expect(zeroNorm.x).toBe(0);
    expect(zeroNorm.y).toBe(0);
  });

  it('should rotate correctly', () => {
    const v = new Vector2(1, 0);
    const rotated = v.rotate(Math.PI / 2); // 逆时针旋转90度
    
    expect(rotated.x).toBeCloseTo(0);
    expect(rotated.y).toBeCloseTo(1);
  });

  it('should convert to tuple', () => {
    const v = new Vector2(5, -7);
    expect(v.asTuple()).toEqual([5, -7]);
  });
});
