// Just enough of a DOM for the save code panel's unit tests: elements that hold text, attributes,
// children, form values and click listeners. The panel is driven in a real browser in code.e2e.ts.

export class FakeElement {
  readonly tag: string;
  readonly attributes = new Map<string, string>();
  readonly children: FakeElement[] = [];
  readonly listeners = new Map<string, (() => void)[]>();
  textContent = '';
  value = '';
  id = '';
  htmlFor = '';
  className = '';
  type = '';
  readOnly = false;
  disabled = false;
  spellcheck = true;
  autocomplete = '';
  rows = 2;
  focused = false;
  selected = false;
  /** How many times markup was set: always 0 (R67). */
  markupWrites = 0;

  constructor(tag: string) {
    this.tag = tag;
  }

  set innerHTML(_: string) {
    this.markupWrites++;
  }

  append(...nodes: FakeElement[]) {
    this.children.push(...nodes);
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }

  removeAttribute(name: string) {
    this.attributes.delete(name);
  }

  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  click() {
    if (this.disabled) return;
    for (const listener of this.listeners.get('click') ?? []) listener();
  }

  focus() {
    this.focused = true;
  }

  select() {
    this.selected = true;
  }

  /** Every element below this one with the tag, in document order. */
  find(tag: string): FakeElement[] {
    return this.children.flatMap((c) => [...(c.tag === tag ? [c] : []), ...c.find(tag)]);
  }

  /** All the text below this one, as a screen reader would come to it. */
  allText(): string {
    return [this.textContent, ...this.children.map((c) => c.allText())].filter((t) => t !== '').join(' ');
  }
}

export const fakeDocument = (): Document => ({ createElement: (tag: string) => new FakeElement(tag) }) as unknown as Document;

/** Lets pending promise callbacks run. */
export const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Waits until `ready` holds, a turn of the event loop at a time (compression is asynchronous). */
export async function until(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !ready(); i++) await new Promise((resolve) => setTimeout(resolve, 5));
  if (!ready()) throw new Error('timed out waiting');
}
