# Chess portfolio

A 3D chessboard portfolio. Play white. Capturing a black piece unlocks a project or role, quiet moves unlock skills and education, and checking the king unlocks contact details.

```bash
pnpm install
pnpm dev
```

- Content lives in `src/data.ts` (add your LinkedIn and GitHub URLs in `LINKS`).
- Chess rules come from `chess.js`; piece identity tracking is in `src/game.ts`.
- Unlocks persist in localStorage. "Reset board" keeps them.

## Tuning

- `src/anim.ts` `TUNE`: piece motion timings.
- `src/Stage.tsx` `BEATS` and `LOOP`: the background fight reel. Add beats to add fights.
- `src/data.ts`: all resume content and unlock triggers.
