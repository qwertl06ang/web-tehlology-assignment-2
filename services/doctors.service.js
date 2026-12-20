const { randomUUID } = require('node:crypto');
const repository = require('../models/doctors.repository');
const { ValidationError, NotFoundError, ConflictError } = require('../lib/errors');
const {
  SPECIALTIES,
  SPECIALTY_LABELS,
  WEEKDAYS,
  ALLOWED_SORT_FIELDS,
} = require('../lib/schemas');

const DEFAULT_PAGE_LIMIT = 6;
const MAX_PAGE_LIMIT = 50;

function normalizeRoom(room) {
  return String(room).trim().toUpperCase();
}

function normalizeWorkingDays(days) {
  const selected = new Set(Array.isArray(days) ? days : [days]);
  return WEEKDAYS.filter((day) => selected.has(day));
}

function parsePositiveInt(rawValue) {
  const text = String(rawValue).trim();
  if (!/^\d+$/.test(text)) {
    return null;
  }
  const num = Number(text);
  if (!Number.isInteger(num) || num < 1) {
    return null;
  }
  return num;
}

function validateListQuery(rawQuery = {}, { defaultPaginate = false } = {}) {
  const errors = {};

  const q = rawQuery.q !== undefined && rawQuery.q !== null ? String(rawQuery.q).trim() : '';
  const specialty = rawQuery.specialty !== undefined && rawQuery.specialty !== null
    ? String(rawQuery.specialty).trim()
    : '';
  const sort = rawQuery.sort !== undefined && rawQuery.sort !== null && String(rawQuery.sort).trim() !== ''
    ? String(rawQuery.sort).trim()
    : 'fullName';
  const order = rawQuery.order !== undefined && rawQuery.order !== null && String(rawQuery.order).trim() !== ''
    ? String(rawQuery.order).trim().toLowerCase()
    : 'asc';

  if (specialty !== '' && !SPECIALTIES.includes(specialty)) {
    errors.specialty = `Specialty must be one of: ${SPECIALTIES.join(', ')}`;
  }

  if (!ALLOWED_SORT_FIELDS.includes(sort)) {
    errors.sort = `Sort field must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`;
  }

  if (order !== 'asc' && order !== 'desc') {
    errors.order = 'Order must be either "asc" or "desc"';
  }

  const hasExplicitPagination = rawQuery.page !== undefined || rawQuery.limit !== undefined;
  const shouldPaginate = defaultPaginate || hasExplicitPagination;

  let page = 1;
  let limit = DEFAULT_PAGE_LIMIT;

  if (rawQuery.page !== undefined && String(rawQuery.page).trim() !== '') {
    const parsedPage = parsePositiveInt(rawQuery.page);
    if (parsedPage === null) {
      errors.page = 'Page must be a positive integer';
    } else {
      page = parsedPage;
    }
  } else if (rawQuery.page !== undefined && String(rawQuery.page).trim() === '' && !defaultPaginate) {
    errors.page = 'Page must be a positive integer';
  }

  if (rawQuery.limit !== undefined && String(rawQuery.limit).trim() !== '') {
    const parsedLimit = parsePositiveInt(rawQuery.limit);
    if (parsedLimit === null || parsedLimit > MAX_PAGE_LIMIT) {
      errors.limit = `Limit must be an integer between 1 and ${MAX_PAGE_LIMIT}`;
    } else {
      limit = parsedLimit;
    }
  } else if (rawQuery.limit !== undefined && String(rawQuery.limit).trim() === '' && !defaultPaginate) {
    errors.limit = `Limit must be an integer between 1 and ${MAX_PAGE_LIMIT}`;
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Invalid filter, sort or pagination parameters', errors);
  }

  return {
    q,
    specialty,
    sort,
    order,
    shouldPaginate,
    page,
    limit,
  };
}

function compareValues(a, b, field, order) {
  const valA = a[field];
  const valB = b[field];
  let cmp = 0;

  if (typeof valA === 'number' && typeof valB === 'number') {
    cmp = valA - valB;
  } else {
    cmp = String(valA).localeCompare(String(valB), 'en', { numeric: true, sensitivity: 'base' });
  }

  if (cmp === 0) {
    cmp = String(a.id).localeCompare(String(b.id));
  }

  return order === 'desc' ? -cmp : cmp;
}

async function listDoctors(rawQuery = {}, options = {}) {
  const params = validateListQuery(rawQuery, options);
  const allRecords = await repository.findAll();

  const needle = params.q.toLowerCase();
  const filtered = allRecords.filter((doc) => {
    if (params.specialty && doc.specialty !== params.specialty) {
      return false;
    }
    if (needle) {
      const specialtyLabel = (SPECIALTY_LABELS[doc.specialty] || '').toLowerCase();
      const haystack = `${doc.fullName} ${doc.room} ${doc.specialty} ${specialtyLabel}`.toLowerCase();
      if (!haystack.includes(needle)) {
        return false;
      }
    }
    return true;
  });

  const sorted = filtered.slice().sort((a, b) => compareValues(a, b, params.sort, params.order));

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / params.limit));
  const currentPage = Math.min(params.page, totalPages);
  const startIndex = (currentPage - 1) * params.limit;
  const paginatedItems = params.shouldPaginate
    ? sorted.slice(startIndex, startIndex + params.limit)
    : sorted;

  return {
    items: paginatedItems,
    totalItems,
    page: currentPage,
    limit: params.limit,
    totalPages,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages,
    filters: {
      q: params.q,
      specialty: params.specialty,
      sort: params.sort,
      order: params.order,
      limit: params.limit,
    },
  };
}

async function getDoctorById(id) {
  const doctor = await repository.findById(id);
  if (!doctor) {
    throw new NotFoundError(`Doctor with ID "${id}" was not found.`);
  }
  return doctor;
}

/**
 * Business rule (R8): Unique consultation room assignment.
 * Two doctors cannot occupy the same clinic room number at the same time.
 */
async function ensureUniqueRoom(normalizedRoom, excludeId = null) {
  const doctors = await repository.findAll();
  const conflict = doctors.find(
    (doc) => doc.id !== excludeId && normalizeRoom(doc.room) === normalizedRoom
  );
  if (conflict) {
    const message = `Consultation room "${normalizedRoom}" is already assigned to ${conflict.fullName}.`;
    throw new ConflictError(message, { room: message });
  }
}

async function createDoctor(validatedData) {
  const normalizedRoom = normalizeRoom(validatedData.room);
  await ensureUniqueRoom(normalizedRoom);

  const now = new Date().toISOString();
  const record = {
    id: randomUUID(),
    fullName: validatedData.fullName.trim(),
    specialty: validatedData.specialty,
    experienceYears: validatedData.experienceYears,
    room: normalizedRoom,
    workingDays: normalizeWorkingDays(validatedData.workingDays),
    slotMinutes: validatedData.slotMinutes,
    createdAt: now,
    updatedAt: now,
  };

  return repository.create(record);
}

async function updateDoctor(id, validatedData) {
  const existing = await repository.findById(id);
  if (!existing) {
    throw new NotFoundError(`Doctor with ID "${id}" was not found.`);
  }

  const normalizedRoom = normalizeRoom(validatedData.room);
  await ensureUniqueRoom(normalizedRoom, id);

  const updated = {
    ...existing,
    fullName: validatedData.fullName.trim(),
    specialty: validatedData.specialty,
    experienceYears: validatedData.experienceYears,
    room: normalizedRoom,
    workingDays: normalizeWorkingDays(validatedData.workingDays),
    slotMinutes: validatedData.slotMinutes,
    updatedAt: new Date().toISOString(),
  };

  return repository.update(id, updated);
}

async function deleteDoctor(id) {
  const removed = await repository.remove(id);
  if (!removed) {
    throw new NotFoundError(`Doctor with ID "${id}" was not found.`);
  }
  return true;
}

module.exports = {
  listDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
};
