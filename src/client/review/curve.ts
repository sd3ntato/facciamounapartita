import type { Grade } from '../../review/report.ts';

export interface Curve {
  readonly chances: ReadonlyMap<number, number>;
  readonly marks: ReadonlyMap<number, Grade>;
  readonly deals: readonly number[];
  readonly length: number;
  readonly at: number;
}

const SPACE = 'http://www.w3.org/2000/svg';

function shape(tag: 'path', className: string, d: string): SVGElement {
  const made = document.createElementNS(SPACE, tag);
  made.setAttribute('class', className);
  made.setAttribute('d', d);
  return made;
}

export function drawCurve({ chances, marks, deals, length, at }: Curve, go: (at: number) => void): void {
  const curve = document.getElementById('curve');
  if (!(curve instanceof SVGSVGElement)) throw new Error('the curve is missing');
  const most = Math.max(length, 1);
  curve.setAttribute('viewBox', `0 0 ${String(most)} 100`);
  const points = [...chances].sort(([one], [other]) => one - other).map(([index, chance]) => ({ index, high: 100 - chance * 100 }));
  const path = points.map(({ index, high }, order) => `${order === 0 ? 'M' : 'L'}${String(index)} ${high.toFixed(1)}`).join('');
  const [first, last] = [points[0], points.at(-1)];
  curve.replaceChildren(
    ...first === undefined || last === undefined ? [] : [shape('path', 'under', `${path}L${String(last.index)} 100L${String(first.index)} 100Z`)],
    shape('path', 'half', `M0 50H${String(most)}`),
    ...deals.slice(1).map(deal => shape('path', 'half', `M${String(deal)} 0V100`)),
    shape('path', 'now', `M${String(at)} 0V100`),
    shape('path', 'chance', path),
    ...points.flatMap(({ index, high }) => {
      const grade = marks.get(index);
      return grade === undefined ? [] : [shape('path', `dot ${grade}`, `M${String(index)} ${high.toFixed(1)}h0`)];
    }),
  );
  curve.onclick = event => {
    const box = curve.getBoundingClientRect();
    if (length > 0) go(Math.min(length - 1, Math.max(0, Math.round((event.clientX - box.left) / box.width * most))));
  };
}
