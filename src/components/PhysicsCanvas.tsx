import React, { useEffect, useRef, useState } from 'react';
import { World } from '../physics/world';
import { ShapeType, Polygon, Circle } from '../physics/shapes';
import { BodyType } from '../physics/rigidbody';
import { RevoluteJoint, MouseJoint, PrismaticJoint, DistanceJoint, WeldJoint, WheelJoint } from '../physics/solver';
import { Vector2 } from '../physics/math2d';

// 导入场景
import { Scene } from '../scenes/Scene';
import { BasicFallScene } from '../scenes/BasicFallScene';
import { StackingScene } from '../scenes/StackingScene';
import { PendulumScene } from '../scenes/PendulumScene';
import { PrismaticScene } from '../scenes/PrismaticScene';
import { LinkageScene } from '../scenes/LinkageScene';
import { WeldScene } from '../scenes/WeldScene';
import { VehicleScene } from '../scenes/VehicleScene';

const SCENES: Scene[] = [
  new BasicFallScene(),
  new StackingScene(),
  new PendulumScene(),
  new PrismaticScene(),
  new LinkageScene(),
  new WeldScene(),
  new VehicleScene()
];

export default function PhysicsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [debugDraw, setDebugDraw] = useState(false);
  const worldRef = useRef<World | null>(null);
  const mouseJointRef = useRef<MouseJoint | null>(null);

  // 场景切换与初始化
  useEffect(() => {
    const world = new World(new Vector2(0, -9.81));
    const scene = SCENES[currentSceneIndex];
    scene.init(world);
    worldRef.current = world;
    mouseJointRef.current = null;
  }, [currentSceneIndex, resetKey]);

  // 渲染循环
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    const scale = 20; // 1米 = 20像素
    const offsetX = canvas.width / 2;
    const offsetY = canvas.height / 2 + 100;

    const render = () => {
      const world = worldRef.current;
      if (!world) return;

      // 1. 求解阶段 (Processing)
      world.step(1 / 60, 50);
      
      const scene = SCENES[currentSceneIndex];
      if (scene.update) scene.update(1 / 60);

      // 2. 可视化阶段 (Post-processing)
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 绘制刚体
      for (const body of world.bodies) {
        const shape = world.bodyShapes.get(body);
        if (!shape) continue;

        ctx.save();
        ctx.translate(
          body.transform.position.x * scale + offsetX,
          -body.transform.position.y * scale + offsetY
        );
        ctx.rotate(-body.transform.rotation);

        ctx.beginPath();
        if (shape.type === ShapeType.Polygon) {
          const poly = shape as Polygon;
          const verts = poly.localVertices;
          ctx.moveTo(verts[0].x * scale, -verts[0].y * scale);
          for (let i = 1; i < verts.length; i++) {
            ctx.lineTo(verts[i].x * scale, -verts[i].y * scale);
          }
          ctx.closePath();
        } else if (shape.type === ShapeType.Circle) {
          const circle = shape as Circle;
          ctx.arc(0, 0, circle.radius * scale, 0, Math.PI * 2);
          ctx.moveTo(0, 0);
          ctx.lineTo(circle.radius * scale, 0);
        }

        ctx.fillStyle = body.type === BodyType.Static ? '#94a3b8' : '#3b82f6';
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // 绘制 AABB (Debug)
        if (debugDraw) {
          const aabb = shape.computeAABB(body.transform);
          ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
          ctx.lineWidth = 1;
          ctx.strokeRect(
            aabb.min.x * scale + offsetX,
            -aabb.max.y * scale + offsetY,
            (aabb.max.x - aabb.min.x) * scale,
            (aabb.max.y - aabb.min.y) * scale
          );
        }
      }

      // 绘制运动副
      for (const joint of world.joints) {
        if (joint instanceof RevoluteJoint) {
          const p1 = joint.bodyA.transform.localToWorld(joint.localAnchorA);
          const p2 = joint.bodyB.transform.localToWorld(joint.localAnchorB);
          
          ctx.beginPath();
          ctx.moveTo(p1.x * scale + offsetX, -p1.y * scale + offsetY);
          ctx.lineTo(p2.x * scale + offsetX, -p2.y * scale + offsetY);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (joint instanceof PrismaticJoint) {
          const p1 = joint.bodyA.transform.localToWorld(joint.localAnchorA);
          const p2 = joint.bodyB.transform.localToWorld(joint.localAnchorB);
          
          // 绘制滑轨轴线（示意）
          const axis = new Vector2(
            Math.cos(joint.bodyA.transform.rotation),
            Math.sin(joint.bodyA.transform.rotation)
          ); // 简化绘制，假设 localAxis 是 (1,0)
          
          ctx.beginPath();
          ctx.moveTo((p1.x - axis.x * 5) * scale + offsetX, -(p1.y - axis.y * 5) * scale + offsetY);
          ctx.lineTo((p1.x + axis.x * 5) * scale + offsetX, -(p1.y + axis.y * 5) * scale + offsetY);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.setLineDash([10, 5]);
          ctx.stroke();
          ctx.setLineDash([]);

          // 绘制连接线
          ctx.beginPath();
          ctx.moveTo(p1.x * scale + offsetX, -p1.y * scale + offsetY);
          ctx.lineTo(p2.x * scale + offsetX, -p2.y * scale + offsetY);
ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.stroke();
        } else if (joint instanceof DistanceJoint) {
          const p1 = joint.bodyA.transform.localToWorld(joint.localAnchorA);
          const p2 = joint.bodyB.transform.localToWorld(joint.localAnchorB);
          
          ctx.beginPath();
          ctx.moveTo(p1.x * scale + offsetX, -p1.y * scale + offsetY);
          ctx.lineTo(p2.x * scale + offsetX, -p2.y * scale + offsetY);
          ctx.strokeStyle = '#8b5cf6'; // 紫色
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (joint instanceof WeldJoint) {
          const p1 = joint.bodyA.transform.localToWorld(joint.localAnchorA);
          const p2 = joint.bodyB.transform.localToWorld(joint.localAnchorB);
          
          // 绘制焊接连接 - 双线
          ctx.beginPath();
          ctx.moveTo(p1.x * scale + offsetX, -p1.y * scale + offsetY);
          ctx.lineTo(p2.x * scale + offsetX, -p2.y * scale + offsetY);
          ctx.strokeStyle = '#06b6d4'; // 青色
          ctx.lineWidth = 4;
          ctx.stroke();
        } else if (joint instanceof WheelJoint) {
          const p1 = joint.bodyA.transform.localToWorld(joint.localAnchorA);
          const p2 = joint.bodyB.transform.localToWorld(joint.localAnchorB);
          
          // 绘制悬挂弹簧
          ctx.beginPath();
          ctx.moveTo(p1.x * scale + offsetX, -p1.y * scale + offsetY);
          ctx.lineTo(p2.x * scale + offsetX, -p2.y * scale + offsetY);
          ctx.strokeStyle = '#f97316'; // 橙色
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
          ctx.setLineDash([]);
          
          // 绘制轮毂
          ctx.beginPath();
          ctx.arc(p2.x * scale + offsetX, -p2.y * scale + offsetY, 8, 0, Math.PI * 2);
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // 绘制鼠标关节
      if (mouseJointRef.current) {
        const joint = mouseJointRef.current;
        const p1 = joint.bodyB.transform.localToWorld(joint.localAnchorB);
        const p2 = joint.target;
        
        ctx.beginPath();
        ctx.moveTo(p1.x * scale + offsetX, -p1.y * scale + offsetY);
        ctx.lineTo(p2.x * scale + offsetX, -p2.y * scale + offsetY);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 绘制接触点和法线 (Debug)
      if (debugDraw) {
        for (const constraint of world.solver.constraints) {
          // @ts-ignore
          if (constraint.contactPoint && constraint.normal) {
            // @ts-ignore
            const cp = constraint.contactPoint as Vector2;
            // @ts-ignore
            const n = constraint.normal as Vector2;
            
            // 接触点
            ctx.fillStyle = 'red';
            ctx.beginPath();
            ctx.arc(cp.x * scale + offsetX, -cp.y * scale + offsetY, 3, 0, Math.PI * 2);
            ctx.fill();

            // 法线
            ctx.strokeStyle = 'yellow';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cp.x * scale + offsetX, -cp.y * scale + offsetY);
            ctx.lineTo((cp.x + n.x) * scale + offsetX, -(cp.y + n.y) * scale + offsetY);
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [currentSceneIndex, debugDraw]);

  // 鼠标交互
  const getMouseWorldPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return new Vector2(0, 0);
    const rect = canvas.getBoundingClientRect();
    const scale = 20;
    const offsetX = canvas.width / 2;
    const offsetY = canvas.height / 2 + 100;

    // 计算鼠标在 canvas 内部的像素坐标
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    // 转换为物理世界坐标
    return new Vector2((x - offsetX) / scale, -(y - offsetY) / scale);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const world = worldRef.current;
    if (!world) return;

    const mousePos = getMouseWorldPos(e);

    // 寻找被点击的动态刚体
    for (const body of world.bodies) {
      if (body.type !== BodyType.Dynamic) continue;
      
      const shape = world.bodyShapes.get(body);
      if (shape && shape.containsPoint(mousePos, body.transform)) {
        // 创建鼠标关节
        const localAnchor = body.transform.worldToLocal(mousePos);
        const mouseJoint = new MouseJoint(body, localAnchor, mousePos);
        world.addJoint(mouseJoint);
        mouseJointRef.current = mouseJoint;
        break;
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mouseJointRef.current) {
      mouseJointRef.current.target = getMouseWorldPos(e);
    }
  };

  const handleMouseUp = () => {
    const world = worldRef.current;
    if (world && mouseJointRef.current) {
      world.removeJoint(mouseJointRef.current);
      mouseJointRef.current = null;
    }
  };

  const currentScene = SCENES[currentSceneIndex];

  return (
    <div className="w-full h-screen bg-slate-50 flex flex-col items-center justify-center overflow-hidden relative font-sans">
      {/* 顶部控制面板 */}
      <div className="absolute top-6 left-6 right-6 bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-lg z-10 border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">2D Physics Engine</h1>
          <p className="text-sm text-slate-600 mt-1">{currentScene.description}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-500">选择场景:</span>
          <select 
            className="bg-slate-100 border border-slate-300 text-slate-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5"
            value={currentSceneIndex}
            onChange={(e) => setCurrentSceneIndex(Number(e.target.value))}
          >
            {SCENES.map((scene, idx) => (
              <option key={idx} value={idx}>{scene.name}</option>
            ))}
          </select>
          <button 
            onClick={() => setResetKey(k => k + 1)} // 触发重新挂载
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            重置场景
          </button>
          <button 
            onClick={() => setDebugDraw(!debugDraw)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${debugDraw ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}
          >
            Debug Draw: {debugDraw ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* 渲染画布 */}
      <canvas
        ref={canvasRef}
        width={1400}
        height={900}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="bg-white shadow-2xl rounded-2xl border border-slate-200 max-w-full max-h-full object-contain cursor-crosshair"
      />
    </div>
  );
}
