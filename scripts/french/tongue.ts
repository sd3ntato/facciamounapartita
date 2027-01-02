import type { Tongue } from '../abroad/tongue.ts';
import { PAGE } from './markup.ts';
import { CODE } from './words.ts';

const GAMES: Tongue['games'] = {
  belote: {
    heading: 'Belote en ligne gratuite, sans inscription ni publicité',
    description: 'Jouer à la belote en ligne, gratuitement, sans inscription et sans publicité : à quatre, par équipes de deux, avec des amis grâce à un lien ou contre l’ordinateur.',
    art: 'Cartes à jouer en éventail et le mot belote',
    tagline: 'le jeu de cartes, en ligne, gratuit et sans publicité : 32 cartes, deux équipes, partie en 1000 points',
    guide: [
      'cinq cartes chacun et une retournée : à tour de rôle, on la prend ou on passe, et sa couleur devient l’atout',
      'si tout le monde passe, on peut choisir une autre couleur au second tour ; ensuite, on complète à huit cartes',
      'à l’atout, le valet vaut 20 et le neuf 14 ; dans les autres couleurs, l’as vaut 11 et le dix 10',
      'il faut fournir la couleur demandée ; sinon il faut couper, sauf si ton partenaire est maître',
      'quand tu joues atout, tu dois monter si tu peux',
      'le dernier pli vaut 10 points de plus, et les annonces se comptent toutes seules',
      'l’équipe qui a pris doit faire au moins autant que l’autre, sinon elle est dedans et tous les points vont en face',
      'le roi et la dame d’atout dans la même main font belote et rebelote : 20 points',
      'la première équipe à 1000 points gagne',
    ],
    note: 'à 4 par équipes, avec des amis ou l’ordinateur',
    strategy: {
      heading: 'Stratégie de la belote : exercices sur une vraie table',
      description: 'Belote : avec quelles cartes prendre, quoi entamer, quand couper et que donner à son partenaire. Des exercices interactifs, avec le meilleur coup expliqué.',
      intro: 'L’équipe qui prend doit faire au moins la moitié des points, sinon ils vont tous à l’autre. Le valet et le neuf d’atout valent 34 points à eux seuls.',
      themes: [
        { id: 'chiamare', title: 'prendre ou passer', text: 'Avec le valet d’atout et deux autres atouts, on prend presque toujours. Avec le neuf sans le valet, il en faut davantage. Chaque as d’une autre couleur est presque un pli. La carte retournée vient dans ta main : compte-la.' },
        { id: 'uscire', title: 'quoi entamer', text: 'Si ton équipe a pris, commence par le valet : il fait tomber deux ou trois atouts chez les autres, et tes as passent ensuite. Si ce sont les autres, joue tes as avant qu’ils n’aient plus la couleur.' },
        { id: 'briscole', title: 'couper et monter', text: 'Quand tu dois jouer atout et que tu as le choix, prends le plus petit qui suffit. Garde le neuf pour prendre un as ou un dix d’atout.' },
        { id: 'rispondere', title: 'fournir', text: 'Si le pli est à ton partenaire, donne-lui le dix. S’il est aux autres, mets la carte qui vaut le moins. Un dix sec est en danger : dès que l’as sort, il tombe.' },
        { id: 'scartare', title: 'quoi défausser', text: 'Sans la couleur et sans obligation de couper, donne des points à ton partenaire s’il est maître, ou débarrasse-toi d’une couleur courte pour pouvoir la couper ensuite.' },
      ],
    },
  },
};

export const FRENCH: Tongue = {
  language: 'fr',
  games: GAMES,
  page: PAGE,
  code: CODE,
  wording: new URL('wording.ts', import.meta.url),
  partners: 'on joue par équipes : ton partenaire est en face, et vos points s’additionnent',
  strategyOf: title => `stratégie\u00a0: ${title}`,
  trials: {
    tap: 'touche pour essayer',
    yours: title => `à toi\u00a0: ${title}.`,
    rules: { belote: { 'comment choisit-on l’atout\u00a0?': 'chiamare', 'quelle carte faut-il jouer\u00a0?': 'rispondere' } },
  },
  practise: count => (count === 1 ? 'essayer l’exercice' : `essayer les ${String(count)} exercices`),
};
