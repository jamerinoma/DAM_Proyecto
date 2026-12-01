import test from 'node:test';
import assert from 'node:assert/strict';
import { validDateOnly, validateTask, validEmail } from '../src/utils/validation.js';

test('fecha válida y fecha imposible', () => {
  assert.equal(validDateOnly('2026-12-31'), true);
  assert.equal(validDateOnly('2026-02-30'), false);
  assert.equal(validDateOnly('2026-13-01'), false);
  assert.equal(validDateOnly(''), true);
});

test('actividad correcta', () => {
  const result = validateTask({ title: ' Entregar proyecto ', course: ' Programación ', description: '', priority: 'alta', status: 'pendiente', dueDate: '2026-12-10' });
  assert.equal(result.value.title, 'Entregar proyecto');
  assert.equal(result.value.course, 'Programación');
});

test('no acepta prioridad o fecha incorrecta', () => {
  assert.ok(validateTask({ title: 'Trabajo 1', course: 'Matemática', priority: 'urgente' }).error);
  assert.ok(validateTask({ title: 'Trabajo 1', course: 'Matemática', dueDate: '2026-02-31' }).error);
});

test('validación básica de correo', () => {
  assert.equal(validEmail('estudiante@universidad.edu'), true);
  assert.equal(validEmail('correo-invalido'), false);
});
