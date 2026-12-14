# Summa · Finnish, word by word

Summa is a small web app I'm building to help me learn Finnish. Every sentence is broken into its pieces, so you can see the stem, the ending and why each word looks the way it does: *kahvilassa* is *kahvila* + *-ssa*, "in a café".

The lessons follow the chapter order of *Suomen mestari 1*, the textbook used in my evening class, so it works as a companion to the course. The sentences and word lists are written for Summa, not copied from the book.

**Try it:** https://ashambrose.github.io/summa/

## What's in it

- A path of short lessons: new words with pictures, then grammar, then a scenario that brings them together
- Exercises: pick the meaning, build the sentence, fill the ending, sound pairs, verb tables, numbers
- A colour-coded breakdown of every word, with notes you can turn down as you learn the rules
- Listening, using your device's Finnish voice
- About 880 sentences, each checked by a second reviewer, and most also by a native speaker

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

`bank/build.py` turns these into `bank.js`, checks every breakdown spells its word, and applies the review verdicts in `bank/reviews/`. Sentences that haven't been checked are exported for review. To rebuild:

```
cd bank && python3 build.py
```

## Files

| File | What it is |
| --- | --- |
| `index.html` | Page layout and styles |
| `app.js` | The app |
| `config.js` | Settings for running outside claude.ai (feedback email, links) |
| `chapters.js`, `curriculum.js`, `data.js` | Units, rules and the path |
| `bank.js` | Built sentence bank (generated, don't edit by hand) |
| `lemma_en.js` | Dictionary-form meanings for new words |
| `map.svg` | Procedural Finnish terrain background strip |
| `bank/` | Sentence sources, build script (`build.py`) and dated reviews |
| `tools/` | Helper scripts (`untaught.js`, `phrases.py`, and `map.py` which needs `numpy`, `scipy`, `scikit-image`) |
| `tests/` | Automated build and app logic tests |
| `ROADMAP.md` | Planned chapters, exercises and improvements |

## Tests

```
python3 -m unittest discover -s tests
node --test tests/test_app.js
```

## Status

See [ROADMAP.md](ROADMAP.md) for what's planned next.

A personal project, built with Claude. Chapters 1 to 3 of the course are done; more follow as my class works through the book.
