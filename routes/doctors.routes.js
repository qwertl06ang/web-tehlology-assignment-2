const express = require('express');
const doctorsController = require('../controllers/doctors.controller');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const { doctorSchema } = require('../lib/schemas');

const router = express.Router();

router.get('/', doctorsController.list);
router.get('/new', doctorsController.renderNewForm);
router.post(
  '/',
  doctorsController.prepareCreateFormContext,
  validate(doctorSchema),
  doctorsController.create
);

router.get('/:id', loadItem, doctorsController.show);
router.get('/:id/edit', loadItem, doctorsController.renderEditForm);
router.post(
  '/:id',
  loadItem,
  doctorsController.prepareEditFormContext,
  validate(doctorSchema),
  doctorsController.update
);
router.post('/:id/delete', loadItem, doctorsController.remove);

module.exports = router;
