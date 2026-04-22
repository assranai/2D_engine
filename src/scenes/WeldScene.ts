import { Scene } from './Scene';
import { World } from '../physics/world';
import { RigidBody, BodyType } from '../physics/rigidbody';
import { Polygon, Circle } from '../physics/shapes';
import { Vector2 } from '../physics/math2d';
import { WeldJoint, RevoluteJoint } from '../physics/solver';

/**
 * 焊接场景 - 演示 WeldJoint 刚性连接
 * 用于展示多个刚体组装后的整体运动
 */
export class WeldScene implements Scene {
  name = "9. 焊接组装 (Weld Assembly)";
  description = "演示 WeldJoint 刚性连接 - 组装刚体的整体运动";

  init(world: World): void {
    world.setConfig({ gravity: new Vector2(0, -9.81) });

    // 地面
    const ground = new RigidBody(BodyType.Static, new Vector2(0, -8));
    const groundShape = Polygon.createBox(25, 1);
    world.addBody(ground, groundShape);

    // ===== 组装刚体 A: L型梁 =====
    // 水平部分
    const beamH = new RigidBody(BodyType.Dynamic, new Vector2(-3, 5));
    beamH.setMass(2);
    beamH.setInertia(2);
    const beamHShape = Polygon.createBox(4, 0.5);
    world.addBody(beamH, beamHShape);

    // 垂直部分
    const beamV = new RigidBody(BodyType.Dynamic, new Vector2(-3, 7));
    beamV.setMass(2);
    beamV.setInertia(2);
    const beamVShape = Polygon.createBox(0.5, 4);
    world.addBody(beamV, beamVShape);

    // 焊接连接 - 刚性连接成一个整体
    const weld1 = new WeldJoint(
      beamH, beamV,
      new Vector2(0, 0.25),  // beamH 右端
      new Vector2(0, -2)     // beamV 底部
    );
    world.addJoint(weld1);

    // ===== 组装刚体 B: 带轮子的平台 =====
    // 平台
    const platform = new RigidBody(BodyType.Dynamic, new Vector2(3, 3));
    platform.setMass(3);
    platform.setInertia(3);
    const platformShape = Polygon.createBox(3, 0.3);
    world.addBody(platform, platformShape);

    // 轮子 (Circle)
    const wheel1 = new RigidBody(BodyType.Dynamic, new Vector2(2, 1.5));
    wheel1.setMass(0.5);
    wheel1.setInertia(0.5);
    const wheelShape1 = new Circle(0.5);
    world.addBody(wheel1, wheelShape1);

    const wheel2 = new RigidBody(BodyType.Dynamic, new Vector2(4, 1.5));
    wheel2.setMass(0.5);
    wheel2.setInertia(0.5);
    const wheelShape2 = new Circle(0.5);
    world.addBody(wheel2, wheelShape2);

    // 焊接轮子到平台
    const weldWheel1 = new WeldJoint(
      platform, wheel1,
      new Vector2(-1, 0),
      new Vector2(0, 0)
    );
    world.addJoint(weldWheel1);

    const weldWheel2 = new WeldJoint(
      platform, wheel2,
      new Vector2(1, 0),
      new Vector2(0, 0)
    );
    world.addJoint(weldWheel2);

    // ===== 铰链连接两个组装体 =====
    const hinge = new RevoluteJoint(
      beamV, platform,
      new Vector2(0, -2),  // beamV 顶部
      new Vector2(-1, 0)   // platform 左端
    );
    world.addJoint(hinge);
  }
}