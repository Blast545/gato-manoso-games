/** A cogwheel around 0,0 as one path: flat teeth with sloping sides. */
export function gearPath(teeth: number, outer: number, inner: number): string {
  const step = (Math.PI * 2) / teeth;
  const at = (r: number, a: number): string => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  return (
    Array.from({ length: teeth }, (_, i) => {
      const a = i * step;
      return `${i === 0 ? 'M' : 'L'}${at(inner, a - step * 0.33)}L${at(outer, a - step * 0.19)}L${at(outer, a + step * 0.19)}L${at(inner, a + step * 0.33)}`;
    }).join('') + 'Z'
  );
}
