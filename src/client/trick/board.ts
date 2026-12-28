import { entry } from '../../game/errors.ts';
import type { AnyView } from '../../views.ts';
import { element } from '../dom.ts';
import { face } from '../face.ts';
import { spotOf } from '../players.ts';
import { renew } from '../renewing.ts';
import { wonPile } from '../won.ts';
import type { TrickTable } from './tables.ts';
import { thrown } from './throwing.ts';

function renderTrick(view: AnyView, { trick, taker }: TrickTable): void {
  const own = thrown();
  const lying = own === null || view.you === null ? trick : [...trick, { seat: view.you, card: own }];
  renew(element('trick', HTMLElement), lying.map(({ seat, card }) => {
    const shown = face(card);
    shown.classList.add(...spotOf(view, seat));
    shown.classList.toggle('beaten', taker !== null && taker !== seat);
    return shown;
  }));
}

function renderOwn({ you }: AnyView, { players }: TrickTable): void {
  renew(element('own-won', HTMLElement), you === null ? [] : wonPile(you, entry<TrickTable['players'][number]>(players, you, 'player').tricks, []));
}

export function renderPlayed(view: AnyView, table: TrickTable): void {
  renderOwn(view, table);
  renderTrick(view, table);
}
