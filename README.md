# FermiFables

About how many? A daily estimation puzzle in the spirit of Enrico Fermi: get the answer to the nearest power of ten from a few rough facts. Each puzzle has four choices, all powers of ten, smallest first. One is right, and each of the other three is exactly what a named slip produces: a missing unit conversion, bits for bytes, a day for a year, an area treated like a length, everything assumed to happen at once. It is on the Professional Skills shelf, and is built on [FablesCore](https://github.com/Collegeville/FablesCore).

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play FermiFables](https://collegeville.github.io/FermiFables/).

## Concepts

| Concept | Puzzles about | Common slips |
| --- | --- | --- |
| Everyday quantities (`everyday`) | Heartbeats, breaths, walking, showers, hair | Hours for minutes; a rate per second for per minute; one day for the whole period |
| Time and work (`time`) | Typing, reading, commuting, rendering, walking the equator | Leaving the answer in minutes; forgetting that machines share the work; assuming it all happens at once |
| Data and computing (`data`) | Streaming, downloads, photos, network copies | Bits for bytes (× 8); skipping a kilo-mega-giga-tera step (× 1,000) |
| Money (`money`) | Coffee, power bills, fuel, saving, everyone chipping in | Cents for dollars; a month for a year; a million for a billion |
| Science sizes (`science`) | Thunder, light, molecules, tiles, crowds | Kilometers for meters; areas converted like lengths; multiplying where you should divide |
| Mixed (Sunday capstones) | Lifetimes, a walk to the Moon, a nation's showers, typing a library | Several of these at once |

Every puzzle ends with a one-line moral and a link to the source of each fact it uses. Players get two tries.

## Preview

In GitHub Desktop, choose **Repository > Show in Finder** and double-click `index.html`. Add `?date=2026-12-10` to the end of the address to play another day; the bank covers 2026-12-09 through 2027-03-14. To read every puzzle with its answer and explanation, double-click `review.html` instead.

## How the puzzles are made and checked

Nothing is typed as an answer: everything is computed, and every answer is computed at both ends of its facts.

- **Facts.** `data/facts.json` holds the 20 facts the puzzles use (heart and breathing rates, walking and typing speeds, showerhead flow, household electricity, miles driven, fuel economy, streaming data, populations, distances, the speeds of light and sound, Avogadro's number). Each has a low and a high value, a public source (Wikipedia, EPA, EIA, FHWA, Netflix) and the date it was checked against the source page. Where a source gives one typical figure, the range is that figure ± 20%. Exact definitions (60 seconds a minute, 8 bits a byte) are not listed.
- **Templates.** `tools/templates.js` has 24 templates across the five concepts at levels 1 to 3, and 4 Sunday capstones. Each draws a few stated values (a distance, a price, a number of years), names the facts it uses, and works out the answer. Each lists its slips: a named mistake and the number it produces.
- **The checker.** `tools/check.js` works out the answer at every combination of the low and high ends of the facts. It keeps a draw only if that whole range falls inside one power of ten, with a 10% margin from the boundary, so the right choice is right whatever the true value is within its range. A slip that could land on the right power of ten is never used. The wrong choices are three slips with different powers of ten, next to the answer where possible. Over the whole bank the right answer is first, second, third and last about equally often. The build prints how many draws each check rejected (143 in the first edition).
- **Explanations** show the chain of rough steps, the range of the answer, and the slip behind each wrong choice. When a value rounds up in a way that looks wrong (44 seconds to "about 100"), the explanation says why: on a power-of-ten scale, the halfway point between 10 and 100 is about 32.
- **The builder.** `node tools/build-bank.js` (or ask Claude to) plans the weeks, makes every slot, and writes `puzzles/bank.js`. It needs only Node.
- **Weeks.** Each week takes two templates from each of levels 1, 2 and 3, spread over the concepts, and climbs from Monday to Saturday by difficulty; Sunday is a capstone that mixes several ideas. In the daily track a template returns only after two weeks, with new values, and no two puzzles anywhere in the bank are alike.
- **Difficulty** is scored from the template's level, the steps in its chain, and how far the answer is from everyday sizes.
- **The bank** starts on launch day, Wednesday 2026-12-09: launch week runs Wednesday to Sunday (its Monday and Tuesday puzzles are held for 2027-03-22 and 23), then thirteen full weeks from Monday 2026-12-14 through 2027-03-14, 96 daily puzzles, plus the two held ones (98 in all), and 100 Unlimited puzzles: four from each template and one from each capstone. `test/fixtures/bank-v1.json` pins the first edition: later editions append weeks and Unlimited puzzles and never change a published puzzle, its ID or its number. **Every day is filled only through 2027-03-14**; after that, FablesCore replays the collection on days without a new puzzle, until more weeks are added.

To add puzzles: add facts (with a source and a checked date) and templates, append a new block of weeks and Unlimited slots after the last ones (as CodeFables' editions do), rebuild, and pin the old bank in a new fixture.

## Sources

- The method: Enrico Fermi's estimates, as taught in Lawrence Weinstein and John A. Adam, *Guesstimation: Solving the World's Problems on the Back of a Cocktail Napkin* (Princeton University Press, 2008).
- The facts: one public source per fact, listed in `data/facts.json` and linked from every puzzle that uses it.

## Publishing

`.github/workflows/publish.yml` runs just after midnight US Central every day, on every push to `main`, and on demand. It runs the tests, builds `dist/` with `tools/build-site.js`, and deploys to GitHub Pages. Only daily puzzles through today are published, so tomorrow's answers cannot be read from the site.

## One-time settings

On the GitHub website, in this repo:

1. **Settings > Pages > Source:** choose **GitHub Actions**.
2. **Settings > Actions > General > Workflow permissions:** tick **Allow GitHub Actions to create and approve pull requests**, so the FablesCore update workflow can open pull requests.

## FablesCore

The `fables-core` folder is a copy of FablesCore (see `fables-core/VERSION`). The **Update FablesCore** workflow checks weekly for a newer release and opens a pull request with it.

## Decisions

- The checker is JavaScript, like the rest of the game: Fermi answers need ordinary arithmetic, not exact fractions or algebra, so no Python is needed.
- Choices are powers of ten, smallest first, in words up to the trillions ("About 10 million liters") and as powers above that ("About 10²⁶ molecules").
- The household count was left out: the US Census figure could not be read from a source page, so the "people instead of households" slip is not used yet.
- Two tries per puzzle.
- The color is a deep olive, unlike any other Fables game; the icon is a yellow ×10 over a tally.

## Tests

`npm test` (Node 20 or later). It rebuilds the bank, so every answer is checked again, and checks it matches the committed file; checks every fact has a range, a source and a checked date; checks the bank against the core's rules; checks that every explanation names the slip behind each wrong choice, that answer places are balanced, that templates don't repeat within two weeks, and that the first edition is unchanged; plants errors to show the checker catches them; and checks the published-site build.

## License

Code is under the [MIT License](LICENSE). Documents, written content, images, audio, and video are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [LICENSE-CONTENT](LICENSE-CONTENT). © 2026 Michael A. Heroux.

## Image policy

No photos or likenesses of any real person, living or dead, appear in this repo or on anything built from it. All images are created together with Claude, so Michael A. Heroux owns them and they are licensed CC BY 4.0. The only exception is Michael himself: his standard professional portrait and an occasional informal photo. Any other exception needs Michael's explicit approval for that specific case. Future contributors, including AI coding sessions, must follow this policy.
