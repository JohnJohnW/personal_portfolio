<p align="center">
  <img src="readme/name.svg" width="100%" alt="John Wynter, set in characters that flicker and tear">
</p>

```
 personal_portfolio                         johnjohnw.github.io/personal_portfolio
 ---------------------------------------------------------------------------------
 Information Technology graduate and law student. Xuzhou, China.

 Nothing on the site is an image. Every figure is a small 3D model raymarched
 on the GPU and printed in characters, sixty times a second.
 No framework, no build step, no dependencies.
```

**Live:** https://johnjohnw.github.io/personal_portfolio/

<p align="center">
  <img src="readme/arm.svg" width="100%" alt="A robot arm drawn in characters lifts a ball and lets it bounce, then lifts a block and lets it slam">
</p>

That is the arm from the top of the page, running the same code. On the site it
follows your cursor. Hold the mouse button and it closes its gripper on whatever
is under it, and letting go drops or throws it. On a phone, tap something and
the arm goes and picks it up, then tap anywhere else and it carries it there and
puts it down. The ball bounces, the ring rolls, and the steel block lands dead
and makes the arm slower while it is carrying it. An Android phone buzzes as
the hand takes hold, lets go, and as things land. An iPhone has no vibration
for a page to use, but it gives a tick for each tap.

## How a figure gets printed

```
                               +-------------------------------+
  js/scenes.js                 |  pass 1                       |
  a signed distance field      |  raymarch the figure into a   |
  for each figure, and the --> |  small texture, 2 x 3 samples |
  maths that moves it          |  to every character cell      |
                               +---------------+---------------+
                                               |
                                               v
                               +-------------------------------+
  js/glyph.js                  |  pass 2                       |
  the ramp, and how much ink   |  one pixel per cell decides   |
  each character puts in six   |  its character: by shape where|
  parts of its cell        --> |  an edge runs through it, by  |
                               |  brightness everywhere else   |
                               +---------------+---------------+
                                               |
                                               v
                               +-------------------------------+       =xo@@@@#xx
                               |  pass 3                       |      HMMMMMMM@MHH
  a sheet of glyphs cut from   |  one point sprite per cell    |      @MMMMMMMH000
  the page font            --> |  draws that character, pushed | -->  oMMMMMMMSxxx
                               |  about by the cursor          |       ~x@#MMMOoo+
                               +-------------------------------+
```

All three passes stay on the GPU. Nothing is read back, so a frame costs the
main thread next to nothing.

Picking a character by brightness alone treats it as a grey pixel, and edges
come out soft. Pass 2 follows Alex Harri's "ASCII characters are not pixels":
it compares the six samples in a cell with where each character actually puts
its ink, so the edge of a link prints as `[` or `|` or `/` instead of a
mid-grey `+`. Cells with no edge through them keep the ramp, twenty
characters, thinnest to densest:

```
 dark   .`,:;-~=+*ox0OSH#M@   light
```

Press `R` on the site to drop the shape matching and use the ramp alone, swap
it for a longer one, a sharper one, or one made of ones and zeroes, or break a
short one up with an ordered dither, like an old 1-bit screen.

## What is on the page

```
 the arm       two links and a gripper on a bench, with three things to pick up.
               each joint is driven like a motor, with a top speed and a limit
               on how hard it can pull away or brake, so it never snaps. to reach
               the other side it swings over the top and straightens on the way.

 the name      set in a display face off screen, read back as coverage per cell
               and drawn from the dense end of the ramp. the fill drifts, cells
               flicker, and every few seconds a band of rows tears sideways.

 the others    a hummingbird, a bee, and two hands that close the gap while you
               type in the contact form. characters part around the cursor, and
               a click sends a ring out through them.

 the sketches  every project gets a small animated drawing of what it does.
               an ownership chart, controls being ticked off, detection boxes.
               one short function each, in js/sketches.js.

 the chimes    the bilingual toolkit (translations can also be toggled on), hanging off a rail at the
               foot of the page. each thread is a verlet chain with a character
               per node. the cursor and the wind push them about and they ring.

 the replay    mandate's security lab, played back on its card like a terminal.
               fourteen attacks, each tried against four setups from no guards
               to the full product, with the two on-chain reverts linked.

 the board     regulatory dates and guidance targets, counted down in brisbane time like a
               departures board. a date stays up for a few weeks once it has
               passed, then drops off.
```

## In a terminal

```
curl -sL johnjohnw.github.io/personal_portfolio/john.txt
```

The whole site again as plain text, name and all, 74 columns wide. There is an
`llms.txt` next to it for anything that reads sites on someone's behalf. Both
are written from `js/data.js` by `node text/build.mjs`, so run that after
changing the content.

<p align="center">
  <img src="readme/chimes.svg" width="100%" alt="Chinese characters hanging on threads like wind chimes, swaying">
</p>

## Keys

| key | does |
| --- | --- |
| `R` | cycle the characters: shape, standard, letters, sharp, binary, dither |
| `I` | invert the colours, spreading out from the cursor |
| `S` | sound, and on a phone vibration, on or off |

The same three are in the bar along the bottom of the page. Sound needs one
click or key press first, because browsers insist.

Without WebGL the figures are left out, the chimes fall back to a 2d canvas,
and the rest of the page carries on. With `prefers-reduced-motion` set,
everything is drawn once and stays still.

## Running it

There is nothing to install. Serve the folder with whatever is to hand:

```
python -m http.server 8000
```

Opening `index.html` straight off the disk will not work, because the scripts
are ES modules.

## Finding your way around

```
 .
 |-- index.html
 |-- css/style.css
 |-- js/
 |   |-- main.js        fills in the page and runs the render loop
 |   |-- data.js        all of the content
 |   |-- glyph.js       ramps, the glyph sheet, 2d and WebGL sprite drawing
 |   |-- scenes.js      the four figures: shader source, and how they move
 |   |-- plate.js       runs a figure and prints it as characters
 |   |-- name.js        the name in the hero
 |   |-- sketches.js    one small drawing per project
 |   |-- strands.js     the wind chimes
 |   |-- lab.js         the security lab replay, loaded when it is opened
 |   `-- sound.js       how they ring, and the thud of things landing
 |-- text/build.mjs     writes john.txt and llms.txt from the content
 |-- fonts/             Departure Mono, the pixel face for the small print
 `-- readme/            the pictures on this page and the script that makes them
```

The structured content and bilingual toolkit live in `js/data.js`; the introduction lives in `index.html`. A project's `sketch` names the drawing it
gets, so a new project is one entry there and, if you want it, one function in
`js/sketches.js`.

To change a figure, edit its `map()` in `js/scenes.js`. Joint positions and
rotations are worked out in js and written into the shader as plain numbers.
Leaving that arithmetic in GLSL made the shaders take seconds to compile.

## About the pictures on this page

GitHub will not run scripts in a README, so the three pictures above are SVG
files with the characters baked in as text. They are not screenshots.
`readme/build.html` makes them from the code the site itself runs. It
raymarches the arm and turns each frame into characters, and it runs the name
plate into a grid of text the same way. The chimes are the one cheat: here
they only sway, where the real ones have physics. Serve the repo, open that
page, and save what it gives you.

## Credits

The labels, the status bar and the board are set in
[Departure Mono](https://departuremono.com) by Helena Zhang, under the SIL Open
Font License, which is in `fonts/`. The rest of the text is IBM Plex.

## Deploy

GitHub Pages, straight from the root of `main`.

```
      |
      |
  //\(oo)/\\      "With great power comes great responsibility."
```
