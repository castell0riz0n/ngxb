import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'What is on this page',
    columns: ['Name', 'From', 'For'],
    codeColumns: 2,
    rows: [
      ['<bs-skeleton>', '@whiteink/ngxb/skeleton', 'Holds the place of what is still loading.'],
      ['<bs-circular-progress>', '@whiteink/ngxb/progress', 'How far something is.'],
      ['<bs-copy-button>', '@whiteink/ngxb/copy-button', 'Copies a text and says so.'],
      ['<bs-rating>', '@whiteink/ngxb/rating', 'Stars, also half ones.'],
      ['BsDialogService.confirm', '@whiteink/ngxb/dialog', 'Asks before something is gone.'],
      ['<bs-empty-state>', '@whiteink/ngxb/empty-state', 'Says why a list is empty.'],
    ],
  },
];
