# Photos on the site

Originals live in `images/`. The pages show smaller WebP copies from
`images/w/` and links each one to its original, which opens in the photo viewer.

| Folder | What it holds |
| --- | --- |
| `images/` | Coursework and research figures |
| `images/aplp/` | Power line peeler: model, printed parts, assembly, electronics |
| `images/cnc/` | Fusion toolpaths and fixture |
| `images/drone/` | Generative design frame |
| `images/leadership/`, `images/conferences/` | Program and conference photos |
| `images/cut/` | Parts cut out of their background, for the home, work and contact pages |
| `images/portrait.jpg` | Portrait in black and white, for the about page |
| `images/w/` | WebP copies at 480, 960 and 1600 px wide |
| `video/` | Fixture simulation, 12 s, silent, with its poster image |

## Add a photo

1. Save the original in the right folder: about 1600 px wide, under 400 KB,
   lowercase name with no spaces. GitHub treats `Photo.jpg` and `photo.jpg` as
   different files.
2. Make WebP copies with <https://squoosh.app> at 480, 960 and 1600 px wide.
   Name them `images/w/<folder>-<name>-<width>.webp`.
3. In the page it belongs to, copy a neighbouring `<a class="shot">` block. Change the
   `href`, the file names in `src` and `srcset`, `width`, `height`, `alt` and
   the caption.

To replace a photo, replace the original **and** its WebP copies.

## Photos that would help next

- The drone as it is assembled
- The milled, drilled and tapped block from the Levy shop program
- The cable stripper cutting its first cable
- Impulse turbine velocity triangles (the current MATLAB plots are broken)
- The Ashby chart from ME 46100
- The floor plan from the residential design project
