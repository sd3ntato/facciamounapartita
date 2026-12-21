# Scala 40

Play Scala 40 online with friends: create a table, send the link, play. Bots can fill the empty seats, or be the only opponents.

https://scala40.sd3ntato.workers.dev

## Rules

Two decks with four jokers, 13 cards each. The opening must total at least 40 points, and from that same turn a player can add cards to any meld; the ace counts low or high; a meld holds at most one joker. The top of the discard pile can be taken only to play it in the same turn. A hand closes by discarding the last card, and a player reaching 101 points is out.

## Design notes

A player who leaves during a game keeps their seat, and the table waits for them: the others see them as absent and get a notice they can close, and nobody plays or is skipped in their place, because a hand makes no sense without every player at the table. Leaving before the game starts frees the seat.

Groups a player is building on the table are visible to everyone as soon as a card lands in them, as on a real table; only a card still being carried is shown face down.

The bot (`src/bot`) plays by rules and sees only what a player in its seat sees: the function that picks its next move takes the same view the browser gets. It opens as soon as it can, takes the top of the pile whenever it can play it, lays everything it can, and otherwise discards the card that costs the least progress. Its moves are made by the table's alarm, one at a time, so a turn survives a restart of the server.

A hand nobody can close any more, because every meld is complete and nobody has enough cards for a new one, ends there and everyone counts their cards.

## Development

```
npm ci
npm run check
npm run dev
```

## Cards

The card faces come from Byron Knoll's [vector playing cards](https://github.com/notpeter/vector-playing-cards), released into the public domain. `node scripts/cards.ts <cards-svg folder>` renders them to `site/cards` (needs `rsvg-convert` and `cwebp`).

## License

All rights reserved, see [LICENSE](LICENSE). The card images are public domain.
