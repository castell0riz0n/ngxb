/** Pulls the handle of a sheet in steps, some milliseconds apart. Down is positive. */
export async function drag(target: HTMLElement, distances: number[], pause: number): Promise<void> {
  const { left, top } = target.getBoundingClientRect();
  const send = (type: string, distance: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerId: 5,
        clientX: left + 100,
        clientY: top + 10 + distance,
      }),
    );
  send('pointerdown', 0);
  for (const distance of distances) {
    await new Promise((resolve) => setTimeout(resolve, pause));
    send('pointermove', distance);
  }
  send('pointerup', distances.at(-1)!);
}
