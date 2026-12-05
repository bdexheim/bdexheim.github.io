// Keeps the last two words of a block together so no line ends with a single word.
const SELECTOR = 'h1, h2, h3, h4, p, li, dd, dt, figcaption, blockquote, .lede';

function lastTextNode(el: Element): Text | null {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let last: Text | null = null;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.data.trim()) last = node;
  }
  return last;
}

export function fixWidows(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
    if (el.dataset.widow === 'off' || el.closest('svg')) return;
    const words = (el.textContent ?? '').trim().split(/\s+/);
    if (words.length < 4) return;
    const node = lastTextNode(el);
    if (!node) return;
    const text = node.data.replace(/\s+$/, '');
    const i = text.lastIndexOf(' ');
    if (i <= 0) return;
    const tail = text.slice(i + 1);
    const before = text.slice(0, i).split(' ').pop() ?? '';
    if (tail.length + before.length > 22) return;
    node.data = text.slice(0, i) + ' ' + tail + node.data.slice(text.length);
  });
}
