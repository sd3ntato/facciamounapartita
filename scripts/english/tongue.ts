import { CODE } from './words.ts';
import { PAGE } from './markup.ts';
import type { Tongue } from '../abroad/tongue.ts';

const GAMES: Tongue['games'] = {
  scopa: {
    heading: 'Play Scopa online for free, with friends and no ads',
    description: 'Play Scopa online: free, no ads, no sign-up. Two, three or four players in pairs, with friends from a link, against the computer or with someone looking for a game.',
    art: 'Neapolitan cards in a fan and the word scopa',
    tagline: 'the Italian card game, online, free and without ads: Neapolitan cards, the seven of coins, the primiera and sweeps, first to 11',
    guide: [
      'tap a card to play it: it takes one of the same value, or several cards that add up to it',
      'the jack is worth 8, the knight 9, the king 10',
      'if you can take something, you have to; if there is more than one way, you choose',
      'clearing the table is a sweep, a scopa: one point',
      'one point each for the most cards, the most coins, the seven of coins and the best primiera',
      'the first to 11 wins',
    ],
    note: '2, 3 or 4 players, with friends or the computer',
    strategy: {
      heading: 'Scopa strategy: exercises on a real table',
      description: 'How to win at Scopa: what to take, what to leave on the table and when to give up a card. Exercises on a real table, with the best move explained.',
      intro: 'Every hand has four fixed points, cards, coins, the seven of coins and the primiera, plus the sweeps. Sevens help with nearly all of them.',
      themes: [
        { id: 'prendere', title: 'which cards to take', text: 'First the seven of coins, then the other sevens and the coins, then the number of cards. If it’s a tie, look at what will be left on the table.' },
        { id: 'lasciare', title: 'what to leave on the table', text: 'If the cards on the table add up to more than 10, the next player can’t make a sweep. When you can’t take anything, play a card that brings the total above 10.' },
        { id: 'vuota', title: 'when the table is empty', text: 'Whatever you play can become a sweep. Play a value you hold another copy of, or one that has already been out: it’s less likely that the other player has it.' },
      ],
    },
  },
  briscola: {
    heading: 'Play Briscola online for free, with friends and no ads',
    description: 'Play Briscola online: free, no ads, no sign-up. Two, three or four players in pairs, with friends from a link, against the computer or with someone looking for a game.',
    art: 'Neapolitan cards in a fan and the word briscola',
    tagline: 'the Italian card game, online, free and without ads: Neapolitan cards, three in hand, more than 60 points to win',
    guide: [
      'tap a card to play it: you can always play any card',
      'the trump suit, the briscola, beats everything; otherwise the highest card of the suit led wins',
      'the order is ace, three, king, knight, jack, then 7, 6, 5, 4, 2',
      'the ace is worth 11 points, the three 10, the king 4, the knight 3, the jack 2, the rest nothing',
      { seats: [2, 4], text: 'more than 60 points wins' },
      { seats: [3], text: 'everyone plays alone, and the 2 of cups is left out of the deck: the most points wins' },
    ],
    note: '2, 3 or 4 players, with friends or the computer',
    strategy: {
      heading: 'Briscola strategy: exercises on a real table',
      description: 'How to win at Briscola: what to lead, when to trump and when to take with an ace or a three. Exercises on a real table, with the best move explained.',
      intro: 'There are 120 points in all, and more than two thirds of them are in the aces and threes. Whoever brings those home wins.',
      themes: [
        { id: 'uscire', title: 'what to lead', text: 'A worthless card is almost always right: a 2, 4, 5, 6 or 7 that isn’t a trump. An ace or a three led first is lost to any trump at all.' },
        { id: 'lasciare', title: 'when to let it go', text: 'Against a card worth nothing or two points it’s often better to answer with a worthless card and keep your trumps, aces and threes. Playing second, you have already seen the other card: it’s the time to save.' },
        { id: 'carichi', title: 'when to take with an ace or a three', text: 'Answering with the ace or the three of the suit led brings home 10 or 11 points at no risk, if nobody plays after you. With four players, think about who is still to play.' },
        { id: 'briscole', title: 'when to trump', text: 'On your opponent’s aces and threes, yes, with the smallest trump that does it. The ace and three of trumps are for the end, when the deck is gone and you know what is left.' },
      ],
    },
  },
  belote: {
    heading: 'Play Belote online for free, four players in pairs, no ads',
    description: 'Play Belote online: free, no ads, no sign-up. The French game for four in pairs, with 32 cards and the jack of trumps on top. With friends from a link or against the computer.',
    art: 'Playing cards in a fan and the word belote',
    tagline: 'the most played card game in France, online, free and without ads',
    guide: [
      'five cards each and one turned up: whoever takes it makes its suit trumps',
      'if nobody takes it, there is a second round to choose another suit; then everyone gets up to eight cards',
      'in trumps the jack is worth 20 and the nine 14; in the other suits the ace 11 and the ten 10',
      'you have to follow suit; if you can’t, you have to trump, unless your partner is winning the trick',
      'when you trump, you have to beat the trump already there, if you can',
      'the last trick is worth 10 points, and sequences count by themselves',
      'the pair that took has to score at least half, otherwise all the points go to the others',
      'the king and queen of trumps in the same hand are belote and rebelote: 20 points',
      'the first pair to 1000 wins',
      'the first pair to 1000 wins',
    ],
    note: '4 players in pairs, with friends or the computer',
    strategy: {
      heading: 'Belote strategy: exercises on a real table',
      description: 'How to win at Belote: which cards to take with, what to lead, when to trump and what to give your partner. Exercises on a real table, with the best move explained.',
      intro: 'Whoever takes has to score at least half the points, or they all go to the others. The jack and nine of trumps alone are worth 34.',
      themes: [
        { id: 'chiamare', title: 'taking or passing', text: 'With the jack of trumps and two more trumps you should nearly always take. With the nine but no jack you need more of them. Every ace in another suit is almost a trick. The card turned up goes into your hand: count it.' },
        { id: 'uscire', title: 'what to lead', text: 'If your side took, start with the jack: it pulls two or three trumps out of the others, and then your aces get through. If the others took, lead your aces before someone runs out of the suit.' },
        { id: 'briscole', title: 'trumping and overtrumping', text: 'When you have to trump and can choose, use the smallest one that does it. Keep the nine to catch an ace or a ten of trumps.' },
        { id: 'rispondere', title: 'following suit', text: 'If your partner is winning the trick, give them the ten. If the others are, play the card worth least. A ten on its own is in danger: as soon as the ace comes out, it falls.' },
        { id: 'scartare', title: 'what to throw away', text: 'When you have none of the suit and don’t have to trump, give points to your partner if they are winning, or get rid of a short suit so you can trump it later.' },
      ],
    },
  },
};

export const ENGLISH: Tongue = {
  language: 'en',
  games: GAMES,
  page: PAGE,
  code: CODE,
  wording: new URL('wording.ts', import.meta.url),
  partners: 'you play in pairs: your partner sits opposite, and your points are added together',
  strategyOf: title => `strategy: ${title}`,
  trials: {
    tap: 'tap to try',
    yours: title => `your turn: ${title}.`,
    rules: {
      scopa: { 'your turn': 'prendere', 'the scopa': 'vuota', 'the points': 'lasciare' },
      briscola: { 'the trick': 'carichi', winning: 'briscole' },
      belote: { 'choosing trumps': 'chiamare', 'which card you can play': 'rispondere' },
    },
  },
  practise: count => (count === 1 ? 'try the exercise' : `try the ${String(count)} exercises`),
};
