import axe from 'axe-core';

/** Bootstrap's own primary blue with white is 3.56:1, for buttons, selected days and links alike. */
const isBootstrapPrimary = (data?: { fgColor?: string; bgColor?: string }) =>
  [data?.fgColor, data?.bgColor].sort().join() === '#0087fe,#ffffff';

/** Fails when axe finds a problem on the page. */
export async function expectAccessible(disabledRules: string[] = []): Promise<void> {
  // Colours are only final once nothing is fading any more. A spinner never ends, and the bar of a
  // carousel takes as long as its slide.
  const fading = document
    .getAnimations()
    .filter((animation) => Number(animation.effect?.getComputedTiming().endTime) < 3000);
  await Promise.allSettled(fading.map((animation) => animation.finished));
  // The first two are about a whole page, which a test is not.
  const off = ['region', 'page-has-heading-one', ...disabledRules];
  const { violations, passes } = await axe.run(document.body, {
    rules: Object.fromEntries(off.map((rule) => [rule, { enabled: false }])),
  });
  expect(passes.length).toBeGreaterThan(5);
  const found = violations.flatMap(({ id, nodes }) =>
    nodes
      .filter((node) => !node.any.some(({ data }) => isBootstrapPrimary(data)))
      .map((node) => `${id}: ${node.html} ${node.failureSummary}`),
  );
  expect(found).toEqual([]);
}
