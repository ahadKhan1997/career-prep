// A tiny DOM stand-in, enough for src/ui/dom.js and the views built on it.
// Text set through textContent or text nodes is stored raw, never parsed as HTML,
// which is exactly the property the views rely on.
class FakeNode {
  constructor(tagName, ns = null) {
    this.tagName = tagName;
    this.namespaceURI = ns;
    this.attrs = {};
    this.children = [];
    this.listeners = {};
    this.style = {};
    this._text = '';
  }
  get nodeType() { return this.tagName === '#text' ? 3 : 1; }
  get textContent() { return this.tagName === '#text' ? this._text : this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children = []; this._text = String(v); }
  get className() { return this.attrs.class ?? ''; }
  set className(v) { this.attrs.class = String(v); }
  get classList() {
    const node = this;
    const list = () => node.className.split(/\s+/).filter(Boolean);
    return {
      contains: (c) => list().includes(c),
      add: (...cs) => { node.className = [...new Set([...list(), ...cs])].join(' '); },
      remove: (...cs) => { node.className = list().filter((x) => !cs.includes(x)).join(' '); },
      toggle: (c, force) => {
        const on = force ?? !list().includes(c);
        if (on) node.classList.add(c); else node.classList.remove(c);
        return on;
      },
    };
  }
  set innerHTML(_) { throw new Error('innerHTML is not allowed in views'); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  append(...nodes) {
    for (const n of nodes) this.children.push(typeof n === 'string' ? fakeDocument.createTextNode(n) : n);
  }
  appendChild(n) { this.append(n); return n; }
  replaceChildren(...nodes) { this.children = []; this._text = ''; this.append(...nodes); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  dispatch(type, extra = {}) {
    const ev = { type, target: this, currentTarget: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    for (const fn of this.listeners[type] ?? []) fn(ev);
    return ev;
  }
}

export const fakeDocument = {
  createElement: (tag) => new FakeNode(tag.toLowerCase()),
  createElementNS: (ns, tag) => new FakeNode(tag, ns),
  createTextNode: (text) => {
    const n = new FakeNode('#text');
    n._text = String(text);
    return n;
  },
};

export function installFakeDom() {
  globalThis.document = fakeDocument;
}

export const el = (tag = 'div') => fakeDocument.createElement(tag);

export function findAll(root, pred, out = []) {
  for (const c of root.children ?? []) {
    if (pred(c)) out.push(c);
    findAll(c, pred, out);
  }
  return out;
}
export const find = (root, pred) => findAll(root, pred)[0];
export const byTag = (tag) => (n) => n.tagName === tag;
export const byClass = (cls) => (n) => n.nodeType === 1 && n.classList.contains(cls);
