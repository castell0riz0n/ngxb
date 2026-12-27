// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import codeSource from './examples/code.ts' with { loader: 'text' };
import commentSource from './examples/comment.ts' with { loader: 'text' };
import contentsSource from './examples/contents.ts' with { loader: 'text' };
import directionsSource from './examples/directions.ts' with { loader: 'text' };
import editorSource from './examples/editor.ts' with { loader: 'text' };
import uploadSource from './examples/upload.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  code: codeSource,
  comment: commentSource,
  contents: contentsSource,
  directions: directionsSource,
  editor: editorSource,
  upload: uploadSource,
};
