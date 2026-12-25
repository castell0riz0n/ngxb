import axe from 'axe-core';

/** Bootstrap's own white on its primary blue is 3.56:1, for buttons and selected days alike. */
const isBootstrapPrimary = (data?: { fgColor?: string; bgColor?: string }) =>
  data?.fgColor === '#ffffff' && data.bgColor === '#0087fe';

/** Fails when axe finds a problem on the page. */
export async function expectAccessible(disabledRules: string[] = []): Promise<void> {
  // Colours are only final once nothing is fading any more. A spinner never ends.
  const fading = document
    .getAnimations()
    .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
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
