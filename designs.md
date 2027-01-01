# Crab Times design guide

Read this before changing how the app looks. If a design choice changes, change it here too.

## The idea

A calm ocean scene that answers one question: is now a good time to go crabbing?

1. **Show, don't tell.** Use a picture, a color or a number before a sentence. Longer facts go behind "•••" or on a second page.
2. **One big thing per screen.** On the Tide screen it is the tide height.
3. **Things move only when you move them.** Nothing shuffles while you drag.
4. **Cute, not a park pamphlet.** Friendly crabs with big eyes. No field-guide drawings.
5. **Safety beats cute.** Dangerous surf is always red and always has a warning picture.

## Where it stands

| Screen | Look |
| --- | --- |
| Tide | New look: sky, week-long tide line, crab handle, glass card |
| My spots | To do: each spot becomes a small scene with its own sky, tide and crab rating |
| Map | To do: dark map at night, light map by day |
| Week, Crabs | Ocean colors; no new look planned yet |
| Color modes | Later. See below |

## Color

### Ratings

These colors only ever mean a rating. Never use them for buttons or decoration.

| Rating | Color | Picture |
| --- | --- | --- |
| Best | `#35dfc1` | 3 crabs |
| Good | `#c4f5e8` | 2 crabs |
| Fair | `#ffd98a` | 1 crab |
| Slow | `#a3b6c8` | no crabs |
| Skip, unsafe | `#cf4030` (as text on blue: `#ffb3a6`) | wave |

Always show the picture or a word with the color, so it works for people who can't tell the colors apart.

### Ocean

| Use | Color |
| --- | --- |
| Page | `#0b4a7d` |
| Card | `#135f9b` |
| Navigation, dark areas | `#07355e` |
| Dark text on white | `#0a2c4d` |
| Soft text on blue | `#cfe2f3` |
| Tide water, top to bottom | `#2b66aa` to `#114a8c` |
| Tide page below the water | `#114a8c` to `#0a2f66` |
| Map sea, shallows, land, sand | `#86c3e8`, `#bfe0f3`, `#f3ead2`, `#d9b88a` |

Main buttons are white with dark text. No forest green.

### Sky

The sky matches the time picked, using that spot's real sunrise and sunset. It blends into dusk over the 80 minutes on each side of them.

| Time | Top | Middle | Bottom |
| --- | --- | --- | --- |
| Night, with stars | `#0a1538` | `#16265c` | `#2b4382` |
| Sunrise and sunset, with a glow | `#2c5fc4` | `#9a8cc6` | `#f5ad80` |
| Day | `#1f66c9` | `#4393e0` | `#86c3ef` |

### Color modes (later)

The app needs more color modes, because blue on blue can be hard to see in bright sun. Not built yet. When it is:

- Let people choose the mode themselves.
- Include a bright-sun mode: light background, dark text, thicker tide line, no see-through cards.
- Ratings keep their meaning and their pictures in every mode.
- Put colors in one shared place first. Today many are written directly in `app/app.html`.

## Tide screen

- **The tide line is the slider.** One line runs through all 7 days, with 30 hours in view. Past tide is faded.
- **The crab is the handle.** It rides the line and wiggles until the first drag. Holding near an edge rolls into the next day.
- **Good times glow on the line** in their rating color, with crabs, time and height above.
- **The glass card** shows the rating, the tide height, an up or down arrow, the next high or low, and when the good time ends.
- **Three small tiles** show sinker weight, soak time, and current or waves.
- **"Now" button** appears whenever another time is picked.

## Shared parts

- **Glass card:** white at 12%, thin white edge at 22%, 28px corners.
- **Tile:** white at 10%, 20px corners.
- **Big number:** 60px, light weight, small unit beside it.
- **Text:** the phone's own system font. Nothing smaller than 11px.
- **Signs:** round pictures with one word. Filled means it helps; outline means it doesn't; red means danger.
- **Crabs:** drawn in `app/crab-art.js`. Use `cute()` for characters and the small crab icon for ratings.

## iPhone feel

- Floating tab bar: Map, Week, Tide, Crabs, My spots. Tapping the open tab goes to the top.
- Round back button, swipe from the left edge to go back, sheets that pull down to close.
- The map panel starts small and pulls up for more.
- Tap targets are 44px where possible.
- Respect Reduce Motion, and keep every slider usable with a keyboard and VoiceOver.

## Inspiration

Apple's Tides app for Apple Watch: one big number, a sky that matches the hour, a tide line you follow through the week. We borrow the ideas, never Apple's artwork, icons or name.
