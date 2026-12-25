import type { InputSignal, InputSignalWithTransform } from '@angular/core';
import { SIGNAL, signalSetFn } from '@angular/core/primitives/signals';

/**
 * Sets an input of an Angular Aria directive that is a host directive, where no template can bind
 * it.
 */
export function ɵsetInput<T>(
  input: InputSignal<T> | InputSignalWithTransform<T, unknown>,
  value: T,
): void {
  signalSetFn(input[SIGNAL], value);
}
