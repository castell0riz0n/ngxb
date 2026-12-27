import { inject, LOCALE_ID } from '@angular/core';
import { ɵinjectBsConfig } from '../config/config';

/** The language of numbers and dates where nothing nearer says one. Call in an injection context. */
export const ɵinjectLocale = (): string => ɵinjectBsConfig().locale ?? inject(LOCALE_ID);
