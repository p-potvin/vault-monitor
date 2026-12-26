import { chartColor } from '@vaultwares-themes/vaultsqware/react/charts';

/**
 * One colour per name, the same in every chart of a page: the first six names
 * take the six chart colours in order, the others are grey.
 */
export function nameColors(names: string[]): (name: string) => string {
  const order = new Map([...new Set(names)].map((name, i) => [name, i]));
  return (name) => chartColor(order.get(name) ?? 99);
}
