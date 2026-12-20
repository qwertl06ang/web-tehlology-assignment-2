const assert = require('node:assert/strict');
const test = require('node:test');

const { calculateBMI } = require('../lib/calculator');

for (const [weight, bmi, category] of [[47.36, 18.5, 'normal'], [64, 25, 'overweight'], [76.8, 30, 'obese']]) {
  test(`classifies the exact BMI ${bmi} boundary at 160 cm`, () => {
    const result = calculateBMI({ weight, height: 160, age: 20 });
    assert.equal(result.bmi, bmi);
    assert.equal(result.category, category);
  });
}

test('distinguishes an exact threshold from a weight just below it', () => {
  assert.equal(calculateBMI({ weight: 34.2225, height: 117, age: 20 }).category, 'overweight');
  assert.equal(calculateBMI({ weight: 34.222499, height: 117, age: 20 }).category, 'normal');
});

test('calculates a normal BMI and healthy range', () => {
  assert.deepEqual(calculateBMI({ weight: 70, height: 175, age: 20 }), {
    bmi: 22.9,
    category: 'normal',
    healthyWeightKg: { min: 56.7, max: 76.3 },
  });
});

test('calculates an overweight BMI', () => {
  assert.deepEqual(calculateBMI({ weight: 90, height: 180, age: 30 }), {
    bmi: 27.8,
    category: 'overweight',
    healthyWeightKg: { min: 59.9, max: 80.7 },
  });
});

test('BMI exactly 18.5 is normal, not underweight', () => {
  assert.equal(calculateBMI({ weight: 18.5, height: 100, age: 18 }).category, 'normal');
});

test('BMI exactly 25.0 is overweight', () => {
  assert.equal(calculateBMI({ weight: 25, height: 100, age: 18 }).category, 'overweight');
});

test('classifies a BMI of 30 or more as obese', () => {
  assert.equal(calculateBMI({ weight: 100, height: 170, age: 42 }).category, 'obese');
});

test('classifies a BMI below 18.5 as underweight', () => {
  assert.equal(calculateBMI({ weight: 50, height: 175, age: 19 }).category, 'underweight');
});

test('does not apply adult categories to someone under 18', () => {
  const result = calculateBMI({ weight: 70, height: 175, age: 17 });
  assert.equal(result.category, 'age-restricted');
  assert.match(result.message, /do not apply/);
});

test('BMI exactly 30.0 is obese', () => {
  assert.equal(calculateBMI({ weight: 30, height: 100, age: 18 }).category, 'obese');
});

test('chooses the category before rounding the displayed BMI', () => {
  const result = calculateBMI({ weight: 24.99, height: 100, age: 18 });
  assert.equal(result.bmi, 25);
  assert.equal(result.category, 'normal');
});

test('BMI below the 18.5 boundary stays underweight when display rounds up', () => {
  assert.equal(calculateBMI({ weight: 18.49, height: 100, age: 18 }).category, 'underweight');
});
