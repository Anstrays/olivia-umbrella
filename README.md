# Olivia Umbrella

A three-lane running game for the browser. Olivia has a baby on one arm, an umbrella in her other hand and a cop to catch. Dodge oncoming cars, bounce the bullets back with an umbrella, and catch the golden one to ram the cop.

**Play: https://anstrays.github.io/olivia-umbrella/**

![Olivia Umbrella](cover.png)

## Controls

| | Phone | Keyboard and mouse |
|---|---|---|
| Change lanes | Swipe left or right | Arrow keys, or A and D |
| Open the umbrella | Tap, hold for bursts | Space or click, hold for bursts |
| Pause | Pause button | P or Esc |
| Sound | Sound button | M |

Red bullets can't be blocked, so dodge them. Open the umbrella at the last moment for a perfect block, which hits harder.

## Code

Plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

- `art.js`: characters, cars and props, drawn as SVG
- `city.js`: house fronts, shops and wall paintings
- `view.js`: canvas renderer for the street and everything on it
- `ui.js`: menus, icons and upgrade cards
- `voice.js`: her shout in the opening, three short clips
- `game.js`: rules, controls and sound


All characters are fictional. The shout is a synthetic voice made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0).
