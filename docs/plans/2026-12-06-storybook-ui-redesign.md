# Storybook Children UI Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the dark launcher with a bright, warm storybook playground designed for children and families, then verify and push the complete result to GitHub.

**Architecture:** Keep all game URLs, feedback workflows, analytics and deployment APIs unchanged. Introduce light platform tokens without editing the space game's independent stylesheet or its intentional dark scene. Use an unmodified local Andika display font already shipped with Sound Island, with Chinese rounded/system fallbacks; no third-party font or tracking request.

**Tech Stack:** React 19, TypeScript, CSS, inline SVG, Playwright, Vite, Git/GitHub.

---

## Validated design: 晴空绘本乐园

### Visual system

- **Atmosphere:** warm paper and pale sky, small cloud shapes, a smiling planet buddy, soft solid shadows rather than neon glows.
- **Color tokens:** page `#f5fbff`, paper `#fffdf8`, ink `#29385c`, muted `#66728c`, sky `#4a9fd8`, sunshine `#ffd85e`, coral `#e96b62`, mint `#dff5e8`, line `#d9e6ef`.
- **Type:** Andika bold for friendly Latin display, Yuanti/PingFang/YaHei fallbacks for Chinese; 15–17px card body copy and clear 44px+ controls.
- **Spacing:** 8px base scale; 24–32px card padding; 20–28px grid gaps.
- **Shape:** 18px image radius, 24–30px card/hero radius, fully rounded chips and calls to action.
- **Motion:** gentle 160–240ms hover lifts and mascot float; full `prefers-reduced-motion` support.

### Layout and interaction

1. Sticky white rounded header with the existing single sponsor link, now a warm sunshine pill.
2. Storybook welcome panel with the existing `今天玩什么？` heading, three trust badges and an original inline SVG planet buddy.
3. First game is a wide feature card; the other four form a two-column grid. At 800px and below, all cards become one column.
4. Every card keeps its real cover, introduction, highlights, age/session/control facts, play link and separate feedback trigger.
5. Feedback uses a pale panel, large stars, rounded topic chips and clear success/error states. Pending lock, focus return and local receipt behavior stay unchanged.
6. Sponsor and Privacy pages use the same paper/sky language. QR codes remain on white for scanning.
7. Empty/error/success messaging stays in place; focus indicators use dark sky blue; text colors target WCAG AA.

### File-level tasks

**Task 1 — Local assets and page metadata**
- Copy the unmodified Andika bold display font and its OFL license from `public/games/sound-island/fonts/` to `public/fonts/`; keep body text on lightweight local fallbacks.
- Update `index.html` and `public/manifest.webmanifest` theme/background colors.

**Task 2 — Home and shared platform styles**
- Modify `src/pages/Home.tsx`: add the decorative SVG and trust badges; update accent colors without changing game data or test selectors.
- Rewrite platform rules in `src/index.css`: scoped light tokens, storybook hero, responsive card grid, light feedback states, safe-area sticky header.

**Task 3 — Secondary pages**
- Rewrite `src/sponsor.css` and `src/privacy.css` with the shared light tokens.
- Keep the existing components, QR code, statements, links and route behavior intact.

**Task 4 — Documentation and verification**
- Update `README.md` and the deployment note that still describes sponsorship below the game list.
- Run `npm run check`, `npm run build`, and `npm run verify`.
- Inspect 1440/768/375 screenshots for home, feedback, sponsor and privacy; check horizontal overflow, sticky sponsorship, contrast and all existing game flows.

**Task 5 — Independent review and GitHub**
- Review the final diff for visual scope leaks into the space game and for accidental generated artifacts.
- Commit the design and implementation.
- Push all local commits to `miniluckybull/HappyJenny` and verify the remote main SHA matches local HEAD. Do not deploy production unless separately requested.
