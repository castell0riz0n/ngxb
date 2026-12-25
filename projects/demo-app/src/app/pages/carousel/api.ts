import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsCarousel]',
    text: 'Goes on .carousel, which needs an aria-label. next(), prev(), play() and pause() are methods, current() and isPlaying() are signals.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['active', 'number', '0', 'Two-way. The index of the slide in view.'],
      ['ends', "'wrap' | 'stop'", "'wrap'", 'What comes after the last slide.'],
      [
        'autoplay',
        'boolean',
        'false',
        'Moves on by itself. Does not start for people who asked for less motion.',
      ],
      ['interval', 'number', '5000', 'Milliseconds that autoplay shows a slide.'],
      ['pauseOnHover', 'boolean', 'true', 'Waits while the mouse is over it.'],
      ['keyboard', 'boolean', 'true', 'Whether the left and right arrow keys work.'],
      ['slid', 'number', '', 'The index of a slide that has come to rest.'],
    ],
  },
  {
    title: 'Parts',
    text: 'All of them go inside [bsCarousel]. For a button elsewhere, use the methods.',
    columns: ['Selector', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '[bsCarouselItem]',
        'On each .carousel-item. Named “Slide 1 of 3” unless it has an aria-label. interval is its own time for autoplay.',
      ],
      ['button[bsCarouselPrev]', 'One slide back.'],
      ['button[bsCarouselNext]', 'One slide on.'],
      ['button[bsCarouselTo]="index"', 'Leads to a slide. Goes inside .carousel-indicators.'],
      [
        'button[bsCarouselPlayPause]',
        'Stops and starts autoplay. Put both icons in it: .carousel-icon-pause and .carousel-icon-play.',
      ],
    ],
  },
  {
    title: 'provideBsConfig({ carousel })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['labels', '{ slide(n, total), play, pause }', 'Names for screen readers, in your language.'],
    ],
  },
  {
    title: 'CSS variables of .carousel',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '--bs-carousel-items, --bs-carousel-items-gap, --bs-carousel-items-peek',
        'How many slides are in view, the space between them, and how much of the next one shows.',
      ],
      ['--bs-carousel-control-icon-width', 'Size of the arrows.'],
      [
        '--bs-carousel-indicator-width, --bs-carousel-indicator-height, --bs-carousel-indicator-bg',
        'The indicators.',
      ],
      [
        '--bs-carousel-indicator-progress-bg',
        'The time left, on the indicator of a playing carousel.',
      ],
      ['--bs-carousel-fade-duration', 'Fading.'],
    ],
  },
];
