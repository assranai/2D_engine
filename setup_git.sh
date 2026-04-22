#!/bin/bash
# Git setup for 2D physics engine

cd /e/2_D_engine 2>/dev/null || cd E:/2_D_engine || exit 1

# Set git config
git config user.email "agent@example.com"
git config user.name "AI Agent"

# Add all files
git add -A

# Stage status
echo "=== Files to commit ==="
git status --short

echo "=== Creating initial commit ==="
git commit -m "feat: initial commit - physics engine with joints and recorder

- Add PhysicsConfig for configurable physics parameters
- Add DistanceJoint, WeldJoint, WheelJoint constraints
- Add SimulationRecorder for data/collision logging
- Update ENGINEERING_STANDARDS.md for Agent development"

echo "=== Done ==="