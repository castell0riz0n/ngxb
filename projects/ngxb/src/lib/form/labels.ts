/**
 * A text, or what makes one. `limit` is what the control says it allows, such as the lowest number,
 * written with the digits of the language. `error` is all that the control says.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each kind has a shape of its own
export type BsErrorText = string | ((limit: string, error: any) => string);

export interface BsFormLabels {
  /** For every kind of error, such as `required`. `other` is for those that are not here. */
  errors: Record<string, BsErrorText>;
  /** The heading of the summary. */
  summary: (count: number) => string;
}

export interface BsFormConfig {
  labels?: Partial<BsFormLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    form?: BsFormConfig;
  }
}

export const ɵFORM_LABELS: BsFormLabels = {
  errors: {
    required: 'Fill in this field.',
    email: 'Enter an e-mail address, such as name@example.com.',
    min: (limit) => `Enter ${limit} or more.`,
    max: (limit) => `Enter ${limit} or less.`,
    minLength: (limit) => `Enter at least ${limit} characters.`,
    maxLength: (limit) => `Enter at most ${limit} characters.`,
    minDate: 'Choose a later date.',
    maxDate: 'Choose an earlier date.',
    pattern: 'Enter it in the form that is asked for.',
    bsDateInvalid: 'Enter a date, or choose one from the calendar.',
    bsDateMin: 'Choose a later date.',
    bsDateMax: 'Choose an earlier date.',
    bsDateDisabled: 'Choose another day.',
    bsTimeInvalid: 'Enter a time.',
    bsTimeMin: (limit) => `Enter ${limit} or later.`,
    bsTimeMax: (limit) => `Enter ${limit} or earlier.`,
    bsMask: 'Complete this field.',
    bsUploading: 'Wait until the files are uploaded.',
    bsUploadFailed: (limit, { count }) =>
      count === 1
        ? 'One file was not uploaded. Try again, or remove it.'
        : `${limit} files were not uploaded. Try again, or remove them.`,
    bsNationalId: 'Check the national ID.',
    bsLegalId: 'Check the ID of the company.',
    bsBankCard: 'Check the number of the card.',
    bsSheba: 'Check the Sheba.',
    bsIranMobile: 'Check the mobile number.',
    bsIranLandline: 'Check the telephone number.',
    bsIranPostalCode: 'Check the postal code.',
    other: 'Check this field.',
  },
  summary: (count) => (count === 1 ? '1 thing to correct' : `${count} things to correct`),
};
