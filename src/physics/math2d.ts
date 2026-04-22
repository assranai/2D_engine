/**
 * 二维向量核心类，提供高精度的基础线性代数运算。
 * 在 TypeScript 中，我们使用 readonly 属性来保证不可变性 (Immutability)，
 * 避免物理引擎中常见的引用传递导致的幽灵 Bug。
 */
export class Vector2 {
  constructor(public readonly x: number = 0.0, public readonly y: number = 0.0) {}

  /** 向量加法 */
  add(other: Vector2): Vector2 {
    return new Vector2(this.x + other.x, this.y + other.y);
  }

  /** 向量减法 */
  sub(other: Vector2): Vector2 {
    return new Vector2(this.x - other.x, this.y - other.y);
  }

  /** 标量乘法 */
  mul(scalar: number): Vector2 {
    return new Vector2(this.x * scalar, this.y * scalar);
  }

  /** 点积：计算投影或判断夹角 */
  dot(other: Vector2): number {
    return this.x * other.x + this.y * other.y;
  }

  /**
   * 二维叉积 (Vector2 x Vector2 -> scalar)
   * 返回一个伪标量，常用于计算力矩 (tau = r x F)
   */
  cross(other: Vector2): number {
    return this.x * other.y - this.y * other.x;
  }

  /**
   * 二维叉积 (Vector2 x scalar -> Vector2)
   * 常用于计算角速度引起的线速度 (v = r x omega)
   * 注意：在 2D 中，r x w = (y * w, -x * w)
   */
  crossScalar(scalar: number): Vector2 {
    return new Vector2(this.y * scalar, -this.x * scalar);
  }

  /**
   * 二维叉积 (scalar x Vector2 -> Vector2)
   * 常用于计算角速度引起的线速度 (v = omega x r)
   * 注意：在 2D 中，w x r = (-w * y, w * x)
   */
  static scalarCross(scalar: number, vec: Vector2): Vector2 {
    return new Vector2(-scalar * vec.y, scalar * vec.x);
  }

  /** 向量模长的平方 (用于避免开方运算的性能优化) */
  magnitudeSquared(): number {
    return this.x * this.x + this.y * this.y;
  }

  /** 向量模长 (L2 Norm) */
  magnitude(): number {
    return Math.sqrt(this.magnitudeSquared());
  }

  /** 归一化向量。如果模长为0，返回零向量以避免 NaN 爆炸 */
  normalize(): Vector2 {
    const mag = this.magnitude();
    if (mag === 0) {
      return new Vector2(0, 0);
    }
    return new Vector2(this.x / mag, this.y / mag);
  }

  /** 将向量逆时针旋转指定的弧度 */
  rotate(angleRad: number): Vector2 {
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    return new Vector2(
      this.x * cos - this.y * sin,
      this.x * sin + this.y * cos
    );
  }

  /** 转换为元组，方便与渲染层进行数据交互 */
  asTuple(): [number, number] {
    return [this.x, this.y];
  }
}
