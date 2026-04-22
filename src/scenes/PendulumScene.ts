import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon, Circle } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';
import { RevoluteJoint } from '../physics/solver';

export class PendulumScene implements Scene {
  name = "3. 旋转副与单摆 (Revolute Joint)";
  description = "验证等式约束 (Equation Constraints) 和雅可比矩阵求解。";

  init(world: World): void {
    // 天花板 (Static)
    const ceiling = new RigidBody(BodyType.Static, new Vector2(0, 10));
    const ceilingShape = Polygon.createBox(10, 2);
    world.addBody(ceiling, ceilingShape);

    // 摆锤 (Dynamic)
    const pendulum = new RigidBody(BodyType.Dynamic, new Vector2(10, 10));
    const pendulumShape = new Circle(1.5);
    const { mass, inertia } = pendulumShape.computeMass(1);
    pendulum.setMass(mass);
    pendulum.setInertia(inertia);
    world.addBody(pendulum, pendulumShape);

    // 建立旋转副 (Revolute Joint)
    // 天花板的局部锚点在 (0,0)，摆锤的局部锚点在 (-10, 0)
    const joint = new RevoluteJoint(ceiling, pendulum, new Vector2(0, 0), new Vector2(-10, 0));
    world.addJoint(joint);
  }
}
