import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Which files',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['multiple', 'boolean', 'false', 'Without it, a new file takes the place of the last one.'],
      ['accept', 'string', '', 'As the attribute of an input: .png, image/*, application/pdf.'],
      ['maxFileSize', 'number', '', 'In bytes, for each file.'],
      ['maxFiles', 'number', '', 'With multiple.'],
      [
        'directory',
        'boolean',
        'false',
        'Takes a folder with everything in it. Use it with multiple.',
      ],
    ],
  },
  {
    title: 'In a form',
    text: 'Works in every kind of form. The value is an array with multiple, else one file or null. A form can empty the list, but not fill it: a file cannot be made from what a form stores. In a signal form, required takes an empty array for a value, so use minLength(path, 1) with multiple.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'BsUploadFile[] | BsUploadFile | null', 'null', 'Two-way, for use without a form.'],
      [
        'valueMapper',
        '(file) => unknown',
        '',
        'What stands in the form for a file, such as its name.',
      ],
      ['disabled', 'boolean', 'false', ''],
      ['showInvalid', 'boolean', 'false', 'Draws the red border.'],
      ['inputId', 'string', 'generated', 'For the for of a label.'],
      ['locale', 'string', 'LOCALE_ID', 'For sizes.'],
    ],
  },
  {
    title: 'Outputs, signals and methods',
    text: 'As #upload="bsFileUpload".',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['(fileAdded), (fileRemoved)', 'BsUploadFile', 'fileRemoved is silent when a form is reset.'],
      ['(fileRejected)', '{ file, reason }', "The reason is 'type', 'size' or 'count'."],
      ['files()', 'BsUploadFile[]', 'The list.'],
      ['rejections()', '{ file, reason }[]', 'Those of the last drop or choice.'],
      ['isDragging()', 'boolean', 'Whether files are held over it.'],
      ['browse()', 'void', 'Opens the picker. Browsers allow it only after a press.'],
      ['remove(id), clear()', 'void', ''],
    ],
  },
  {
    title: 'BsUploadFile',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['id', 'string', 'Made up by the component.'],
      ['file', 'File', 'What the browser gave.'],
      ['name, size, type', 'string, number, string', 'Those of the file.'],
      ['path', 'string', 'Where it was in its folder. Else its name.'],
    ],
  },
  {
    title: 'Templates',
    columns: ['Name', 'Gives', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'ng-template[bsUploadDropzone]',
        'browse, dragging',
        'In place of the button. It needs one of its own.',
      ],
      ['ng-template[bsUploadItem]', '$implicit, remove', 'In place of a row of the list.'],
    ],
  },
  {
    title: 'provideBsConfig({ fileUpload })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['locale', 'string', 'For sizes.'],
      ['labels', 'Partial<BsFileUploadLabels>', 'All texts, also those for screen readers.'],
    ],
  },
];
