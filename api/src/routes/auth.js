import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { cleanText, publicUser, validEmail } from '../utils/validation.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Intenta nuevamente en unos minutos.' }
});

router.post('/register', limiter, async (req, res, next) => {
  try {
    const name = cleanText(req.body?.name, 70);
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body?.password;
    if (name.length < 2 || name.length > 70) return res.status(400).json({ error: 'Escribe un nombre de 2 a 70 caracteres.' });
    if (!validEmail(email)) return res.status(400).json({ error: 'Escribe un correo electrónico válido.' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
      return res.status(400).json({ error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
    }
    if (await User.exists({ email })) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash });
    return res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
    next(error);
  }
});

router.post('/login', limiter, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body?.password;
    if (!validEmail(email) || typeof password !== 'string') {
      return res.status(400).json({ error: 'Ingresa correo y contraseña válidos.' });
    }
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }
    return res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ error: 'La cuenta ya no existe.' });
    return res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

export default router;
