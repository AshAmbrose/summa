# How to write a unit for Summa

For anyone adding a chapter, person or AI agent. When you finish, run `sh tools/check.sh draft`: it checks most of the rules below and says what to fix.

Summa teaches beginner Finnish (A1) to an English-speaking adult. Each sentence has a translation, two wrong translations and a word-by-word breakdown. Everything you write is reviewed by another editor, then Gemini, then a native speaker.

## Sentences
- Natural, everyday Finnish that a Finn would really say. Never write something only to fit a pattern. If you aren't sure it's natural, write a simpler one.
- Write your own. Don't reproduce Suomen mestari 1 or any other textbook, and don't use its characters (Lauri, Tuula, Kalle, Emma, Pedro, Hanna, Olga, Alex). Use names such as Liisa, Mikko, Anna, Pekka, or none.
- 3 to 8 words. Present tense. Use only grammar from earlier chapters plus what the unit teaches. `grammar-already-taught` in tests/rules.js lists when each form may first be used.
- Three levels: the first family is easiest (marked `flat`); later ones add time words, mutta, koska, questions.
- Comma before ja when it joins two complete clauses with their own subjects (Äiti on opettaja, ja isä on lääkäri), none when they share one (Syön ja juon). Source: kielitoimistonohjepankki.fi, "Pilkku päälauseiden välissä". Comma before koska, kun, että. mutta always gets one too: the older rule, which the ohjepankki ("Pilkku ja mutta, vaan") still allows, even between two words (hyvää, mutta kallista).
- Don't repeat a sentence that is in the bank: `python3 tools/lookup.py --text "herään"`.
- British English. Natural translation, not word for word. Clock times and numbers in words.

- Leave out minä, sinä, me and te when the verb ending already shows the person, unless there's a contrast ("Illalla katsomme televisiota", not "Illalla me katsomme").
- Use the order Finns use most: "menen myöhään nukkumaan". If you doubt the order, choose a different sentence.
- Stay clear of the textbook's own ideas too: change the situation as well as the words.

## Wrong translations
Exactly two per sentence, each clearly wrong for one specific reason (a different person, time, verb or noun). Never a paraphrase of the right answer, never both wrong in the same way, never something the Finnish could also mean. hän is he or she, so "he" against "she" is not a wrong answer. The Finnish present can mean the future.

## File format (one file, one unit)
```
# c5x | Title
## c5x1 | topic | flat
@ Finnish sentence. = English. || wrong 1 || wrong 2
- word | translation                         a word shown whole, already in dictionary form
- word | lemma | translation                 shown whole, but the dictionary form differs
- word | lemma | translation | seg|seg:code:label:meaning
ph 0-1 code label                            words that act as one unit (0-based positions; rarely needed)
! Title :: one or two plain sentences        a note, only where something needs explaining
? Question in Finnish? = Question in English?     a line just before @ makes that sentence a reply
```
- Define each word form that hasn't been defined earlier in the bank or in your file, right under the sentence where it first appears. Forms already in the bank can be reused without a line, but ONLY if the existing meaning fits your sentence; otherwise add a line.
- The segments must join to make the word exactly, including a capital letter at the start of a sentence.
- `-!` instead of `-` for a one-off meaning with a different lemma (ajan = I drive, not "a time").
- Look up EVERY word you use first: `python3 tools/lookup.py herään suihkussa kouluun`. If it exists, copy that breakdown (prefer the newest).

Codes you need: p1 p2 p3 p4 p5 p6 (person endings), ine (-ssa), ela (-sta), ill (into), ade (-lla), abl (-lta), all (-lle), par (partitive), gen (-n), ess (-na), pl (-t), ko (question), px1-px4 (my/your/his/our), inf (-ma- in nukkumaan), evr (-isin), gr (gradation), st (stem change).

- No plural partitives (läksyjä, kirjoja): not taught yet.
Breakdown rules (these were the most common mistakes last time)
- Gradation label shows dictionary form → this form, then softened or strengthened: `Nu|k:gr:kk → k:softened|u|n:p1`, `ha|mp:gr:mm → mp:strengthened|aa:st:as → aa|t:pl` (hampaat).
- Stem change label is old → new: `men|e:st:nä → e|n:p1`.
- Meaning goes in the 4th field with the code: `koulu|un:ill::to`, `kahvi|a:par::some`. Partitive objects: `lehte…|ä:par::(object)`.
- hän-form: the lengthened vowel is its own piece, `nukku|u:p3`. Verbs in -dä/-da have no ending there (syö, juo, käy): `- käy | käydä | goes`.
- The verb after ei/en is whole: `- syö | syödä | eat`.
- The same word must be split the same way every time.
- Nouns in -e lengthen it: `olohuon|ee:st:e → ee|ssa:ine`.
- The gloss is what the word means in this sentence, as one plain English word or phrase. Don't put guesses or grammar in it.

Use these forms:
- herään `herä|ä:st:tä → ä|n:p1`; herää `herä|ä:st:tä → ä`; heräämme `herä|ä:st:tä → ä|mme:p4`
- nousen `nous|e:st:ta → e|n:p1`; nousee `nous|e:st:ta → e|e:p3`
- pesen `pes|e:st:tä → e|n:p1`; pesee `pes|e:st:tä → e|e:p3`
- kävelen `kävel|e:st:lä → e|n:p1`; kävelee `kävel|e:st:lä → e|e:p3`
- teen `te|e:st:hdä → e|n:p1`; tekee `te|ke:st:hdä → ke|e:p3`; teemme `te|e:st:hdä → e|mme:p4`
- luen `Lue:gr:luke → lue:softened|n:p1`; lukee `luke|e:p3`; lehteä `leht|e:st:i → e|ä:par::(object)`
- puen `pue:gr:puke → pue:softened|n:p1`; pukee `puke|e:p3`

- If a phrase has two common English versions, give both in the gloss: `brushes / washes`. Don't use `ph … agr` except for adjective + noun; `neg` for en/et/ei + verb, `poss` for minulla on, `num` for number + noun, `must` for minun täytyy.

## Notes (the ! lines)
Plain English, accurate, short. State a rule only if it is always true; otherwise say "usually" or name the exception. Around one note for every three sentences. No exclamation marks, no "Great job".

## Before you finish
1. Run `sh tools/check.sh draft` from the project folder and fix everything it lists.
2. Reread each sentence as a strict Finnish teacher: endings, gradation, word order, would a Finn say it?
3. Check each wrong translation again.
4. In your file, `grep -c '^@'` must give the number of sentences asked for.
Write only your own file. Don't edit anything else, don't commit, don't push.

## Before a chapter goes live
1. Add the units to chapters.js (picture words, lesson pages, drills) and any new verbs to VERB_TABLES in app.js.
2. Gemini reviews every sentence. Save its JSON in bank/reviews/ and apply the fixes. Claude never approves its own sentences.
3. Ask a native speaker about spoken Finnish and anything Gemini is unsure of.
4. Add 20 or so natural answers, right and wrong, to tests/answers.json, typed the way a learner would.
5. Run `sh tools/check.sh`. It must end with "Ready to publish."
6. When a review finds a new kind of mistake, add a rule to tests/rules.js with a planted fault, so it can't come back.
