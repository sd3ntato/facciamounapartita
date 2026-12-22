interface Ready {
  readonly ready: readonly number[];
}

export function agree<G extends Ready>(game: G, seat: number): G {
  return { ...game, ready: [...game.ready.filter(other => other !== seat), seat] };
}

export function agreed({ ready }: Ready, seat: number): boolean {
  return ready.includes(seat);
}
