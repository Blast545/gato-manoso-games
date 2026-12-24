# The artwork of Brass

Every picture in `src/games/brass/art/` is our own: modelled in the scripts here and rendered with
[Blender](https://www.blender.org), which comes as a Python package. Nothing is copied from the
published game, and nothing should be: match its mood, not its drawings.

| Script | Makes |
| --- | --- |
| `kit.py` | materials, shapes, lights and the camera, used by the others |
| `pieces.py` | the industries, barrel, cubes, boat and engine |
| `views.py` | the start screen and the five scenes on the town cards |
| `land.py` | the country under the map |
| `finish.py` | adds smoke and mist, and writes the `.webp` files |

```bash
uv venv --python 3.13 /tmp/blender && uv pip install --python /tmp/blender/bin/python bpy pillow
py=/tmp/blender/bin/python; out=/tmp/brass-art; mkdir -p $out/pieces
npx esbuild scripts/brass-art/layout.ts --bundle --platform=node --log-level=error | node > $out/layout.json
cd scripts/brass-art
$py pieces.py $out/pieces
$py views.py $out
$py land.py $out/layout.json $out/land.png 1.25
$py finish.py $out ../../src/games/brass/art
```

On four cores the whole set takes about a quarter of an hour. `pieces.py` and `views.py` take names
to render only some; `SCALE=0.5` makes the views smaller for a first look, and so does the last
argument of `land.py`. **After moving a town or a route in `mapLayout.ts`, render the land again**:
its houses stand clear of both. A new picture also needs a line in `brass/index.html`, which keeps
it for offline play.
