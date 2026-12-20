const doctorsService = require('../services/doctors.service');

async function loadItem(req, res, next) {
  const doctor = await doctorsService.getDoctorById(req.params.id);
  req.item = doctor;
  res.locals.item = doctor;
  next();
}

module.exports = loadItem;
