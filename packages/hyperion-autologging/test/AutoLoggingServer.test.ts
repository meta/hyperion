/**
 * Copyright (c) Meta Platforms, Inc. and affiliates. All Rights Reserved.
 *
 * @jest-environment jsdom
 */

'use strict';

import { Channel } from 'hyperion-channel/src/Channel';
import type { ALChannelSurfaceEvent } from '../src/ALSurfaceEventData';

it('does not schedule a save until the event index is used', async () => {
  jest.useFakeTimers();
  try {
    sessionStorage.clear();
    const index = await import('../src/ALEventIndex');
    expect(jest.getTimerCount()).toBe(0);
    expect(index.getLastUsedEventIndex()).toBe(-1);
    expect(index.getNextEventIndex()).toBe(0);
    expect(index.getNextEventIndex()).toBe(1);
    jest.runOnlyPendingTimers();
    expect(sessionStorage.getItem('alcei')).toBe('1');
  } finally {
    jest.useRealTimers();
  }
});

it('does not subscribe to navigation with only a location polyfill', async () => {
  const add = jest.spyOn(window, 'addEventListener');
  const create = Object.getOwnPropertyDescriptor(document, 'createElement');
  try {
    Object.defineProperty(document, 'createElement', {
      configurable: true,
      value: undefined,
    });
    jest.doMock('hyperion-dom/src/IHistory', () => ({}));
    await import('../src/MainPageUrl');
    expect(add.mock.calls.map(([name]) => name)).not.toContain('popstate');
    expect(add.mock.calls.map(([name]) => name)).not.toContain('hashchange');
  } finally {
    if (create) {
      Object.defineProperty(document, 'createElement', create);
    } else {
      Reflect.deleteProperty(document, 'createElement');
    }
    add.mockRestore();
    jest.dontMock('hyperion-dom/src/IHistory');
  }
});

it('initializes surface context once without starting web plugins', async () => {
  const createWebAutoLoggingPlugins = jest.fn();
  jest.doMock('../src/ALWebPlugins', () => ({ createWebAutoLoggingPlugins }));
  const AutoLogging = await import('../src/AutoLogging');
  const { ALSurfaceChannel } = await import('../src/ALSurfaceEventData');
  const { ALSurfaceContextInstance } = await import('../src/ALSurfaceContext');
  const { ReactModule } = await import('hyperion-react/src/IReact');
  const react = await import('react');
  const channel = new Channel<ALChannelSurfaceEvent>();
  const options = { channel, react: { ReactModule: react } };
  expect(AutoLogging.initSurfaces(options)).toBe(true);
  expect(AutoLogging.initSurfaces(options)).toBe(false);
  expect(ALSurfaceChannel.get()).toBe(channel);
  expect(ALSurfaceContextInstance.isSet()).toBe(true);
  expect(ReactModule.get()).toBe(react);
  expect(createWebAutoLoggingPlugins).not.toHaveBeenCalled();
});
