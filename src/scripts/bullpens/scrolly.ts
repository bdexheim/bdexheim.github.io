export function observeSteps(steps: HTMLElement[], onEnter: (index: number) => void) {
  const narrow = window.matchMedia('(max-width: 55.99rem)');
  let current = -1;
  let queued = false;

  const update = () => {
    queued = false;
    const line = window.innerHeight * (narrow.matches ? 0.75 : 0.6);
    let index = 0;
    steps.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      if (r.top + Math.min(r.height / 2, 120) <= line) index = i;
    });
    if (index !== current) {
      current = index;
      steps.forEach((s, i) => s.classList.toggle('is-active', i === index));
      onEnter(index);
    }
  };

  const schedule = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('scrollend', update);
  window.addEventListener('resize', schedule);
  update();
}

export function observeSize(el: HTMLElement, render: (w: number, h: number) => void) {
  let last = '';
  new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width);
    const h = Math.round(entry.contentRect.height);
    const key = `${w}x${h}`;
    if (w && h && key !== last) {
      last = key;
      render(w, h);
    }
  }).observe(el);
}
