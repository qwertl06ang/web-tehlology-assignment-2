const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_DATA_PATH = path.join(__dirname, '..', 'data', 'doctors.json');

let writeQueue = Promise.resolve();

function getDataFilePath() {
  return process.env.DOCTORS_DATA_FILE || DEFAULT_DATA_PATH;
}

async function readAllRecords() {
  const filePath = getDataFilePath();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('doctors.json must contain a JSON array');
    }
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, '[]\n', 'utf8');
      return [];
    }
    throw err;
  }
}

async function writeAllRecords(records) {
  const filePath = getDataFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  const payload = `${JSON.stringify(records, null, 2)}\n`;
  await fs.writeFile(tempPath, payload, 'utf8');
  await fs.rename(tempPath, filePath);
}

function serializeWrite(task) {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
}

async function findAll() {
  return readAllRecords();
}

async function findById(id) {
  const doctors = await readAllRecords();
  return doctors.find((doc) => doc.id === id) || null;
}

async function create(doctor) {
  return serializeWrite(async () => {
    const doctors = await readAllRecords();
    doctors.push(doctor);
    await writeAllRecords(doctors);
    return doctor;
  });
}

async function update(id, updatedDoctor) {
  return serializeWrite(async () => {
    const doctors = await readAllRecords();
    const index = doctors.findIndex((doc) => doc.id === id);
    if (index === -1) {
      return null;
    }
    doctors[index] = updatedDoctor;
    await writeAllRecords(doctors);
    return updatedDoctor;
  });
}

async function remove(id) {
  return serializeWrite(async () => {
    const doctors = await readAllRecords();
    const index = doctors.findIndex((doc) => doc.id === id);
    if (index === -1) {
      return false;
    }
    doctors.splice(index, 1);
    await writeAllRecords(doctors);
    return true;
  });
}

module.exports = {
  findAll,
  findById,
  create,
  update,
  remove,
};
