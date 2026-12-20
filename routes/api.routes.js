const express = require('express');
const doctorsController = require('../controllers/doctors.controller');
const calculatorController = require('../controllers/calculator.controller');
const loadItem = require('../middlewares/load-item');
const validate = require('../middlewares/validate');
const { calculatorSchema } = require('../lib/schemas');

const router = express.Router();

router.get('/doctors', doctorsController.list);
router.get('/doctors/:id', loadItem, doctorsController.show);
router.get('/calculate', validate(calculatorSchema, 'query'), calculatorController.calculate);

module.exports = router;
