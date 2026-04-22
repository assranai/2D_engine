import { describe, it, expect } from 'vitest';
import { World } from '../world';
import { RigidBody, BodyType } from '../rigidbody';
import { Polygon, Circle } from '../shapes';
import { Vector2 } from '../math2d';

describe('Circle Bounce Test', () => {
  it('should bounce when hitting the ground', () => {
    const world = new World(new Vector2(0, -10));

    const ground = new RigidBody(BodyType.Static, new Vector2(0, -10));
    const groundShape = Polygon.createBox(40, 2);
    world.addBody(ground, groundShape);

    const circle = new RigidBody(BodyType.Dynamic, new Vector2(0, 0));
    const circleShape = new Circle(1.0);
    circle.setMass(1);
    circle.setInertia(0.5);
    world.addBody(circle, circleShape);

    // Step until collision
    let collided = false;
    let vBefore = 0;
    for (let i = 0; i < 100; i++) {
      vBefore = circle.velocity.y;
      world.step(1 / 60);
      if (world.solver.constraints.length > 0) {
        collided = true;
        break;
      }
    }

    expect(collided).toBe(true);
    expect(vBefore).toBeLessThan(0);

    // Velocity after bounce
    const vAfter = circle.velocity.y;
    expect(vAfter).toBeGreaterThan(0);
  });
});
