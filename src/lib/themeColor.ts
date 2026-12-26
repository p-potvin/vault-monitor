/** The value of a theme token, for a canvas: `themeColor("chart-1")`. A canvas cannot read var(). */
export function themeColor(token: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--vwsq-${token}`).trim();
}
