import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import importX from "eslint-plugin-import-x";
import globals from "globals";
import tseslint from "typescript-eslint";

const STYLE_IMPORT_RE = /\.(css|scss|sass|less)(\?.*)?$/;
const GROUP_NAMES = ["style", "global", "@fixfatalflaw/*", "relative"];

const rankOf = (source) => {
  if (STYLE_IMPORT_RE.test(source)) return 0;
  if (source.startsWith("@fixfatalflaw/")) return 2;
  if (source.startsWith(".")) return 3;
  return 1;
};

const localRules = {
  rules: {
    "imports-order": {
      meta: {
        type: "suggestion",
        fixable: "code",
        schema: [],
        messages: {
          misplaced: "Import \"{{source}}\" ({{group}}) is out of order; expected groups: style, global, @fixfatalflaw/*, relative.",
        },
      },
      create(context) {
        const sourceCode = context.sourceCode;
        const lineRange = (node) => {
          const text = sourceCode.text;
          let start = node.range[0];
          while (start > 0 && text[start - 1] !== "\n") start--;
          let end = node.range[1];
          if (text[end] === "\n") end++;
          return [start, end];
        };
        return {
          Program(program) {
            const imports = [];
            for (const stmt of program.body) {
              if (stmt.type === "ImportDeclaration") imports.push(stmt);
              else break;
            }
            if (imports.length < 2) return;

            const entries = imports.map((node, originalIdx) => ({
              node,
              rank: rankOf(node.source.value),
              originalIdx,
            }));
            const sorted = [...entries].sort((a, b) => a.rank - b.rank || a.originalIdx - b.originalIdx);
            const firstMisplaced = entries.findIndex((e, i) => e !== sorted[i]);
            if (firstMisplaced === -1) return;

            const reportOne = (entry, withFix) => {
              context.report({
                node: entry.node,
                messageId: "misplaced",
                data: { source: entry.node.source.value, group: GROUP_NAMES[entry.rank] },
                fix: withFix
                  ? (fixer) => {
                    const [firstStart] = lineRange(imports[0]);
                    const [, lastEnd] = lineRange(imports[imports.length - 1]);
                    const newText = sorted
                      .map((e) => {
                        const [s, t] = lineRange(e.node);
                        return sourceCode.text.slice(s, t);
                      })
                      .join("");
                    return fixer.replaceTextRange([firstStart, lastEnd], newText);
                  }
                  : null,
              });
            };

            reportOne(entries[firstMisplaced], true);
            for (let i = firstMisplaced + 1; i < entries.length; i++) {
              if (entries[i] !== sorted[i]) reportOne(entries[i], false);
            }
          },
        };
      },
    },
  },
};

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/coverage/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
      },
    },
    plugins: {
      "@stylistic": stylistic,
      "import": importX,
      local: localRules,
    },
    rules: {
      "@stylistic/indent": ["warn", 2, { SwitchCase: 1 }],
      "@stylistic/linebreak-style": ["warn", "unix"],
      "@stylistic/quotes": ["warn", "double"],
      "@stylistic/semi": ["warn", "always"],
      "@stylistic/no-multi-spaces": "warn",
      "@stylistic/comma-dangle": ["error", {
        arrays: "always-multiline",
        objects: "always-multiline",
        imports: "always-multiline",
        exports: "always-multiline",
        functions: "always-multiline",
        enums: "always-multiline",
        tuples: "always-multiline",
        generics: "ignore",
      }],
      "@stylistic/arrow-parens": ["error", "always"],
      "@stylistic/object-curly-spacing": ["warn", "always"],
      "@stylistic/keyword-spacing": ["warn", { before: true, after: true }],
      "@stylistic/key-spacing": ["warn", { beforeColon: false, afterColon: true }],
      "@stylistic/space-infix-ops": "warn",
      "@stylistic/comma-spacing": "warn",
      "@stylistic/brace-style": "warn",
      "@stylistic/arrow-spacing": "warn",
      "@stylistic/space-before-blocks": "warn",
      "@stylistic/function-call-spacing": "warn",
      "@stylistic/type-annotation-spacing": "warn",
      "@stylistic/space-before-function-paren": ["error", {
        anonymous: "always",
        named: "never",
      }],
      "@stylistic/member-delimiter-style": ["warn", {
        multiline: { delimiter: "none", requireLast: false },
      }],

      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-empty-function": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": "warn",
      "no-unused-vars": "warn",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/explicit-member-accessibility": ["error", {
        accessibility: "explicit",
        overrides: { constructors: "no-public" },
      }],
      "@typescript-eslint/consistent-type-imports": ["warn", {
        prefer: "type-imports",
        disallowTypeAnnotations: false,
      }],

      "no-async-promise-executor": "off",
      "no-empty": "off",
      "no-console": "warn",
      "no-debugger": "warn",
      "no-constant-condition": "off",
      "object-shorthand": ["error", "properties", { avoidQuotes: true }],

      "import/newline-after-import": ["error", { count: 1 }],
      "local/imports-order": "warn",
    },
  },
);
