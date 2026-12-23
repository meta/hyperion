/**
 * Copyright (c) Meta Platforms, Inc. and affiliates. All Rights Reserved.
 */

'use strict';

import { SessionPersistentData } from "hyperion-util/src/PersistentData";

let _eventIndex: SessionPersistentData<number> | undefined;

function getEventIndex(): SessionPersistentData<number> {
  // Constructing the store schedules a save; importing AutoLogging must not.
  return (_eventIndex ??= new SessionPersistentData<number>(
    "alcei",
    () => -1,
    v => '' + v,
    v => parseInt(v) || -1
  ));
}

/**
 * getEventIndex:
 * Increment and return an event index:
 * this prevents duplicate allocation of indices.
 * To keep indices contigous,
 * each time an index is requested,
 * it must be consumed
 */
export function getNextEventIndex(): number {
  const index = getEventIndex();
  return index.setValue(index.getValue() + 1);
}

/**
 * getLastUsedEventIndex:
 * Returns the event index without incrementing, this is useful for linking to AutoLogging events externally
 */
export function getLastUsedEventIndex(): number {
  return getEventIndex().getValue();
}
