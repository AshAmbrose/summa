# Roadmap

What's planned for Summa, roughly in order. Feedback from real learners turns into work here.

## Next
- End-of-chapter pages for chapters 3 to 9, with a slightly harder walk
- **Penalise extra content words in translation check.** Extra words that aren't in the Finnish (beyond the wrong-person and wrong-option checks now in place) can still slip past word-by-word matching.

## Exercises
- Write the question (given the answer, write the question that fits)
- True or false
- Read and fill in a form
- Finnish-only definitions
- More number practice

## Ideas to try
- More variety in number sentences: when building the bank, add copies of sentences like *Tämä on huone numero viisi* with other numbers the learner already knows (only where the number keeps its basic form)
- Show the dictionary form (root) under each word in a sentence

## Later
- Install as an app on Android (PWA, then possibly Google Play)
- Optional "Explain my mistakes" outside claude.ai with your own API key
- Progress that syncs between devices

## Recently finished
- End-of-chapter pages for chapters 1 and 2: a walk past every unit, a word board and a story. Each lights a lantern, and all three open the next chapter
- Nothing goes live until every check passes: GitHub tests each push to main before publishing
- One-command check (tools/check.sh) with a rule for every recurring content mistake, and a writing guide for new chapters
- Translation check accepts far more everyday wordings (synonyms, clock times like 4:30, have to / must), and catches wrong numbers and swapped halves. tests/answers.json holds over 400 fair answers that must pass
- Chapter 9, First day at work: 8 units and 158 sentences, all checked by Gemini: jobs and the office, the whole thing with -n, words like kokous, to whom and from whom, verbs that get stronger, with me and about you, and lunch with colleagues
- Chapter 8, Housewarming party: 8 units and 158 sentences, all checked by Gemini: food and the table, kahvi on kuumaa, order numbers and dates, behind and under, good wishes, how things look and taste, and asking the way by phone
- Chapter 7, Visiting another town: 8 units and 160 sentences, all checked by Gemini: places and transport, words like huone, nainen and uusi, here and there, on hauskaa matkustaa, the first past forms, and checking in at a hotel
- Chapter 6, A new home: 8 units and 160 sentences, all checked by Gemini: rooms and furniture, kinds of homes, the place endings, what's in the room, this and that, commands, and booking a sauna slot by phone
- Chapter 5, An ordinary day: 8 units and 160 sentences, all checked by Gemini: daily routine, the five verb types, telling the time, want to / can / have to, and making plans in spoken Finnish
- Translation check follows the app's own translation, so idioms and temperatures (minus ten, ten below zero) no longer need a word-for-word answer; swapped places and an added "not" are caught
- Everyday phrases count as the same in translations (thanks / thank you / many thanks, bye / goodbye, hi / hello), and the Reply exercise now says what you want to say, so only one answer fits
- Translation check fixes: never accept a sentence's own wrong options (`it.alts`), catch wrong pronouns/possessives/persons across the whole sentence, and accept fair answers like *"have boots on"* and gender-swapped *hän* translations
- Mobile layout fix: stack long Numbers drill answer buttons one per row with `overflow-wrap: anywhere` so long Finnish numbers never overflow
- Chapter 4, Me and my family: 8 units and 163 sentences, all checked by Gemini or Karoliina, with partitive, minulla on and pitää rule cards, a colours-and-clothes sort, and verb tables for pitää, rakastaa and etsiä
- Chapter-ordered placement quiz that starts you at the first unit where you make a mistake
- Expanded Chapters 1–3 so every unit has at least 10 sentences with no untaught words
- Consistent `olla` breakdowns everywhere, and clearer `mikä` (*mitä / missä / mistä*) notes
- Slimmed `bank.js` by deduplicating rule explanations, plus automated build and app tests
