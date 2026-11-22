# ⛩️ Kagero Spire — Smart 3D Anime Dungeon Crawler

> **An adaptive 3D anime dungeon crawler built with Three.js, React, and TypeScript, featuring procedural dungeons, pathfinding, and dynamic enemy adaptation.**[cite: 4, 19]

Built and customized as part of my interactive 3D game development work, **Kagero Spire** combines 3D dungeon exploration, custom visuals, audio, and player-behavior adaptation.

---

## ✨ What’s Inside This Project

* **3D Dungeon Engine (`dungeonEngine.ts`):** Handles the 3D scene, gameplay loop, and dungeon interactions[cite: 4].
* **3D Models & Materials (`models.ts`, `materials.ts`):** Builds 3D meshes, materials, and visual styling for the dungeon world[cite: 4].
* **Procedural Dungeon Generator (`dungeonGenerator.ts`):** Generates dungeon layouts dynamically[cite: 4].
* **Pathfinding (`pathfinding.ts`):** Guides movement and navigation across the dungeon grid[cite: 4].
* **Adaptive Engine (`adaptationEngine.ts`):** Tracks gameplay patterns and adapts encounters/challenge[cite: 4].
* **Audio & Types (`audio.ts`, `types.ts`):** Manages sound effects/audio cues and shared TypeScript definitions[cite: 4].
* **Game UI (`TitleOverlay.tsx`, `GameHud.tsx`, `MiniRadar.tsx`, `GameModal.tsx`):** Provides the title screen, HUD, mini-radar, and in-game modals[cite: 4].
* **Architecture & Reference Notes (`javaReference.ts`):** Includes notes/references comparing architecture concepts with Java/LibGDX-style dungeon systems[cite: 4].

---

## 📂 Project Structure

```text
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── metadata.json
├── .env.example
├── .gitignore
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── components/
    │   ├── GameHud.tsx
    │   ├── GameModal.tsx
    │   ├── MiniRadar.tsx
    │   └── TitleOverlay.tsx
    └── game/
        ├── adaptationEngine.ts
        ├── audio.ts
        ├── dungeonEngine.ts
        ├── dungeonGenerator.ts
        ├── javaReference.ts
        ├── materials.ts
        ├── models.ts
        ├── pathfinding.ts
        └── types.ts
