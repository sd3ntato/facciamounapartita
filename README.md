# Facciamo una partita

Card games in the browser, free and with no ads: https://facciamounapartita.it

## Scala 40

Play Scala 40 online, free and with no ads, two or four at a table: with friends by sending them the link, against bots, or with whoever else is looking for a game.

https://facciamounapartita.it/scala40

## Rules

Two decks with four jokers, 13 cards each. The opening must total at least 40 points, and from that same turn a player can add cards to any meld; the ace counts low or high; a meld holds at most one joker. The top of the discard pile can be taken only to play it in the same turn. A hand closes by discarding the last card, and a player reaching 101 points is out.

## Design notes

A player who leaves during a game keeps their seat, and the table waits for them: the others see them as absent and get a notice where they can choose to wait or let a bot play for them. Nobody is skipped, because a hand makes no sense without every player at the table, and a player who comes back takes over from the bot. Leaving before the game starts frees the seat.

Looking for a game puts the player in a single queue (`src/worker/queue.ts`) for a table of two or four; as soon as there are enough people, the longest waiting ones get a new table with the game already started, and nobody is matched against their own account.

Groups a player is building on the table are visible to everyone as soon as a card lands in them, as on a real table; only a card still being carried is shown face down.

The bot (`src/bot`) plays by rules and sees only what a player in its seat sees: the function that picks its next move takes the same view the browser gets. It opens as soon as it can, takes the top of the pile whenever it can play it, lays everything it can, and otherwise discards the card that costs the least progress. Its moves are made by the table's alarm, one at a time, so a turn survives a restart of the server.

A hand nobody can close any more, because every meld is complete and nobody has enough cards for a new one, ends there and everyone counts their cards.

## Pages

`site/index.html` lists the games, and each game lives under its own path. Table links sent before the games had their own paths (`/#code`) are forwarded to `/scala40` by `src/client/pages.ts`.

## Visits

The pages report visits to `/api/visita`, which stores them in the `events` table of D1: where a visit comes from, how long it lasts, what is pressed, and which games are opened, started and finished. Nothing in it says who the visitor is: no cookie, no address, no name, no table code. A visit keeps its random id only while the page is open, and hands it over once when opening a table reloads the page. Opening `/non-contarmi` on a device stops counting it.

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
