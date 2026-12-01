import jwt from 'jsonwebtoken';

const tokenOptions = { issuer: 'taskflow-lab3', audience: 'taskflow-app' };

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET, {
    ...tokenOptions,
    expiresIn: '7d'
  });
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, tokenOptions);
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: 'Tu sesión expiró. Inicia sesión nuevamente.' });
  }
}
