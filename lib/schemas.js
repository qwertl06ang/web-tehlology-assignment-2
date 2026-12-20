const STUDENT_INFO = {
  name: 'Aliakbar Adilzhan',
  studentId: '254165',
  group: 'SE-2521',
  variant: '14',
  domain: 'Clinic Appointments',
  resourceName: 'Doctors',
};

const SPECIALTY_LABELS = {
  cardiology: 'Cardiology',
  dermatology: 'Dermatology',
  general_practice: 'General Practice',
  neurology: 'Neurology',
  orthopedics: 'Orthopedics',
  pediatrics: 'Pediatrics',
};

const SPECIALTIES = Object.keys(SPECIALTY_LABELS);

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const ALLOWED_SORT_FIELDS = [
  'fullName',
  'experienceYears',
  'slotMinutes',
  'room',
  'createdAt',
];

const SORT_FIELD_LABELS = {
  fullName: 'Full name',
  experienceYears: 'Experience (years)',
  slotMinutes: 'Slot duration (min)',
  room: 'Room number',
  createdAt: 'Created date',
};

const doctorSchema = {
  fullName: {
    label: 'Full name',
    type: 'string',
    required: true,
    min: 2,
    max: 120,
  },
  specialty: {
    label: 'Specialty',
    type: 'enum',
    required: true,
    values: SPECIALTIES,
  },
  experienceYears: {
    label: 'Experience (years)',
    type: 'integer',
    required: true,
    min: 0,
    max: 60,
  },
  room: {
    label: 'Room number',
    type: 'string',
    required: true,
    min: 1,
    max: 20,
    pattern: /^[A-Za-z0-9-]+$/,
    patternMessage: 'Room number must contain only letters, digits or hyphens',
  },
  workingDays: {
    label: 'Working days',
    type: 'array',
    required: true,
    min: 1,
    max: 6,
    values: WEEKDAYS,
  },
  slotMinutes: {
    label: 'Slot duration (minutes)',
    type: 'integer',
    required: true,
    min: 10,
    max: 60,
  },
};

const calculatorSchema = {
  weight: {
    label: 'Weight',
    type: 'number',
    required: true,
    min: 1,
    max: 500,
  },
  height: {
    label: 'Height',
    type: 'number',
    required: true,
    min: 50,
    max: 250,
  },
  age: {
    label: 'Age',
    type: 'integer',
    required: true,
    min: 0,
    max: 120,
  },
};

module.exports = {
  STUDENT_INFO,
  SPECIALTY_LABELS,
  SPECIALTIES,
  WEEKDAYS,
  ALLOWED_SORT_FIELDS,
  SORT_FIELD_LABELS,
  doctorSchema,
  calculatorSchema,
};
