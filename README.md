# Lost Is a Level

[![tests](https://github.com/byafnan/lost-is-a-level-interactive-ebook/actions/workflows/tests.yml/badge.svg)](https://github.com/byafnan/lost-is-a-level-interactive-ebook/actions/workflows/tests.yml)

A small book you play, for when you feel lost about what to do next. It is set on a workbench: eight build sheets hang on a pegboard, and each one you finish puts a tool back on the wall. It takes about 30 minutes. At the end you have a build ticket: one real thing to make, who it is for and why you.

**Play it:** https://byafnan.github.io/lost-is-a-level-interactive-ebook/

![The workbench: the title on masking tape, the tool wall, and the eight build sheets](docs/screenshot.png)

The ideas come from Dan Koe's letter ["I'm 30. If you feel lost in your 20s, read this"](https://x.com/thedankoe/status/2132159151375876178). I retold them in my own words and turned each one into something you do. It is the second book on the bench, after [Fix Your Life](https://byafnan.github.io/fix-your-life-interactive-ebook/).

## What's inside

| Sheet | You do this | Tool you get back |
| --- | --- | --- |
| 1. Nothing holds still | Keep a falling tower standing by putting energy in | Hammer |
| 2. Build first, learn on the way | Race "learn everything first" against "build first", breaking through walls | Pencil |
| 3. Where you're standing | Drag a pin onto a map of trying × committing | Tape measure |
| 4. The flow channel | Keep a dot between bored and anxious for ten seconds | Spirit level |
| 5. Rest or drift? | Sort a pile of habits, and answer a beeper that goes off at a random moment | Stopwatch |
| 6. Four kinds of maker | Turn two dials (make it yours, put it out there) and spot who's who | Wrench |
| 7. Two kinds of games | Play a board to win, then play it to keep playing | Screwdriver |
| 8. The 30-minute build | Answer nine questions on a timer, circle one answer per part, and print your build ticket | Saw |

## Using it

- **Your answers stay on your device.** They are saved in the browser's local storage as you type. Nothing is sent anywhere. The only thing the page fetches is its fonts, from Google Fonts.
- **Each browser keeps its own copy.** A phone and a laptop don't share a bench, and clearing site data clears it.
- **Lights.** The switch in the top corner flips between the daytime workshop and the after-hours blueprint look. It starts with your device's setting.
- **Your ticket** can be saved as a PNG from sheet 8.
- **Start again.** At the end, *Start build no. 2* keeps your answers and lets you circle a new ticket. *Reset everything*, at the bottom of the bench (and on the end page), deletes everything the book saved: your name, answers, tools, builds and the lights setting. It asks twice before it does anything.

## Develop

The whole book is one file, `index.html`, with no build step and no dependencies.

```
git clone https://github.com/byafnan/lost-is-a-level-interactive-ebook.git
cd lost-is-a-level-interactive-ebook
python -m http.server 8765   # then open http://localhost:8765/
```

- **Tests:** open http://localhost:8765/tests/test.html. The heading shows `ALL PASS (n)` or the failures. The tests load the book in a frame and check the saved-data repair, the rules (unlocking, the map, the flow zones, the maker types, the ticket), the content (short hooks, no lines lifted from the letter, the credit) and the main flows (playing sheet 1, saving answers, the light switch, and the two-step reset). CI runs the same page in headless Chrome.
- **Where things are:** the content (sheet titles, prompts, sort cards, quiz, questions) sits in plain arrays near the top of the script. Each sheet is one function in `BUILD`. The page exposes `window.LL` so the tests can reach the rules.
- **Saved data** is one JSON object under `lostlevel.v1` in local storage. On load it is merged over the defaults, and any field of the wrong type is dropped rather than loaded. The light or dark choice is kept separately under `lostlevel.theme`.

## Deploy

Pushing to `main` runs two GitHub Actions workflows:
- `tests.yml` runs the tests in headless Chrome.
- `pages.yml` publishes `index.html` to GitHub Pages.

---

© Afnan Amirruddin. All rights reserved. Shared for viewing and learning.
