# Ghosts of the Steppe

A night museum in the browser about the vanishing animals of Kazakhstan.

## Story

You arrive at a museum on the steppe at blue hour. Üki, a small ice-blue owl, guides you through a hall of four display cases, each holding a forgotten animal as a stone statue. When you awaken an animal it becomes a glowing ghost in its own color and tells you what happened to it, with sources for every fact.

## How to play

1. Scroll, swipe, use the arrow keys or the Next / Back buttons. Each gesture moves to the next stop, one case at a time.
2. At each case Üki says what it is and asks "Shall we listen?". Press "Light the lantern": the case fills with warm light and the animal's ghost appears.
3. Press "Hear his story" or "Hear her story" to open the animal's story. The case stays lit.
4. The top bar shows "N of 4 remembered". When all four lanterns are lit, the arched window at the end of the hall opens into a final scene, a card with ways to help, and a PNG card you can save.

Add `?light=1` to the URL to force light mode (fewer particles, no glass transmission).

## The animals

Each fact below comes from `src/content/animals.json`.

| Animal | Fact | Source |
|---|---|---|
| Turan tiger | The last Turan tiger in Kazakhstan was killed in 1948 (official data). | [Intellinews](https://www.intellinews.com/kazakhstan-launches-programme-to-reintroduce-tigers-to-lost-habitat-346533) |
| Saiga | In the early 2000s the saiga was listed as critically endangered. In 2024 the people who saved it won the Earthshot Prize. | [Astana Times](https://astanatimes.com/2025/06/kazakhstan-to-donate-1500-saiga-antelopes-to-china-for-species-restoration-effort/) |
| Snow leopard | In 1995 there were only 80–100 snow leopards in Kazakhstan. Today there are about 190. | [UNDP Kazakhstan](https://www.undp.org/kazakhstan/stories/achievements-kazakhstan-conservation-snow-leopard) |
| Caspian seal | The Caspian seal lives only in the Caspian Sea. In autumn 2024, almost 2,000 dead seals were found on the coast of Mangystau. | [Caspian Post](https://caspianpost.com/kazakhstan/kazakhstan-to-establish-nature-reserve-for-caspian-seal-conservation) |

## Tech stack

Vite, React, TypeScript, React Three Fiber (with drei and postprocessing).

## Run

```bash
npm i
npm run dev      # open the URL Vite prints, usually http://localhost:5173
npm test
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint`.

## How Kiro was used

See [KIRO.md](KIRO.md).

## Credits

Models, fonts and sounds are listed with author and license in [CREDITS.md](CREDITS.md).

## License

MIT. See [LICENSE](LICENSE).
