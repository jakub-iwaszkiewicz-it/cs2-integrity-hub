import { FlatCompat } from '@eslint/eslintrc';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });
const config = [{ ignores: ['.next/**', '**/node_modules/**', 'apps/portfolio-demo/.next/**', 'apps/portfolio-demo/out/**', 'tools/e2e/test-results/**', 'tools/e2e/playwright-report/**'] }, ...compat.extends('next')];
export default config;
