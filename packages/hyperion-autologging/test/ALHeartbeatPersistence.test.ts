/**
 * Copyright (c) Meta Platforms, Inc. and affiliates. All Rights Reserved.
 *
 * @jest-environment jsdom
 */

import { Channel } from 'hyperion-channel/src/Channel';
import type { ALChannelHeartbeatEvent } from '../src/ALHeartbeat';
import type { ALChannelUIEvent } from '../src/ALUIEventPublisher';

it('persists the final heartbeat index when the page is hidden', async () => {
  jest.useFakeTimers({ doNotFake: ['performance'] });
  try {
    const { start, ALHeartbeatType } = await import('../src/ALHeartbeat');
    const channel = new Channel<ALChannelHeartbeatEvent & ALChannelUIEvent>();
    const events: [string, number][] = [];
    channel.addListener('al_heartbeat_event', (event) => {
      events.push([event.heartbeatType, event.eventIndex]);
    });
    start({ channel });
    window.dispatchEvent(new Event('beforeunload'));
    await Promise.resolve();
    expect(events).toEqual([
      [ALHeartbeatType.START, 0],
      [ALHeartbeatType.STOP, 1],
    ]);
    window.dispatchEvent(new Event('pagehide'));
    expect(sessionStorage.getItem('alcei')).toBe('1');
  } finally {
    jest.useRealTimers();
  }
});
