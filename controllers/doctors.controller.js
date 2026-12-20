const doctorsService = require('../services/doctors.service');
const {
  SPECIALTIES,
  SPECIALTY_LABELS,
  WEEKDAYS,
  ALLOWED_SORT_FIELDS,
  SORT_FIELD_LABELS,
  doctorSchema,
} = require('../lib/schemas');

const FLASH_MESSAGES = {
  created: 'Doctor record created successfully.',
  updated: 'Doctor record updated successfully.',
  deleted: 'Doctor record deleted successfully.',
};

function normalizeFormValues(rawBody = {}) {
  let workingDays = [];
  if (Array.isArray(rawBody.workingDays)) {
    workingDays = rawBody.workingDays.map((d) => String(d));
  } else if (rawBody.workingDays !== undefined && rawBody.workingDays !== null && rawBody.workingDays !== '') {
    workingDays = [String(rawBody.workingDays)];
  }

  return {
    fullName: rawBody.fullName ?? '',
    specialty: rawBody.specialty ?? '',
    experienceYears: rawBody.experienceYears ?? '',
    room: rawBody.room ?? '',
    workingDays,
    slotMinutes: rawBody.slotMinutes ?? '',
  };
}

function buildFormLocals({ mode, doctor = null, values, errors = {}, statusError = null }) {
  const isEdit = mode === 'edit';
  return {
    title: isEdit ? `Edit ${doctor.fullName}` : 'Add New Doctor',
    mode,
    actionUrl: isEdit ? `/doctors/${doctor.id}` : '/doctors',
    cancelUrl: isEdit ? `/doctors/${doctor.id}` : '/doctors',
    doctor,
    values,
    errors,
    statusError,
    specialties: SPECIALTIES,
    specialtyLabels: SPECIALTY_LABELS,
    weekdays: WEEKDAYS,
    schema: doctorSchema,
  };
}

async function renderHome(_req, res) {
  const summary = await doctorsService.listDoctors({}, { defaultPaginate: false });
  const specialtyCounts = {};
  for (const key of SPECIALTIES) {
    specialtyCounts[key] = 0;
  }
  for (const doc of summary.items) {
    if (specialtyCounts[doc.specialty] !== undefined) {
      specialtyCounts[doc.specialty] += 1;
    }
  }

  return res.render('home', {
    title: 'Clinic Appointments — Home',
    totalDoctors: summary.totalItems,
    specialtyCounts,
    specialtyLabels: SPECIALTY_LABELS,
  });
}

function renderAbout(_req, res) {
  return res.render('about', {
    title: 'About — Variant 14',
  });
}

async function list(req, res) {
  const isApi = req.baseUrl.startsWith('/api');
  const result = await doctorsService.listDoctors(req.query, { defaultPaginate: !isApi });

  if (isApi) {
    return res.json(result.items);
  }

  function buildPageQuery(targetPage) {
    const params = new URLSearchParams();
    if (result.filters.q) params.set('q', result.filters.q);
    if (result.filters.specialty) params.set('specialty', result.filters.specialty);
    if (result.filters.sort) params.set('sort', result.filters.sort);
    if (result.filters.order) params.set('order', result.filters.order);
    if (result.filters.limit) params.set('limit', String(result.filters.limit));
    params.set('page', String(targetPage));
    return `/doctors?${params.toString()}`;
  }

  return res.render('doctors/list', {
    title: 'Doctors Directory',
    doctors: result.items,
    totalItems: result.totalItems,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    hasPrev: result.hasPrev,
    hasNext: result.hasNext,
    prevUrl: result.hasPrev ? buildPageQuery(result.page - 1) : null,
    nextUrl: result.hasNext ? buildPageQuery(result.page + 1) : null,
    filters: result.filters,
    specialties: SPECIALTIES,
    specialtyLabels: SPECIALTY_LABELS,
    sortFields: ALLOWED_SORT_FIELDS,
    sortFieldLabels: SORT_FIELD_LABELS,
    flashMessage: FLASH_MESSAGES[req.query.msg] || null,
  });
}

function show(req, res) {
  const doctor = req.item;
  if (req.baseUrl.startsWith('/api')) {
    return res.json(doctor);
  }

  return res.render('doctors/show', {
    title: doctor.fullName,
    doctor,
    specialtyLabels: SPECIALTY_LABELS,
    flashMessage: FLASH_MESSAGES[req.query.msg] || null,
  });
}

function renderNewForm(_req, res) {
  return res.render(
    'doctors/form',
    buildFormLocals({
      mode: 'create',
      values: normalizeFormValues({ slotMinutes: 30, experienceYears: 0 }),
    })
  );
}

function renderEditForm(req, res) {
  const doctor = req.item;
  return res.render(
    'doctors/form',
    buildFormLocals({
      mode: 'edit',
      doctor,
      values: normalizeFormValues(doctor),
    })
  );
}

function prepareCreateFormContext(_req, res, next) {
  res.locals.formContext = (req, err) => ({
    view: 'doctors/form',
    locals: buildFormLocals({
      mode: 'create',
      values: normalizeFormValues(req.body),
      errors: err.errors || {},
      statusError: err.message,
    }),
  });
  next();
}

function prepareEditFormContext(_req, res, next) {
  res.locals.formContext = (req, err) => ({
    view: 'doctors/form',
    locals: buildFormLocals({
      mode: 'edit',
      doctor: req.item,
      values: normalizeFormValues(req.body),
      errors: err.errors || {},
      statusError: err.message,
    }),
  });
  next();
}

async function create(req, res) {
  const created = await doctorsService.createDoctor(req.validated);
  return res.redirect(303, `/doctors/${created.id}?msg=created`);
}

async function update(req, res) {
  const updated = await doctorsService.updateDoctor(req.item.id, req.validated);
  return res.redirect(303, `/doctors/${updated.id}?msg=updated`);
}

async function remove(req, res) {
  await doctorsService.deleteDoctor(req.item.id);
  return res.redirect(303, '/doctors?msg=deleted');
}

module.exports = {
  renderHome,
  renderAbout,
  list,
  show,
  renderNewForm,
  renderEditForm,
  prepareCreateFormContext,
  prepareEditFormContext,
  create,
  update,
  remove,
};
