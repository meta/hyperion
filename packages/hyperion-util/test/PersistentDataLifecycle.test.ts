/**
 * Copyright (c) Meta Platforms, Inc. and affiliates. All Rights Reserved.
 *
 * @jest-environment jsdom
 */

import type * as Persistence from '../src/PersistentData';

const key = 'counter';
let persistence: typeof Persistence;
let add: jest.SpiedFunction<typeof window.addEventListener>;

beforeEach(async () => {
  jest.resetModules();
  jest.useFakeTimers();
  sessionStorage.clear();
  localStorage.clear();
  add = jest.spyOn(window, 'addEventListener');
  persistence = await import('../src/PersistentData');
});

afterEach(() => {
  for (const [type, listener, options] of add.mock.calls) {
    window.removeEventListener(type, listener, options);
  }
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('registers one pair of listeners across save batches', () => {
  const data = new persistence.SessionPersistentData(
    key,
    () => 0,
    String,
    Number
  );
  for (let i = 1; i <= 100; i++) {
    data.setValue(i);
    jest.runOnlyPendingTimers();
  }
  for (const name of ['beforeunload', 'pagehide']) {
    expect(add.mock.calls.filter(([type]) => type === name)).toHaveLength(1);
  }
  expect(sessionStorage.getItem(key)).toBe('100');
});

describe.each([false, true])('optimizePersistentData: %s', (optimize) => {
  let SessionPersistentData: typeof persistence.SessionPersistentData;
  let LocalStoragePersistentData: typeof persistence.LocalStoragePersistentData;
  beforeEach(async () => {
    ({ SessionPersistentData, LocalStoragePersistentData } = persistence);
    const { setFlags } = await import('hyperion-globals/src/Flags');
    setFlags({ optimizePersistentData: optimize });
  });

  test('keeps batching after canceled navigation', () => {
    const data = new SessionPersistentData(key, () => 0, String, Number);
    const event = new Event('beforeunload', { cancelable: true });
    event.preventDefault();
    window.dispatchEvent(event);
    expect(sessionStorage.getItem(key)).toBe('0');
    const save = jest.spyOn(data, 'save');
    for (let i = 1; i <= 100; i++) {
      data.setValue(i);
    }
    expect(save).not.toHaveBeenCalled();
    jest.runOnlyPendingTimers();
    expect(save).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(key)).toBe('100');
  });

  test('flushes late updates on pagehide without writing stale batches', async () => {
    const data = new SessionPersistentData(key, () => 1, String, Number);
    const save = jest.spyOn(data, 'save');
    window.dispatchEvent(new Event('beforeunload'));
    expect(sessionStorage.getItem(key)).toBe('1');
    // A final heartbeat can increment the counter in a microtask.
    await Promise.resolve().then(() => data.setValue(2));
    window.dispatchEvent(new Event('pagehide'));
    expect(sessionStorage.getItem(key)).toBe('2');
    window.dispatchEvent(new Event('pagehide'));
    jest.runOnlyPendingTimers();
    expect(save).toHaveBeenCalledTimes(2);
  });

  test('pagehide alone flushes both stores and leaves batching enabled', () => {
    const session = new SessionPersistentData(key, () => 1, String, Number);
    const local = new LocalStoragePersistentData(key, () => 2, String, Number);
    window.dispatchEvent(new Event('pagehide'));
    expect(sessionStorage.getItem(key)).toBe('1');
    expect(localStorage.getItem(key)).toBe('2');
    session.setValue(3);
    local.setValue(4);
    expect(sessionStorage.getItem(key)).toBe('1');
    expect(localStorage.getItem(key)).toBe('2');
    jest.runOnlyPendingTimers();
    expect(sessionStorage.getItem(key)).toBe('3');
    expect(localStorage.getItem(key)).toBe('4');
  });
});
