const { calculateBMI } = require('../lib/calculator');
const { calculatorSchema } = require('../lib/schemas');

const CATEGORY_INFO = {
  underweight: { label: 'Underweight', badgeClass: 'badge-warning' },
  normal: { label: 'Normal weight', badgeClass: 'badge-success' },
  overweight: { label: 'Overweight', badgeClass: 'badge-warning' },
  obese: { label: 'Obese', badgeClass: 'badge-danger' },
  'age-restricted': { label: 'Age-restricted (< 18)', badgeClass: 'badge-info' },
};

function extractCalculatorValues(source = {}) {
  return {
    weight: source.weight ?? '',
    height: source.height ?? '',
    age: source.age ?? '',
  };
}

function prepareCalculatorFormContext(_req, res, next) {
  res.locals.formContext = (req, err) => ({
    view: 'calculator',
    locals: {
      title: 'BMI & Healthy Weight Calculator',
      values: extractCalculatorValues(req.query),
      errors: err.errors || {},
      result: null,
      categoryInfo: null,
      schema: calculatorSchema,
    },
  });
  next();
}

function renderEmptyCalculator(_req, res) {
  return res.render('calculator', {
    title: 'BMI & Healthy Weight Calculator',
    values: extractCalculatorValues(),
    errors: {},
    result: null,
    categoryInfo: null,
    schema: calculatorSchema,
  });
}

function calculate(req, res) {
  const input = req.validated;
  const result = calculateBMI(input);
  const calculatedAt = new Date().toISOString();

  if (req.baseUrl.startsWith('/api')) {
    return res.json({
      input,
      result,
      calculatedAt,
    });
  }

  return res.render('calculator', {
    title: 'BMI & Healthy Weight Calculator',
    values: extractCalculatorValues(input),
    errors: {},
    result,
    input,
    calculatedAt,
    categoryInfo: CATEGORY_INFO[result.category] || CATEGORY_INFO['age-restricted'],
    schema: calculatorSchema,
  });
}

module.exports = {
  prepareCalculatorFormContext,
  renderEmptyCalculator,
  calculate,
};
