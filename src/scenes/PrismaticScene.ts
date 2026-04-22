import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';
import { PrismaticJoint } from '../physics/solver';

export class PrismaticScene implements Scene {
  name = "4. 平移副 (Prismatic Joint)";
  description = "测试平移副（滑块）约束。";

  init(world: World): void {
    // 1. 地面
    const ground = new RigidBody(BodyType.Static, new Vector2(0, -10));
    const groundShape = Polygon.createBox(40, 2);
    world.addBody(ground, groundShape);

    // 2. 滑轨基座 (Static)
    const base = new RigidBody(BodyType.Static, new Vector2(-5, 5), Math.PI / 6); // 倾斜 30 度
    const baseShape = Polygon.createBox(10, 1);
    world.addBody(base, baseShape);

    // 3. 滑块 (Dynamic)
    const slider = new RigidBody(BodyType.Dynamic, new Vector2(-5, 5), Math.PI / 6);
    const sliderShape = Polygon.createBox(2, 2);
    const sliderMass = sliderShape.computeMass(1);
    slider.setMass(sliderMass.mass);
    slider.setInertia(sliderMass.inertia);
    world.addBody(slider, sliderShape);

    // 4. 添加平移副
    // 允许滑块沿着基座的局部 x 轴 (1, 0) 滑动
    const joint = new PrismaticJoint(
      base, slider,
      new Vector2(0, 0), // 基座上的锚点
      new Vector2(0, 0), // 滑块上的锚点
      new Vector2(1, 0)  // 滑动轴 (基座局部坐标系)
    );
    world.addJoint(joint);
  }
}
