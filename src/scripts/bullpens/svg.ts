type Attr = string | number | boolean | null | undefined;

export const esc = (s: string | number) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const n = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

export function el(tag: string, attrs: Record<string, Attr> = {}, children: string | string[] = ''): string {
  const a = Object.entries(attrs)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => (v === true ? k : `${k}="${typeof v === 'number' ? n(v) : esc(String(v))}"`))
    .join(' ');
  const body = Array.isArray(children) ? children.join('') : children;
  return `<${tag}${a ? ' ' + a : ''}>${body}</${tag}>`;
}

export function svg(width: number, height: number, children: string[], attrs: Record<string, Attr> = {}) {
  return el(
    'svg',
    { viewBox: `0 0 ${n(width)} ${n(height)}`, width: n(width), height: n(height), 'aria-hidden': 'true', ...attrs },
    children,
  );
}

export const lastName = (name: string) => name.split(' ').slice(1).join(' ') || name;
