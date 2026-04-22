import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';

export class StackingScene implements Scene {
  name = "2. 稳定堆叠 (Stable Stacking)";
  description = "验证接触点裁剪 (Sutherland-Hodgman) 和序列冲量求解器在处理多重约束时的稳定性。";

  init(world: World): void {
    // 地面
    const ground = new RigidBody(BodyType.Static, new Vector2(0, -10));
    const groundShape = Polygon.createBox(40, 2);
    world.addBody(ground, groundShape);

    // 构建一个金字塔形状的堆叠 (适度规模，避免当前求解器未实现 Warm Starting 导致的爆炸)
    const boxSize = 2;
    const rows = 4;
    
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j <= i; j++) {
        // 计算金字塔排列的坐标
        const x = (j - i / 2) * (boxSize + 0.1);
        const y = -8 + (rows - 1 - i) * (boxSize + 0.1);

        const box = new RigidBody(BodyType.Dynamic, new Vector2(x, y));
        const boxShape = Polygon.createBox(boxSize, boxSize);
        const { mass, inertia } = boxShape.computeMass(1);
        box.setMass(mass);
        box.setInertia(inertia);
        box.restitution = 0.0;
        
        world.addBody(box, boxShape);
      }
    }
  }
}
