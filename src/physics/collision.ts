import { Vector2 } from './math2d';
import { Shape, ShapeType, Circle } from './shapes';
import { Transform } from './transform';
import { ContactGenerator } from './contact_generator';

/** 碰撞流形：描述两个物体碰撞的几何信息 */
export class CollisionManifold {
  constructor(
    public isColliding: boolean,
    public normal: Vector2 = new Vector2(),
    public depth: number = 0,
    public contacts: Vector2[] = []
  ) {}
}

export class CollisionDetector {
  /**
   * 计算闵可夫斯基差 (Minkowski Difference) 在指定方向上的 Support 点
   * S_{A - B}(D) = S_A(D) - S_B(-D)
   */
  private static getMinkowskiSupport(
    shapeA: Shape, transformA: Transform,
    shapeB: Shape, transformB: Transform,
    direction: Vector2
  ): Vector2 {
    const pA = shapeA.getSupport(direction, transformA);
    const pB = shapeB.getSupport(direction.mul(-1), transformB);
    return pA.sub(pB);
  }

  /**
   * GJK 算法主入口
   * 核心思想：如果两个形状相交，它们的闵可夫斯基差必然包含原点 (0,0)。
   * 我们通过不断寻找 Support 点构建单纯形 (Simplex) 来尝试包围原点。
   */
  static gjk(
    shapeA: Shape, transformA: Transform,
    shapeB: Shape, transformB: Transform
  ): { isColliding: boolean, simplex: Vector2[] } {
    // 初始方向：从 A 的中心指向 B 的中心 (这里简化为位置之差)
    let direction = transformB.position.sub(transformA.position);
    if (direction.magnitudeSquared() === 0) {
      direction = new Vector2(1, 0); // 避免中心重合时方向为 0
    }

    const simplex: Vector2[] = [];
    
    // 获取第一个 Support 点
    let support = this.getMinkowskiSupport(shapeA, transformA, shapeB, transformB, direction);
    simplex.push(support);

    // 下一个搜索方向指向原点
    direction = support.mul(-1);

    // 最大迭代次数，防止死循环 (通常 2D 中几步就能收敛)
    const MAX_ITERATIONS = 32;
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      support = this.getMinkowskiSupport(shapeA, transformA, shapeB, transformB, direction);

      // 如果新找到的 support 点在搜索方向上的投影小于 0，说明闵可夫斯基差没有跨越原点，必定不相交
      if (support.dot(direction) < 0) {
        return { isColliding: false, simplex: [] };
      }

      simplex.push(support);

      // 处理单纯形并更新搜索方向
      const result = this.handleSimplex(simplex, direction);
      if (result.isColliding) {
        return { isColliding: true, simplex };
      }
      direction = result.newDirection;
    }

    return { isColliding: false, simplex: [] };
  }

  /**
   * 处理单纯形，判断是否包围原点，并更新下一个搜索方向
   * 2D 中的单纯形最多是三角形 (3个点)
   */
  private static handleSimplex(simplex: Vector2[], direction: Vector2): { isColliding: boolean; newDirection: Vector2 } {
    if (simplex.length === 2) {
      // 线段情况 (Line)
      const a = simplex[1]; // 最新加入的点
      const b = simplex[0];
      
      const ab = b.sub(a);
      const ao = a.mul(-1); // 从 a 指向原点

      // 计算垂直于 ab 且指向原点的方向
      // 2D 技巧：向量 (x, y) 的法向量是 (-y, x) 或 (y, -x)
      let perp = new Vector2(-ab.y, ab.x);
      if (perp.dot(ao) < 0) {
        perp = new Vector2(ab.y, -ab.x);
      }
      
      return { isColliding: false, newDirection: perp }; // 还没形成三角形，不可能包围原点

    } else if (simplex.length === 3) {
      // 三角形情况 (Triangle)
      const a = simplex[2]; // 最新加入的点
      const b = simplex[1];
      const c = simplex[0];

      const ab = b.sub(a);
      const ac = c.sub(a);
      const ao = a.mul(-1);

      // 计算 ab 的外法线 (背离 c)
      let nAB = new Vector2(-ab.y, ab.x);
      if (nAB.dot(ac) > 0) nAB = nAB.mul(-1);

      // 计算 ac 的外法线 (背离 b)
      let nAC = new Vector2(-ac.y, ac.x);
      if (nAC.dot(ab) > 0) nAC = nAC.mul(-1);

      // 原点在 ab 外侧
      if (nAB.dot(ao) > 0) {
        simplex.splice(0, 1); // 移除 c，保留 [b, a]
        return { isColliding: false, newDirection: nAB };
      }
      
      // 原点在 ac 外侧
      if (nAC.dot(ao) > 0) {
        simplex.splice(1, 1); // 移除 b，保留 [c, a]
        return { isColliding: false, newDirection: nAC };
      }

      // 原点在三角形内部！相交！
      return { isColliding: true, newDirection: direction };
    }

    return { isColliding: false, newDirection: direction };
  }

  /**
   * EPA (Expanding Polytope Algorithm)
   * 在 GJK 确认相交后，通过不断扩展单纯形来寻找距离原点最近的边。
   * 该边的法线即为碰撞法线，原点到该边的距离即为穿透深度。
   */
  static epa(
    simplex: Vector2[],
    shapeA: Shape, transformA: Transform,
    shapeB: Shape, transformB: Transform
  ): { normal: Vector2, depth: number } {
    // 确保初始单纯形是逆时针 (CCW) 缠绕的，这样法线才能一致向外
    const a = simplex[0], b = simplex[1], c = simplex[2];
    const ab = b.sub(a);
    const ac = c.sub(a);
    if (ab.cross(ac) < 0) {
      // 顺时针，交换 b 和 c
      simplex[1] = c;
      simplex[2] = b;
    }

    const MAX_ITERATIONS = 32;
    const TOLERANCE = 0.0001;

    for (let i = 0; i < MAX_ITERATIONS; i++) {
      // 寻找距离原点最近的边
      let minDistance = Infinity;
      let minNormal = new Vector2();
      let minIndex = 0;

      for (let j = 0; j < simplex.length; j++) {
        const p1 = simplex[j];
        const p2 = simplex[(j + 1) % simplex.length];
        
        const edge = p2.sub(p1);
        // 逆时针多边形的向外法线：(edge.y, -edge.x)
        const normal = new Vector2(edge.y, -edge.x).normalize();
        
        // 原点到边的距离 (投影)
        const distance = p1.dot(normal);

        if (distance < minDistance) {
          minDistance = distance;
          minNormal = normal;
          minIndex = j;
        }
      }

      // 沿着最近边的法线方向寻找新的 Support 点
      const support = this.getMinkowskiSupport(shapeA, transformA, shapeB, transformB, minNormal);
      const supportDistance = support.dot(minNormal);

      // 如果新找到的点没有比当前边更远（在误差范围内），说明我们找到了闵可夫斯基差的边界
      if (Math.abs(supportDistance - minDistance) < TOLERANCE) {
        // EPA 返回的法线是 A 移出 B 的方向，深度是距离
        return { normal: minNormal, depth: supportDistance };
      }

      // 否则，将新点插入到单纯形中，扩展多边形
      simplex.splice(minIndex + 1, 0, support);
    }

    // 达到最大迭代次数，返回当前最佳结果
    // 注意：实际工程中这里可能需要 fallback 逻辑
    return { normal: new Vector2(0, 1), depth: 0 };
  }

  /**
   * 综合检测函数：执行 GJK，如果相交则执行 EPA
   */
  static detectCollision(
    shapeA: Shape, transformA: Transform,
    shapeB: Shape, transformB: Transform
  ): CollisionManifold {
    // 针对 Circle vs Circle 的解析解优化 (高精度且极快)
    if (shapeA.type === ShapeType.Circle && shapeB.type === ShapeType.Circle) {
      const circleA = shapeA as Circle;
      const circleB = shapeB as Circle;
      const diff = transformB.position.sub(transformA.position);
      const distSq = diff.magnitudeSquared();
      const radiusSum = circleA.radius + circleB.radius;
      
      if (distSq >= radiusSum * radiusSum) {
        return new CollisionManifold(false);
      }
      
      const dist = Math.sqrt(distSq);
      let normal: Vector2;
      if (dist === 0) {
        // 中心完全重合的退化情况
        normal = new Vector2(1, 0);
      } else {
        normal = diff.mul(1 / dist);
      }
      
      const depth = radiusSum - dist;
      const contact = transformA.position.add(normal.mul(circleA.radius - depth / 2));
      return new CollisionManifold(true, normal, depth, [contact]);
    }

    const gjkResult = this.gjk(shapeA, transformA, shapeB, transformB);
    
    if (!gjkResult.isColliding) {
      return new CollisionManifold(false);
    }

    const epaResult = this.epa(gjkResult.simplex, shapeA, transformA, shapeB, transformB);
    
    // 生成接触点
    const contacts = ContactGenerator.findContacts(
      shapeA, transformA,
      shapeB, transformB,
      epaResult.normal
    );

    return new CollisionManifold(true, epaResult.normal, epaResult.depth, contacts);
  }
}
