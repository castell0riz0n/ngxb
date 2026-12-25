it('loads Bootstrap CSS in a real browser', () => {
  const root = getComputedStyle(document.documentElement);
  expect(root.getPropertyValue('--bs-primary-bg')).not.toBe('');
});
