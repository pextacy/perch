'use strict';

// Local ESLint plugin enforcing Perch's non-negotiable golden rules (CLAUDE.md §0)
// at lint time, so they fail CI rather than relying on review.

// Broad match for gradient packages in import/require sources.
const GRADIENT = /gradient/i;
// Strict match for actual gradient values in string literals (CSS-style),
// so referencing the word "gradient" in config/test strings is not flagged.
const GRADIENT_USAGE = /(?:linear|radial|conic|repeating-linear|repeating-radial)-gradient\s*\(/i;
const HEX = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const FUNC_COLOR = /\b(?:rgb|rgba|hsl|hsla)\s*\(/i;
// Photo/avatar-style fields are forbidden for seekers (company `logo` is allowed).
const PHOTO_FIELD =
  /^(?:photo|photos|avatar|profilePhoto|profilePicture|profileImage|photoUrl|photoPath|photo_url|photo_path|avatarUrl|avatarPath|avatar_url|avatar_path|seekerPhoto|seeker_photo)$/i;

function reportGradientSource(context, node, value) {
  if (typeof value === 'string' && GRADIENT.test(value)) {
    context.report({
      node,
      messageId: 'gradientImport',
      data: { name: value },
    });
  }
}

const noGradients = {
  meta: {
    type: 'problem',
    docs: { description: 'No gradients anywhere (CLAUDE.md §0.1).' },
    schema: [],
    messages: {
      gradientImport:
        'No gradients (CLAUDE §0.1): "{{name}}" is a gradient package — use a solid token.',
      gradientIdent: 'No gradients (CLAUDE §0.1): {{name}} is forbidden; use a solid color token.',
      gradientString: 'No gradients (CLAUDE §0.1): gradient string literals are forbidden.',
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        reportGradientSource(context, node.source, node.source.value);
      },
      "CallExpression[callee.name='require']"(node) {
        const arg = node.arguments[0];
        if (arg && arg.type === 'Literal') reportGradientSource(context, arg, arg.value);
      },
      Identifier(node) {
        if (node.name === 'LinearGradient' || node.name === 'RadialGradient') {
          context.report({ node, messageId: 'gradientIdent', data: { name: node.name } });
        }
      },
      Literal(node) {
        if (typeof node.value === 'string' && GRADIENT_USAGE.test(node.value)) {
          context.report({ node, messageId: 'gradientString' });
        }
      },
    };
  },
};

const noColorLiterals = {
  meta: {
    type: 'problem',
    docs: {
      description: 'No raw color literals in components; import from theme tokens (CLAUDE.md §5).',
    },
    schema: [],
    messages: {
      colorLiteral:
        'No color literals (CLAUDE §5): "{{value}}" — import the color from src/theme/tokens.ts.',
    },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value !== 'string') return;
        if (HEX.test(node.value.trim()) || FUNC_COLOR.test(node.value)) {
          context.report({ node, messageId: 'colorLiteral', data: { value: node.value } });
        }
      },
      TemplateElement(node) {
        const raw = node.value && node.value.cooked;
        if (typeof raw === 'string' && FUNC_COLOR.test(raw)) {
          context.report({ node, messageId: 'colorLiteral', data: { value: raw } });
        }
      },
    };
  },
};

const noSeekerPhoto = {
  meta: {
    type: 'problem',
    docs: { description: 'Seekers never have photos/avatars (CLAUDE.md §0.5, PRD §6).' },
    schema: [],
    messages: {
      photoField:
        'No seeker photos (CLAUDE §0.5): "{{name}}" is a photo/avatar field — seekers have none (company `logo` only).',
    },
  },
  create(context) {
    function check(node, name) {
      if (typeof name === 'string' && PHOTO_FIELD.test(name)) {
        context.report({ node, messageId: 'photoField', data: { name } });
      }
    }
    return {
      Property(node) {
        if (node.key && (node.key.type === 'Identifier' || node.key.type === 'Literal')) {
          check(node.key, node.key.name ?? node.key.value);
        }
      },
      // TS interface/type members (e.g. generated DB row shapes, props).
      TSPropertySignature(node) {
        if (node.key && (node.key.type === 'Identifier' || node.key.type === 'Literal')) {
          check(node.key, node.key.name ?? node.key.value);
        }
      },
      JSXAttribute(node) {
        if (node.name && node.name.type === 'JSXIdentifier') check(node.name, node.name.name);
      },
    };
  },
};

module.exports = {
  rules: {
    'no-gradients': noGradients,
    'no-color-literals': noColorLiterals,
    'no-seeker-photo': noSeekerPhoto,
  },
};
