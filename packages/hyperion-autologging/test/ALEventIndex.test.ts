/**
 * Copyright (c) Meta Platforms, Inc. and affiliates. All Rights Reserved.
 *
 * @jest-environment jsdom
 */

import 'jest';

import { Channel } from 'hyperion-channel/src/Channel';
import * as ALCustomEvent from '../src/ALCustomEvent';

test('continues event indexing after reloading with one saved event', () => {
  const channel = new Channel<ALCustomEvent.ALChannelCustomEvent>();
  expect(ALCustomEvent.emitALCustomEvent(channel, {}).eventIndex).toBe(0);

  window.dispatchEvent(new Event('beforeunload'));
  expect(sessionStorage.getItem('alcei')).toBe('0');

  jest.isolateModules(() => {
    const reloaded = jest.requireActual<typeof ALCustomEvent>(
      '../src/ALCustomEvent'
    );
    expect(reloaded.emitALCustomEvent(channel, {}).eventIndex).toBe(1);
  });
});
