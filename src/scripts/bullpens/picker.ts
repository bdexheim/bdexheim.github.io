const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function setupPicker(
  root: HTMLElement,
  names: string[],
  initial: number[],
  onChange: (selected: number[]) => void,
  swatch?: (position: number) => string,
) {
  const input = root.querySelector<HTMLInputElement>('input[type="search"]')!;
  const chips = root.querySelector<HTMLElement>('[data-chips]')!;
  const clear = root.querySelector<HTMLButtonElement>('[data-clear]');
  const index = new Map(names.map((n, i) => [n.toLowerCase(), i]));
  let selected = [...initial];

  const render = () => {
    chips.innerHTML = selected
      .map(
        (i, p) =>
          `<li><button type="button" data-i="${i}" aria-label="Remove ${esc(names[i])}">${swatch ? `<span class="swatch" style="background:${swatch(p)}"></span>` : ''}${esc(names[i])} <span aria-hidden="true">×</span></button></li>`,
      )
      .join('');
    if (clear) clear.hidden = selected.length === 0;
    onChange(selected);
  };

  const add = () => {
    const i = index.get(input.value.trim().toLowerCase());
    if (i === undefined) return;
    if (!selected.includes(i)) selected = [...selected, i].slice(-6);
    input.value = '';
    render();
  };

  input.addEventListener('change', add);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  });
  chips.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]');
    if (!btn) return;
    selected = selected.filter((i) => i !== Number(btn.dataset.i));
    render();
    input.focus();
  });
  clear?.addEventListener('click', () => {
    selected = [];
    render();
  });
  render();
  return {
    set: (next: number[]) => ((selected = next.slice(-6)), render()),
    get: () => [...selected],
  };
}
