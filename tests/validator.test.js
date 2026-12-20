const assert = require('node:assert/strict');
const test = require('node:test');

const validate = require('../middlewares/validate');
const { validateData } = require('../middlewares/validate');
const { doctorSchema } = require('../lib/schemas');

test('validate(schema) supports string, number, integer, date, enum, required, min and max', () => {
  const sampleSchema = {
    title: { label: 'Title', type: 'string', required: true, min: 2, max: 20 },
    price: { label: 'Price', type: 'number', required: true, min: 0.5, max: 1000 },
    quantity: { label: 'Quantity', type: 'integer', required: true, min: 1, max: 50 },
    appointmentDate: {
      label: 'Appointment date',
      type: 'date',
      required: true,
      min: '2026-01-01',
      max: '2026-12-31',
    },
    status: { label: 'Status', type: 'enum', required: true, values: ['scheduled', 'completed'] },
    notes: { label: 'Notes', type: 'string', required: false, max: 100 },
  };

  const valid = validateData(sampleSchema, {
    title: '  General Checkup  ',
    price: '45.5',
    quantity: '3',
    appointmentDate: '2026-06-15',
    status: 'scheduled',
  });

  assert.equal(valid.ok, true);
  assert.deepEqual(valid.values, {
    title: 'General Checkup',
    price: 45.5,
    quantity: 3,
    appointmentDate: '2026-06-15',
    status: 'scheduled',
    notes: null,
  });
});

test('validateData rejects impossible calendar dates and out-of-range dates', () => {
  const dateSchema = {
    visitDate: {
      label: 'Visit date',
      type: 'date',
      required: true,
      min: '2026-01-01',
      max: '2026-12-31',
    },
  };

  assert.equal(validateData(dateSchema, { visitDate: '2026-02-30' }).ok, false);
  assert.equal(validateData(dateSchema, { visitDate: 'not-a-date' }).ok, false);
  assert.equal(validateData(dateSchema, { visitDate: '2025-12-31' }).ok, false);
  assert.equal(validateData(dateSchema, { visitDate: '2027-01-01' }).ok, false);
  assert.equal(validateData(dateSchema, { visitDate: '2026-02-28' }).ok, true);
});

test('validate(schema) middleware collects all field errors and calls next(err) with status 400', () => {
  const middleware = validate(doctorSchema);
  const req = {
    body: {
      fullName: 'A',
      specialty: 'astrology',
      experienceYears: '12.5',
      room: 'bad room!',
      workingDays: [],
      slotMinutes: '5',
    },
  };

  let capturedError = null;
  middleware(req, {}, (err) => {
    capturedError = err;
  });

  assert.ok(capturedError);
  assert.equal(capturedError.status, 400);
  assert.deepEqual(
    Object.keys(capturedError.errors).sort(),
    ['experienceYears', 'fullName', 'room', 'slotMinutes', 'specialty', 'workingDays']
  );
});

test('validate(schema) normalizes single checkbox string into a workingDays array', () => {
  const middleware = validate(doctorSchema);
  const req = {
    body: {
      fullName: 'Dr. Single Day',
      specialty: 'cardiology',
      experienceYears: '8',
      room: '501A',
      workingDays: 'Wed',
      slotMinutes: '30',
    },
  };

  let capturedError = null;
  middleware(req, {}, (err) => {
    capturedError = err;
  });

  assert.equal(capturedError, undefined);
  assert.deepEqual(req.validated.workingDays, ['Wed']);
  assert.equal(req.validated.experienceYears, 8);
  assert.equal(req.validated.slotMinutes, 30);
});
