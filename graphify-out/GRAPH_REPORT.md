# Graph Report - ai-dump  (2026-12-18)

## Corpus Check
- Corpus is ~5,185 words - fits in a single context window. You may not need a graph.

## Summary
- 102 nodes · 201 edges · 10 communities (9 shown, 1 thin omitted)
- Extraction: 72% EXTRACTED · 27% INFERRED · 0% AMBIGUOUS · INFERRED: 55 edges (avg confidence: 0.91)
- Token cost: 295,971 input · 0 output

## Community Hubs (Navigation)
- Camera Render Loop
- Desktop UI Screenshot
- Frame-Diff Dart Detector
- Mobile Calibration Screenshot
- Scoring & Voice Features
- Dart Picker & Win
- Game State & Undo
- Homography Calibration
- Checkout Suggestions

## God Nodes (most connected - your core abstractions)
1. `Darts cam (single-file web app)` - 13 edges
2. `D.evaluate()` - 13 edges
3. `Darts cam UI screenshot (cam.png)` - 13 edges
4. `Darts cam mobile UI screenshot (calibration mode)` - 13 edges
5. `addDart()` - 12 edges
6. `D detector module` - 10 edges
7. `D.step()` - 9 edges
8. `Dart picker click handler` - 9 edges
9. `window.__dc test hook` - 9 edges
10. `saveG()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `D.evaluate()` --implements--> `Automatic dart scoring from camera`  [INFERRED]
  darts-cam/index.html → darts-cam/README.md
- `Settings form submit handler` --implements--> `301 / 501 / 701 games, 1-4 players`  [INFERRED]
  darts-cam/index.html → darts-cam/README.md
- `ev() evaluate turn` --implements--> `Double-out`  [INFERRED]
  darts-cam/index.html → darts-cam/README.md
- `checkout()` --implements--> `Checkout suggestions`  [INFERRED]
  darts-cam/index.html → darts-cam/README.md
- `D.resetRef()` --implements--> `Board is empty now (reference capture)`  [INFERRED]
  darts-cam/index.html → darts-cam/README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Frame to score pipeline** — darts_cam_index_loop, darts_cam_index_d_step, darts_cam_index_d_evaluate, darts_cam_index_d_locate, darts_cam_index_ap, darts_cam_index_scoreat, darts_cam_index_adddart [EXTRACTED 1.00]
- **Calibration homography flow** — darts_cam_index_cal_drag_handlers, darts_cam_index_seth, darts_cam_index_homog, darts_cam_index_solve, darts_cam_index_d_buildmask [INFERRED 0.85]
- **Turn lifecycle (throw, bust/win, commit)** — darts_cam_index_adddart, darts_cam_index_ev, darts_cam_index_win, darts_cam_index_commit, darts_cam_index_render [INFERRED 0.85]
- **Turn scoring UI group** — darts_cam_cam_player_scoreboard, darts_cam_cam_turn_panel, darts_cam_cam_turn_controls [EXTRACTED 1.00]
- **Camera detection pipeline** — darts_cam_cam_camera_view, darts_cam_cam_empty_board_reference, darts_cam_cam_calibrate, darts_cam_cam_auto_scoring_flow [INFERRED 0.85]
- **Camera calibration flow** — darts_cam_m_board_calibration, darts_cam_m_double_ring_anchor_points, darts_cam_m_dartboard_overlay, darts_cam_m_perspective_homography [INFERRED 0.85]
- **Automatic scoring loop** — darts_cam_m_empty_board_reference, darts_cam_m_auto_dart_detection, darts_cam_m_turn_panel, darts_cam_m_auto_turn_advance, darts_cam_m_manual_correction [INFERRED 0.85]

## Communities (10 total, 1 thin omitted)

### Community 0 - "Camera Render Loop"
Cohesion: 0.17
Nodes (18): ap() apply homography, Board geometry (ORD, RAD, P, CAL_B), Camera pipeline, D.buildMask(), D.debug(), D.size(), draw(), listCams() (+10 more)

### Community 1 - "Desktop UI Screenshot"
Cohesion: 0.21
Nodes (13): Calibrate Button, Camera View of Dartboard, Dartboard, Darts Pulled Status Badge, Board Is Empty Now (reference frame capture), Change Detection Against Empty-Board Reference, Game & Settings Button, Darts cam UI screenshot (cam.png) (+5 more)

### Community 2 - "Frame-Diff Dart Detector"
Cohesion: 0.30
Nodes (12): CFG settings object, D.count(), D.drift(), D.evaluate(), D.grab(), D.locate(), D.step(), Frame-difference dart detection (+4 more)

### Community 3 - "Mobile Calibration Screenshot"
Cohesion: 0.24
Nodes (13): Automatic Dart Detection when Dart Stops Moving, Auto Turn Advance on Dart Removal, Four-Point Board Calibration, Dartboard Ring Overlay on Camera Feed, Double-Ring Wire Anchor Points (20|1, 6|10, 3|19, 11|14), Empty Board Reference Frame, Darts cam mobile UI screenshot (calibration mode), Manual Score Correction (tap dart, Add dart, Undo) (+5 more)

### Community 4 - "Scoring & Voice Features"
Cohesion: 0.27
Nodes (10): commit(), Dart scoring, ev() evaluate turn, speak(), Automatic dart scoring from camera, Turn passes when darts are pulled, Checkout suggestions, Darts cam (single-file web app) (+2 more)

### Community 5 - "Dart Picker & Win"
Cohesion: 0.33
Nodes (8): addDart(), lab(), openPick(), paintK(), Dart picker click handler, push() undo stack, win(), Tap to fix / Add dart

### Community 6 - "Game State & Undo"
Cohesion: 0.31
Nodes (9): blank() new game state, D.resetRef(), Game state with undo history, newLeg(), saveG(), Settings form submit handler, undo(), Board is empty now (reference capture) (+1 more)

### Community 7 - "Homography Calibration"
Cohesion: 0.39
Nodes (6): Calibration pointer drag handlers, homog(), Homography board calibration, setH(), solve() Gaussian elimination, SV() localStorage save

### Community 8 - "Checkout Suggestions"
Cohesion: 0.67
Nodes (3): checkout(), Checkout tables SET / DBL, render()

## Ambiguous Edges - Review These
- `Camera View of Dartboard` → `Change Detection Against Empty-Board Reference`  [AMBIGUOUS]
  darts-cam/cam.png · relation: conceptually_related_to

## Knowledge Gaps
- **6 isolated node(s):** `LS() localStorage load`, `Checkout tables SET / DBL`, `Game & Settings Button`, `Voice Announcement Toggle`, `Voice Score Callout Toggle` (+1 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 9 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Darts cam (single-file web app)` connect `Scoring & Voice Features` to `Camera Render Loop`, `Frame-Diff Dart Detector`, `Dart Picker & Win`, `Game State & Undo`, `Homography Calibration`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `D.evaluate()` (e.g. with `Frame-difference dart detection` and `Automatic dart scoring from camera`) actually correct?**
  _`D.evaluate()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `LS() localStorage load`, `Checkout tables SET / DBL`, `Game & Settings Button` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `D.evaluate()` connect `Frame-Diff Dart Detector` to `Camera Render Loop`, `Scoring & Voice Features`, `Dart Picker & Win`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Why does `addDart()` connect `Dart Picker & Win` to `Camera Render Loop`, `Frame-Diff Dart Detector`, `Scoring & Voice Features`, `Game State & Undo`, `Checkout Suggestions`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Camera View of Dartboard` and `Change Detection Against Empty-Board Reference`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._