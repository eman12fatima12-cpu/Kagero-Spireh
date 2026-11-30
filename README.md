# Kagero Spire

**15-Level Adaptive 3D Action Dungeon & Escape**

Kagero Spire is a browser-based 3D action dungeon crawler and escape game built with **TypeScript** and **Vite**, featuring Progressive Web App (PWA) support and offline playability.

🔗 **Live Demo:** [Play Kagero Spire](https://eman12fatima12-cpu.github.io/Kagero-Spireh/)

---

## Features

- **15 Unique Stages:** Progress through 15 distinct levels ranging from *Sunken Moss Crypt* and *Obsidian* to *Shadowmoon*, *Celestial*, and *Apex*—complete with special boss/challenge stages.
- **Dynamic World Atmospheres:** Customize the visual theme with 7 atmosphere presets (*Biome Auto*, *Neon*, *Crimson*, *Cyber*, *Emerald*, *Golden*, and *Arctic*).
- **Procedural Dungeon Layouts:** Choose between multiple dungeon generation styles (*Rooms / Vault Halls*, *Maze / Labyrinth*, *Cave / Cavern*, and *Serpent / Cyclical*) with shareable seeds.
- **Custom Warrior Profile & Score Tracking:** Personalize your warrior name and track your best score locally.
- **PWA & Offline Support:** Play in full screen or install/download the game directly as a Progressive Web App.

---

## Tech Stack

- **Language:** TypeScript (~98.9%)
- **Build Tool & Bundler:** Vite
- **Package Manager:** Bun
- **Platform:** Progressive Web App (PWA)
- **Deployment:** GitHub Pages

---

## Project Structure

```text
├── src/               # Core 3D game logic, rendering, and UI components
├── index.html         # Entry HTML and PWA metadata
├── package.json       # Project dependencies and build scripts
├── tsconfig.json      # TypeScript compiler configuration
├── vite.config.ts     # Vite and PWA build settings
└── .env.example       # Environment variable template
