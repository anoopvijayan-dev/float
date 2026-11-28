// The time notice's once-only rule (R15), on a minimal stand-in document: only the first shown
// cutoff, window or deadline reveals it, and once dismissed later ones never bring it back.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { NOTICE_HEADING, createTimeNotice, timeCompressionText } from '../../src/ui/notice.ts';

class FakeElement {
  hidden = false;
  textContent = '';
  id = '';
  className = '';
  type = '';
  href = '';
  target = '';
  rel = '';
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  private readonly listeners = new Map<string, (() => void)[]>();
  readonly tagName: string;
  constructor(tagName: string) {
    this.tagName = tagName;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  append(...nodes: FakeElement[]) {
    this.children.push(...nodes);
  }
  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  click() {
    for (const l of this.listeners.get('click') ?? []) l();
  }
  find(tag: string): FakeElement[] {
    return this.children.flatMap((c) => [...(c.tagName === tag ? [c] : []), ...c.find(tag)]);
  }
}

const doc = { createElement: (tag: string) => new FakeElement(tag) } as unknown as Document;

function make() {
  const notice = createTimeNotice(doc, PARAMS, { notesHref: '../notes/' });
  return { notice, el: notice.element as unknown as FakeElement };
}

describe('time notice (R15)', () => {
  it('starts hidden, as a polite status with the time statement and a notes link', () => {
    const { notice, el } = make();
    expect(el.hidden).toBe(true);
    expect(notice.shown).toBe(false);
    expect(el.attributes.get('role')).toBe('status');
    expect(el.find('h2')[0].textContent).toBe(NOTICE_HEADING);
    expect(el.find('p')[0].textContent).toBe(timeCompressionText(PARAMS));
    const [link] = el.find('a');
    expect([link.href, link.target, link.rel, link.textContent]).toEqual(['../notes/', '_blank', 'noopener', 'Model notes']);
  });

  it('is revealed by the first shown deadline only', () => {
    const { notice, el } = make();
    expect(notice.deadlineShown()).toBe(true);
    expect(el.hidden).toBe(false);
    expect(notice.shown).toBe(true);
    expect(notice.deadlineShown()).toBe(false);
    expect(el.hidden).toBe(false);
  });

  it('never comes back once dismissed', () => {
    const { notice, el } = make();
    notice.deadlineShown();
    el.find('button')[0].click();
    expect(el.hidden).toBe(true);
    expect(notice.deadlineShown()).toBe(false);
    expect(el.hidden).toBe(true);
  });

  it('dismissing before it was shown does not stop the first deadline showing it', () => {
    const { notice, el } = make();
    el.find('button')[0].click();
    expect(notice.deadlineShown()).toBe(true);
    expect(el.hidden).toBe(false);
  });
});
