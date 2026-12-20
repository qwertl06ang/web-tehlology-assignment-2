const express = require('express');
const doctorsController = require('../controllers/doctors.controller');

const router = express.Router();

router.get('/', doctorsController.renderHome);
router.get('/about', doctorsController.renderAbout);

module.exports = router;
