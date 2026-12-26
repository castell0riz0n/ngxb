// The browsers on GitHub's computers sometimes stand still for seconds. A test that fails there may
// try again twice; one that is broken fails each time.
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { retry: 2 } });
