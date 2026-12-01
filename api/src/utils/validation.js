export const PRIORITIES = ['baja', 'media', 'alta'];
export const STATUSES = ['pendiente', 'en_progreso', 'completada'];

export function cleanText(value, max = 100) {
  return typeof value === 'string' ? value.trim().slice(0, max + 1) : '';
}

export function validEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

export function validDateOnly(value) {
  if (value === null || value === undefined || value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function validateTask(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Envía los datos de la actividad en formato JSON.' };
  }
  const title = cleanText(body.title, 100);
  const course = cleanText(body.course, 70);
  const description = body.description === undefined || body.description === null
    ? '' : cleanText(body.description, 1000);
  const priority = body.priority ?? 'media';
  const status = body.status ?? 'pendiente';
  const dueDate = body.dueDate ?? null;
  if (title.length < 3 || title.length > 100) return { error: 'El título debe contener entre 3 y 100 caracteres.' };
  if (course.length < 2 || course.length > 70) return { error: 'La asignatura debe contener entre 2 y 70 caracteres.' };
  if (description.length > 1000) return { error: 'La descripción puede tener hasta 1000 caracteres.' };
  if (!PRIORITIES.includes(priority)) return { error: 'La prioridad no es válida.' };
  if (!STATUSES.includes(status)) return { error: 'El estado no es válido.' };
  if (!validDateOnly(dueDate)) return { error: 'La fecha de entrega no es válida.' };
  return { value: { title, course, description, priority, status, dueDate: dueDate || null } };
}

export function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

export function publicTask(task) {
  return {
    id: String(task._id),
    title: task.title,
    course: task.course,
    description: task.description,
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  };
}
