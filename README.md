# Glacier to Sea

A real-time 3D world you walk through in the browser. Follow the meltwater from an ice cave, past a canyon waterfall and an underground cistern, through a forest and ruins, down to the sea.

![Ice cave](docs/ice.jpg)

| | |
|---|---|
| ![Canyon waterfall](docs/gorge.jpg) | ![Underground cistern](docs/cistern.jpg) |
| ![Forest](docs/forest.jpg) | ![Ruins and sea](docs/ruins.jpg) |

**[Play it in the browser](https://gshs43-junyeong.github.io/glacier-to-sea/)** · A recent Chrome, Edge or Firefox, or Safari 17 or later. Made for computers with 8 GB of memory or more. The first visit downloads about 60 MB as you walk.

## What to do

The lighthouse is dark. To light it again, send the glacier's water all the way to the sea. The rest is for you to find: read the steles, look for marks, listen. Touch things or breathe on them, and grass, water and trees respond.

There is no map and no fast travel. When you come back, you start where you left off.

## Controls

| | Computer | Phone |
|---|---|---|
| Look | Drag the view, or ← → | Drag the view |
| Walk | WASD or ↑ ↓ | Arrows at the lower left |
| Run | Hold Shift, or press R to keep running | The double arrow beside ↑ |
| Touch | Click, or tap Space or E | Tap the view or the Breath button |
| Breath | Press and hold, then let go | Press and hold, then let go |
| Rubbings | Q or the button at the upper left | The button at the upper left |

## Run it yourself

```sh
python3 ship/server/serve.py 8001 site
```

Then open `http://localhost:8001`. To build the version that goes online into `dist/`:

```sh
python3 ship.py
```

`python3 ship.py --zip release` also makes two downloads that need no server: one single HTML file and one folder.

## How it is made

There are no outside 3D models, photos or recordings. Python scripts build the terrain, rock, ruins and trees and bake their light with Blender's Cycles. The browser streams the five areas and draws water, plants, weather and sound with [three.js](https://threejs.org) and hand-written shaders.

- `site/` is the world itself. `site/act/` holds everything that responds to the player, including the seven puzzles.
- [`design.md`](design.md) is the design guide that every part follows (in Korean).
- [`README.ko.md`](README.ko.md) explains building, baking, editing and testing in detail (in Korean).

## License

No license has been chosen for this repository yet. It includes three.js 0.170.0 (MIT, `vendor/three/LICENSE`) and lettering in Gowun Batang (SIL Open Font License, `site/font/OFL.txt`).
