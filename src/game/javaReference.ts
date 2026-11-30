export const JAVA_LIBGDX_BLUEPRINT = `// Kagero Spire — LibGDX + SquidLib + gdx-ai Reference Architecture
package com.kagero.dungeon.ai;

import com.badlogic.gdx.ai.fsm.DefaultStateMachine;
import com.badlogic.gdx.ai.fsm.State;
import com.badlogic.gdx.ai.msg.Telegram;
import com.badlogic.gdx.ai.pfa.DefaultGraphPath;
import com.badlogic.gdx.ai.pfa.indexed.IndexedAStarPathFinder;
import squidpony.squidgrid.mapping.DungeonGenerator;
import squidpony.squidmath.RNG;

// 1. Adaptive Procedural Dungeon Generation (SquidLib)
public class AdaptiveDungeonBuilder {
    public char[][] buildFloor(int width, int height, long seed, PlayerProfile profile) {
        RNG rng = new RNG(seed);
        DungeonGenerator gen = new DungeonGenerator(width, height, rng);

        // Bias dungeon topology based on learned player signature
        if (profile.getFireRatio() > 0.35f) {
            gen.addCorridors(85); // Narrower choke points counter Fire AoE
        } else if (profile.getRangedRatio() > 0.34f) {
            gen.addBoulders(DungeonGenerator.ALL, 18); // Cover monoliths counter Ranged
        } else {
            gen.addDoors(20, true);
        }
        return gen.generate();
    }
}

// 2. Enemy Finite State Machine (gdx-ai)
public enum EnemyState implements State<DungeonEnemy> {
    PATROL() {
        @Override public void update(DungeonEnemy e) {
            if (e.canSeePlayer()) e.fsm.changeState(CHASE);
            else e.wanderAlongPatrol();
        }
    },
    CHASE() {
        @Override public void update(DungeonEnemy e) {
            if (e.getHpRatio() < 0.28f) { e.fsm.changeState(FLEE); return; }
            if (e.inAttackRange()) { e.fsm.changeState(ATTACK); return; }
            e.followAStarPath(e.getPlayerCell());
        }
    },
    ATTACK() {
        @Override public void update(DungeonEnemy e) {
            e.chargeWindupTelegraph();
            if (e.windupComplete()) {
                e.executeAttack();
                e.fsm.changeState(e.isRanged() ? COVER : CHASE);
            }
        }
    },
    COVER() {
        @Override public void update(DungeonEnemy e) {
            e.moveToNearestCoverCell();
            if (e.cooldownReady()) e.fsm.changeState(CHASE);
        }
    },
    FLEE() {
        @Override public void update(DungeonEnemy e) {
            e.retreatFromPlayer();
        }
    };

    @Override public void enter(DungeonEnemy e) {}
    @Override public void exit(DungeonEnemy e) {}
    @Override public boolean onMessage(DungeonEnemy e, Telegram msg) { return false; }
}

// 3. Adaptive Profile & Resistance Engine
public class AdaptationEngine {
    public AdaptationWeights compute(PlayerProfile p, int floor) {
        AdaptationWeights w = new AdaptationWeights();
        float scale = Math.min(1f, 0.45f + (floor - 1) * 0.16f);
        if (p.getFireRatio() > 0.35f) w.fireResist = Math.min(0.58f, p.getFireRatio() * scale);
        if (p.getRangedRatio() > 0.34f) w.rangedResist = Math.min(0.58f, p.getRangedRatio() * scale);
        if (p.getMeleeRatio() > 0.48f) w.meleeResist = Math.min(0.52f, p.getMeleeRatio() * scale);
        return w;
    }
}`;
