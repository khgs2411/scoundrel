Souncdrel was created in 2011 by Zach Gage and Kurt Bieg, all rights belongs to them.

## A fantasy edition, for personal play

A browser version of Scoundrel's official v1.0 rules, dressed as a descent
into a fantasy dungeon: beasts and undead for monsters, blades and staves for
weapons, draughts and elixirs for potions, and a Knight, Mage, Thief or Ranger
to send down. The hero choice is flavour only; the rules are untouched.

```sh
bun install
bun run dev      # builds public/app.js and serves http://localhost:3000
bun test         # rules engine tests
bun run typecheck
```

`public/` is the whole game (`index.html`, `style.css`, `app.js`), so after a
build you can also open `public/index.html` straight from disk.

Source: `src/game.ts` holds the rules, `src/content.ts` the card names,
`src/emblems.ts` the drawn emblems, `src/main.ts` the interface.
