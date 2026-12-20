const express = require('express');
const calculatorController = require('../controllers/calculator.controller');
const validate = require('../middlewares/validate');
const { calculatorSchema } = require('../lib/schemas');

const router = express.Router();

function routeCalculatorRequest(req, res, next) {
  const hasQueryInput = ['weight', 'height', 'age'].some((key) => req.query[key] !== undefined);
  if (!hasQueryInput) {
    return calculatorController.renderEmptyCalculator(req, res);
  }
  return next();
}

router.get(
  '/',
  routeCalculatorRequest,
  calculatorController.prepareCalculatorFormContext,
  validate(calculatorSchema, 'query'),
  calculatorController.calculate
);

module.exports = router;
