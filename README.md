# 2D Physics Engine React App

这是一个基于 React 和 TypeScript 开发的轻量级 2D 物理引擎可视化系统。该项目旨在展示从零开始实现的物理引擎核心概念（如刚体动力学、碰撞检测、约束求解、关节连接等），并通过 React + Canvas 提供了直观的交互演示。

## 快速导航
为了辅助后续开发者进行迁移、本地部署与二次开发，所有相关的说明文档已经被集中和分类至 `docs/` 目录：

1. [**本地运行与部署指南** (`docs/LOCAL_SETUP.md`)](./docs/LOCAL_SETUP.md)
   * 包含如何在本地环境中运行该可视化系统、依赖安装和基本脚本命令。 
2. [**系统架构与可视化说明** (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)
   * 包含 React 前端架构设计、Canvas 渲染层逻辑、以及如何改造或新增一个物理仿真场景。
3. [**物理引擎核心说明** (`docs/PHYSICS_ENGINE.md`)](./docs/PHYSICS_ENGINE.md)
   * 包含物理引擎的数学基础、核心模块（RigidBody, Solver, Collision 等）的职能划分及实现原理。

## 技术栈

*   **前端框架**: React 18
*   **构建工具**: Vite
*   **开发语言**: TypeScript
*   **样式方案**: Tailwind CSS
*   **数学与物理计算**: 纯 TypeScript 独立实现（不依赖 Box2D 等外部库）
*   **可视化方案**: HTML5 Canvas API

## 核心特性

- ✅ **刚体动力学**: 支持位置、速度、加速度的数值积分（基于半隐式欧拉法）。
- ✅ **广义碰撞检测**: 基于 GJK 算法与 EPA 算法，支持任意凸多边形和圆形的碰撞检测及穿透深度计算。
- ✅ **基于 Sequential Impulse 的求解器**: 支持迭代求解接触约束，包括摩擦力与弹性恢复。
- ✅ **关节约束系统**: 现已支持 旋转副（Revolute Joint）、平移副（Prismatic Joint）和 鼠标弹簧交互（Mouse Joint）。
- ✅ **可视化场景系统**: 内置了受力落体、摩擦堆叠、单摆、平移副 等多个场景，可一键切换调试。

## 开源协议

本项目按照 MIT 开源协议发布，可自由使用和修改。
