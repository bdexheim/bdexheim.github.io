export interface ChartTheme {
  ink: string;
  muted: string;
  context: string;
  highlight: string;
  grid: string;
  font: string;
}

export function readTheme(el: Element = document.documentElement): ChartTheme {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    ink: v('--color-data-ink'),
    muted: v('--color-text-muted'),
    context: v('--color-data-context'),
    highlight: v('--color-data-highlight'),
    grid: v('--color-data-grid'),
    font: v('--font-sans'),
  };
}

export function observeWidth(el: HTMLElement, render: (width: number) => void) {
  let last = 0;
  const ro = new ResizeObserver(([entry]) => {
    const width = Math.round(entry.contentRect.width);
    if (width && width !== last) {
      last = width;
      render(width);
    }
  });
  ro.observe(el);
  return () => ro.disconnect();
}
