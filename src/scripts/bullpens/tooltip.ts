export function attachTooltip(host: HTMLElement) {
  host.style.position ||= 'relative';
  const tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.setAttribute('role', 'status');
  tip.hidden = true;
  host.append(tip);

  const place = (x: number, y: number) => {
    const box = host.getBoundingClientRect();
    const left = Math.min(x - box.left + 14, box.width - tip.offsetWidth - 4);
    const top = y - box.top - tip.offsetHeight - 12;
    tip.style.left = `${Math.max(4, left)}px`;
    tip.style.top = `${top < 0 ? y - box.top + 18 : top}px`;
  };

  host.addEventListener('pointermove', (e) => {
    const target = (e.target as Element).closest<Element>('[data-tip]');
    if (!target || !host.contains(target)) {
      tip.hidden = true;
      return;
    }
    const text = target.getAttribute('data-tip')!;
    if (tip.textContent !== text) tip.textContent = text;
    tip.hidden = false;
    place(e.clientX, e.clientY);
  });
  host.addEventListener('pointerleave', () => (tip.hidden = true));
  return { hide: () => (tip.hidden = true) };
}
