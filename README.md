# Summa · Finnish, word by word

Summa is a small web app I'm building to help me learn Finnish. Every sentence is broken into its pieces, so you can see the stem, the ending and why each word looks the way it does: *kahvilassa* is *kahvila* + *-ssa*, "in a café".

The lessons follow the chapter order of *Suomen mestari 1*, the textbook used in my evening class, so it works as a companion to the course. The sentences and word lists are written for Summa, not copied from the book.

**Try it:** https://ashambrose.github.io/summa/

## What's in it

- A path of short lessons: new words with pictures, then grammar, then a scenario that brings them together, plus a quick chapter-by-chapter quiz to find your starting point
- Exercises: pick the meaning, build the word, fill the ending, fill in the verb, spot the pieces, reply to a prompt, sound pairs, verb tables and numbers
- A colour-coded breakdown of every word, with notes you can dial back as the rules start to stick
- Listening, using your device's Finnish voice (with a one-tap switch to turn it off for the day if you're somewhere quiet)
- Over 940 sentences, checked by a second reviewer and mostly by a native speaker too

## Running it

It's plain HTML and JavaScript with no build step for the app itself. To run it on your own computer:

```
python3 -m http.server
```

Then open http://localhost:8000. Progress is saved in your browser.

The app also runs as a claude.ai artifact, where it gets a few extras: progress synced to your account, feedback sent straight to me, breaking down any new sentence you type, "Ask about this sentence", and "Explain my mistakes". Outside claude.ai those extras switch off and everything else works the same. To move your progress between the two, use **Settings → Move your progress**.

## How the sentences are made

The sentences live in `bank/src/*.txt`, written in a small format that spells out each word's pieces:

```
@ Istumme kahvilassa. = We're sitting in a café.
- Istumme | istua | we sit | Istu|mme:p4
- kahvilassa | kahvila | in a café | kahvila|ssa:ine::in
```

`bank/build.py` combines these hand-written sentences with a small set of vocab-gated templates in `bank/patterns.py`, checks that every breakdown spells its word and keeps dictionary forms consistent, applies the review verdicts in `bank/reviews/`, and compiles everything into `bank.js`. Anything still unchecked is exported to `bank/export/` for review. To rebuild:

```
cd bank && python3 build.py
```

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page layout and styles |
| `app.js` | The app |
| `ends/` | The end-of-chapter pages (the walk, the board and the story): one engine, and one file for each chapter |
| `config.js` | Settings for running outside claude.ai (feedback email, links) |
| `chapters.js`, `curriculum.js`, `data.js` | Units, rules and the path |
| `bank.js` | Built sentence bank (generated, don't edit by hand) |
| `lemma_en.js` | Dictionary-form meanings for new words |
| `map.svg` | Procedural Finnish terrain background strip |
| `bank/` | Sentence sources (`src/`), pattern templates (`patterns.py`), build script (`build.py`) and dated reviews (`reviews/`) |
| `tools/` | Helper scripts: `untaught.js` (word coverage), `candidates.py` (finding reusable sentences for new chapters), `phrases.py`, and `map.py` (needs `numpy`, `scipy`, `scikit-image`) |
| `tests/` | Build, data-integrity and app logic tests |
| `ROADMAP.md` | Planned chapters, exercises and improvements |

## Tests

```sh
sh tools/check.sh         # build, every test, and the ready-to-publish check
sh tools/check.sh draft   # the same without the publish check, while writing a chapter
```

GitHub runs the same check on every push to `main` and only publishes the site if it passes (`.github/workflows/publish.yml`). If something fails, the live site stays as it was.

- `tests/test_ends.js`: the end-of-chapter pages, and what they open. `python3 tools/play_ends.py` also plays them in a real browser (needs Playwright).
- `tests/rules.js`: one rule for each kind of mistake found in reviews so far (commas, word breakdowns, wrong options, labels, untaught grammar). Each rule is also tested on a planted mistake, to prove it works.
- `tests/answers.json`: natural answers that must be accepted and wrong ones that must not.
- `bank/AUTHORING.md`: how to write a new unit.

## Status

See [ROADMAP.md](ROADMAP.md) for what's planned next.

A personal project, built with Claude. All nine chapters of *Suomen mestari 1* are covered.
