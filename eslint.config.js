// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    rules: {
      // The TypeScript import resolver can't match tsconfig globs when the project path contains
      // parentheses, as "(workout app)" does. `tsc` already checks that "@/" imports resolve.
      'import/no-unresolved': ['error', { ignore: ['^@/'] }],
    },
  },
  { ignores: ['dist/*', '_stitch_reference/*'] },
]);
