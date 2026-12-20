const ADULT_BMI_MESSAGE = 'Adult BMI categories do not apply to people under 18.';

function round(value, digits) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Pure BMI calculator. It performs no I/O and does not validate input types.
 * Validation belongs in lib/validate.js so this function stays reusable.
 */
function calculateBMI({ weight, height, age }) {
  // Square centimetres first to avoid squaring an inexact value such as 1.6.
  const heightCmSquared = height ** 2;
  const bmiRaw = (weight * 10000) / heightCmSquared;

  if (age < 18) {
    return {
      bmi: round(bmiRaw, 1),
      category: 'age-restricted',
      message: ADULT_BMI_MESSAGE,
    };
  }

  // Allow for floating-point error at an exact threshold, even for fractional heights.
  const below = (threshold) => threshold - bmiRaw > 4 * Number.EPSILON * threshold;
  let category;
  if (below(18.5)) {
    category = 'underweight';
  } else if (below(25)) {
    category = 'normal';
  } else if (below(30)) {
    category = 'overweight';
  } else {
    category = 'obese';
  }

  const heightSquared = heightCmSquared / 10000;
  return {
    bmi: round(bmiRaw, 1),
    category,
    healthyWeightKg: {
      min: round(18.5 * heightSquared, 1),
      max: round(24.9 * heightSquared, 1),
    },
  };
}

module.exports = { ADULT_BMI_MESSAGE, calculateBMI };
