/** Pulls the handle of a sheet in steps, some milliseconds apart. Down is positive. */
export async function drag(target: HTMLElement, distances: number[], pause: number): Promise<void> {
  const { left, top } = target.getBoundingClientRect();
  // As fast as asked for, also on a machine that has a lot to do.
  let timeStamp = 1000;
  const send = (type: string, distance: number) => {
    const event = new PointerEvent(type, {
      bubbles: true,
      pointerId: 5,
      clientX: left + 100,
      clientY: top + 10 + distance,
    });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    target.dispatchEvent(event);
  };
  send('pointerdown', 0);
  for (const distance of distances) {
    await new Promise((resolve) => setTimeout(resolve, pause));
    timeStamp += pause;
    send('pointermove', distance);
  }
  send('pointerup', distances.at(-1)!);
}
