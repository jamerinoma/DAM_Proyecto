import { Router } from 'express';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import { requireAuth } from '../middleware/auth.js';
import { publicTask, validateTask } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.userId }).sort({ updatedAt: -1 }).lean();
    return res.json({ tasks: tasks.map(publicTask) });
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const result = validateTask(req.body);
    if (result.error) return res.status(400).json({ error: result.error });
    const task = await Task.create({ ...result.value, user: req.userId });
    return res.status(201).json({ task: publicTask(task) });
  } catch (error) { next(error); }
});

router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Identificador de actividad inválido.' });
  next();
});

router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ error: 'Actividad no encontrada.' });
    return res.json({ task: publicTask(task) });
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const result = validateTask(req.body);
    if (result.error) return res.status(400).json({ error: result.error });
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: result.value },
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Actividad no encontrada.' });
    return res.json({ task: publicTask(task) });
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ error: 'Actividad no encontrada.' });
    return res.json({ message: 'Actividad eliminada.' });
  } catch (error) { next(error); }
});

export default router;
