import { ɵtransitionsEnd } from './transition';

describe('ɵtransitionsEnd', () => {
  it('is over at once where nothing moves, as in the unit tests of an app', async () => {
    await expect(ɵtransitionsEnd(document.createElement('div'))).resolves.toBeUndefined();
  });
});
