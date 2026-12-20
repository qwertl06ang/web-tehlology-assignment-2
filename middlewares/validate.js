const { ValidationError } = require('../lib/errors');

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseStrictDate(text) {
  const dateOnlyMatch = ISO_DATE_ONLY_PATTERN.exec(text);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate.getTime();
  }

  const parsed = Date.parse(text);
  return Number.isNaN(parsed) ? null : parsed;
}

function checkRange(num, rule, label, unit = '') {
  const suffix = unit ? ` ${unit}` : '';
  if (rule.min !== undefined && rule.max !== undefined) {
    if (num < rule.min || num > rule.max) {
      return `${label} must be between ${rule.min} and ${rule.max}${suffix}`;
    }
  } else if (rule.min !== undefined && num < rule.min) {
    return `${label} must be at least ${rule.min}${suffix}`;
  } else if (rule.max !== undefined && num > rule.max) {
    return `${label} must be at most ${rule.max}${suffix}`;
  }
  return null;
}

function validateData(schema, rawInput = {}) {
  const input = rawInput && typeof rawInput === 'object' ? rawInput : {};
  const validated = {};
  const errors = {};

  for (const [field, rule] of Object.entries(schema)) {
    const label = rule.label || field;
    const rawValue = input[field];

    if (rule.type === 'array') {
      let list = [];
      if (Array.isArray(rawValue)) {
        list = rawValue.map((item) => String(item).trim()).filter(Boolean);
      } else if (rawValue !== undefined && rawValue !== null && String(rawValue).trim() !== '') {
        list = [String(rawValue).trim()];
      }
      list = Array.from(new Set(list));

      if (list.length === 0) {
        if (rule.required) {
          errors[field] = `${label} is required`;
        } else {
          validated[field] = [];
        }
        continue;
      }

      const rangeError = checkRange(list.length, rule, label, 'item(s)');
      if (rangeError) {
        errors[field] = rangeError;
        continue;
      }

      const allowed = rule.values || rule.enum;
      if (Array.isArray(allowed)) {
        const invalidItem = list.find((item) => !allowed.includes(item));
        if (invalidItem !== undefined) {
          errors[field] = `${label} contains invalid value "${invalidItem}". Allowed: ${allowed.join(', ')}`;
          continue;
        }
      }

      validated[field] = list;
      continue;
    }

    if (Array.isArray(rawValue) || (rawValue !== null && typeof rawValue === 'object')) {
      errors[field] = `${label} must be a valid ${rule.type}`;
      continue;
    }

    const text = rawValue === undefined || rawValue === null ? '' : String(rawValue).trim();

    if (text === '') {
      if (rule.required) {
        errors[field] = `${label} is required`;
      } else {
        validated[field] = null;
      }
      continue;
    }

    switch (rule.type) {
      case 'string': {
        const lengthError = checkRange(text.length, rule, label, 'characters');
        if (lengthError) {
          errors[field] = lengthError;
          break;
        }
        if (rule.pattern && !rule.pattern.test(text)) {
          errors[field] = rule.patternMessage || `${label} has an invalid format`;
          break;
        }
        validated[field] = text;
        break;
      }

      case 'number':
      case 'integer': {
        if (typeof rawValue === 'boolean' || !NUMBER_PATTERN.test(text)) {
          errors[field] = `${label} must be a valid ${rule.type}`;
          break;
        }
        const num = Number(text);
        if (!Number.isFinite(num)) {
          errors[field] = `${label} must be a finite number`;
          break;
        }
        if (rule.type === 'integer' && !Number.isInteger(num)) {
          errors[field] = `${label} must be a whole integer`;
          break;
        }
        const rangeError = checkRange(num, rule, label);
        if (rangeError) {
          errors[field] = rangeError;
          break;
        }
        validated[field] = num;
        break;
      }

      case 'date': {
        const timestamp = parseStrictDate(text);
        if (timestamp === null) {
          errors[field] = `${label} must be a valid date`;
          break;
        }
        if (rule.min !== undefined) {
          const minTs = parseStrictDate(String(rule.min));
          if (minTs !== null && timestamp < minTs) {
            errors[field] = `${label} must not be earlier than ${rule.min}`;
            break;
          }
        }
        if (rule.max !== undefined) {
          const maxTs = parseStrictDate(String(rule.max));
          if (maxTs !== null && timestamp > maxTs) {
            errors[field] = `${label} must not be later than ${rule.max}`;
            break;
          }
        }
        validated[field] = text;
        break;
      }

      case 'enum': {
        const allowed = rule.values || rule.enum || [];
        if (!allowed.includes(text)) {
          errors[field] = `${label} must be one of: ${allowed.join(', ')}`;
          break;
        }
        validated[field] = text;
        break;
      }

      default:
        errors[field] = `Unsupported schema type "${rule.type}" for ${label}`;
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    values: validated,
    errors,
  };
}

function validate(schema, source = 'body') {
  if (!schema || typeof schema !== 'object') {
    throw new TypeError('validate(schema) requires a plain schema object');
  }

  return function validationMiddleware(req, _res, next) {
    const rawData = req[source] || {};
    const result = validateData(schema, rawData);

    if (!result.ok) {
      return next(new ValidationError('Validation failed. Please check the entered fields.', result.errors));
    }

    req.validated = result.values;
    return next();
  };
}

module.exports = validate;
module.exports.validate = validate;
module.exports.validateData = validateData;
