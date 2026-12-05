import { select } from 'd3-selection';
import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { extent, max } from 'd3-array';
import { axisBottom, axisLeft } from 'd3-axis';
import { readTheme, observeWidth } from './theme';

export interface Series {
  team: string;
  values: { year: number; era: number }[];
}

interface Options {
  highlight: string;
  highlightLabel: string;
}

export function mountBullpenEra(container: HTMLElement, data: Series[], opts: Options) {
  const theme = readTheme(container);

  const render = (width: number) => {
    const narrow = width < 520;
    const height = Math.round(Math.min(440, Math.max(280, width * 0.55)));
    const margin = { top: 16, right: narrow ? 16 : 120, bottom: 32, left: 40 };

    const all = data.flatMap((d) => d.values);
    const x = scaleLinear()
      .domain(extent(all, (d) => d.year) as [number, number])
      .range([margin.left, width - margin.right]);
    const y = scaleLinear()
      .domain([1.5, max(all, (d) => d.era)! + 0.25])
      .nice()
      .range([height - margin.bottom, margin.top]);

    const path = line<{ year: number; era: number }>()
      .x((d) => x(d.year))
      .y((d) => y(d.era));

    select(container).selectAll('svg').remove();
    const svg = select(container)
      .append('svg')
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', width)
      .attr('height', height)
      .attr('aria-hidden', 'true')
      .style('font-family', theme.font)
      .style('font-size', '13px');

    svg
      .append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(
        axisBottom(x)
          .ticks(narrow ? 4 : 6)
          .tickFormat((d) => String(d))
          .tickSizeOuter(0),
      )
      .call((g) => g.selectAll('.domain').attr('stroke', theme.ink))
      .call((g) => g.selectAll('.tick line').attr('stroke', theme.ink))
      .call((g) => g.selectAll('text').attr('fill', theme.muted));

    svg
      .append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(axisLeft(y).ticks(5).tickSize(-(width - margin.left - margin.right)))
      .call((g) => g.select('.domain').remove())
      .call((g) => g.selectAll('.tick line').attr('stroke', theme.grid))
      .call((g) => g.selectAll('text').attr('fill', theme.muted));

    const others = data.filter((d) => d.team !== opts.highlight);
    const focus = data.find((d) => d.team === opts.highlight);

    svg
      .append('g')
      .attr('fill', 'none')
      .attr('stroke', theme.context)
      .attr('stroke-width', 1)
      .selectAll('path')
      .data(others)
      .join('path')
      .attr('d', (d) => path(d.values));

    if (!focus) return;
    const lastPoint = focus.values[focus.values.length - 1];

    svg
      .append('path')
      .attr('fill', 'none')
      .attr('stroke', theme.highlight)
      .attr('stroke-width', 2.5)
      .attr('d', path(focus.values));

    svg
      .append('circle')
      .attr('cx', x(lastPoint.year))
      .attr('cy', y(lastPoint.era))
      .attr('r', 3.5)
      .attr('fill', theme.highlight);

    if (!narrow) {
      svg
        .append('text')
        .attr('x', x(lastPoint.year) + 8)
        .attr('y', y(lastPoint.era))
        .attr('dy', '0.35em')
        .attr('fill', theme.highlight)
        .attr('font-weight', 600)
        .text(opts.highlightLabel);
    }
  };

  return observeWidth(container, render);
}
