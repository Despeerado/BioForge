import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{ ignores: ['dist', 'node_modules', 'playwright-report', 'test-results', '.claude', '.impeccable'] },
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		files: ['src/**/*.ts'],
		languageOptions: { globals: globals.browser },
	},
	{
		files: ['tools/**/*.ts', 'tests/**/*.ts', '*.config.ts', 'scripts/**/*.mjs', 'tools/**/*.mjs'],
		languageOptions: { globals: { ...globals.node, ...globals.browser } },
	},
);
