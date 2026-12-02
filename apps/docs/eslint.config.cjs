const baseConfig = require('../../eslint.config.cjs');
const typescriptEslint = require('typescript-eslint');

module.exports = [
  {
    ignores: ['**/dist', '.vitepress/cache']
  },
  ...baseConfig,
  typescriptEslint.configs.disableTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: __dirname
      }
    }
  }
];
