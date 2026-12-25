import { booleanAttribute } from '@angular/core';

/** For a boolean input that falls back to the settings when it is not set. */
export const ɵoptionalBoolean = (value: unknown): boolean | undefined =>
  value == null ? undefined : booleanAttribute(value);
