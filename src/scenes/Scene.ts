import { World } from '../physics/world';

/**
 * 独立的仿真场景接口
 * 面向完整工作流：每个场景负责自己的建模、初始化和特定逻辑
 */
export interface Scene {
  /** 场景名称 */
  name: string;
  
  /** 场景描述 */
  description: string;

  /**
   * 建模阶段：初始化物理世界、刚体、约束
   * @param world 物理世界实例
   */
  init(world: World): void;

  /**
   * 求解阶段钩子：在每次物理步进后调用，可用于施加持续力或自定义逻辑
   * @param dt 时间步长
   */
  update?(dt: number): void;
}
