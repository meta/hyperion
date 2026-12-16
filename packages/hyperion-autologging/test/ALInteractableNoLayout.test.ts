/**
 * Copyright (c) Meta Platforms, Inc. and affiliates. All Rights Reserved.
 *
 * @jest-environment jsdom
 */

import 'jest';

import { setFlags } from 'hyperion-globals/src/Flags';

// installHandlers and ignoreInteractiveElement latch their implementation on
// first use, so the flag has to be set before anything else is imported.
setFlags({ skipRegistrationInteractabilityCheck: true });

import { Channel } from 'hyperion-channel/src/Channel';
import * as ALUIEventPublisher from '../src/ALUIEventPublisher';

type Size = { h: number; w: number };

function sizeOf(element: HTMLElement, size: Size): { reads: number } {
  const counter = { reads: 0 };
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => (counter.reads++, size.h),
  });
  Object.defineProperty(element, 'clientWidth', {
    configurable: true,
    get: () => (counter.reads++, size.w),
  });
  return counter;
}

const viewport = (): Size => ({ h: window.innerHeight, w: window.innerWidth });

describe('skipRegistrationInteractabilityCheck', () => {
  const channel = new Channel<ALUIEventPublisher.ALChannelUIEvent>();
  ALUIEventPublisher.publish({
    channel,
    uiEvents: [{ eventName: 'click', interactableElementsOnly: true }],
  });

  const credited: Element[] = [];
  channel.addListener('al_ui_event', (event) => {
    if (event.event === 'click' && event.element) {
      credited.push(event.element);
    }
  });

  let page: HTMLElement;
  let root: HTMLElement;
  let text: HTMLElement;
  beforeEach(() => {
    credited.length = 0;
    document.body.innerHTML =
      '<div id="page"><div id="root"><div><span id="text">static text</span></div></div></div>';
    page = document.getElementById('page')!;
    root = document.getElementById('root')!;
    text = document.getElementById('text')!;
    // Like a page/React container that fills the viewport.
    sizeOf(page, viewport());
  });

  test('registration reads no size', () => {
    const counter = sizeOf(root, { h: 20, w: 100 });
    root.addEventListener('click', () => {});
    expect(counter.reads).toBe(0);
    expect(root.getAttribute('data-interactable')).toBe('|click|');
  });

  test('a marked element is credited with a click inside it', () => {
    sizeOf(root, { h: 20, w: 100 });
    root.addEventListener('click', () => {});
    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(credited).toEqual([root]);
  });

  test('a whitespace click on a viewport-filling container is not logged', () => {
    sizeOf(root, viewport());
    root.addEventListener('click', () => {});
    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    // Stamped at registration, skipped by the event-time check.
    expect(root.getAttribute('data-interactable')).toBe('|click|');
    expect(credited).toEqual([]);
  });

  test('a container that filled the viewport at registration and later grew is not credited', () => {
    // Registration no longer filters it out, so the click-time check must:
    // with the flag on it skips elements at least as large as the viewport.
    const size = viewport();
    sizeOf(root, size);
    root.addEventListener('click', () => {});
    size.h = window.innerHeight + 500; // e.g. content made the root scroll
    text.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(root.getAttribute('data-interactable')).toBe('|click|');
    expect(credited).toEqual([]);
  });

  test('labels are never marked', () => {
    const label = document.createElement('label');
    document.body.appendChild(label);
    label.addEventListener('click', () => {});
    expect(label.hasAttribute('data-interactable')).toBe(false);
  });
});
