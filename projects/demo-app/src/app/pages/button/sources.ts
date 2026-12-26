// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import actionSource from './examples/action.ts' with { loader: 'text' };
import basicSource from './examples/basic.ts' with { loader: 'text' };
import busySource from './examples/busy.ts' with { loader: 'text' };
import disabledReasonSource from './examples/disabled-reason.ts' with { loader: 'text' };
import groupSource from './examples/group.ts' with { loader: 'text' };
import signSource from './examples/sign.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  action: actionSource,
  busy: busySource,
  'disabled-reason': disabledReasonSource,
  sign: signSource,
  basic: basicSource,
  group: groupSource,
};
