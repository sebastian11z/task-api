const express = require('express');
const { createAuth } = require('./auth-client');

function providerError(res, error, status, message) {
  if (error?.status === 429) return res.status(429).json({ error: 'Too many requests' });
  if (error && (!error.status || error.status >= 500)) {
    return res.status(503).json({ error: 'Authentication service unavailable' });
  }
  return res.status(status).json({ error: message });
}

function authRoutes(getAuth = createAuth) {
  const router = express.Router();

  function credentials(req, res, next) {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || !password.trim()) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    res.locals.credentials = { email: email.trim(), password };
    next();
  }

  function client(req, res, next) {
    res.set('Cache-Control', 'no-store');
    try {
      res.locals.auth = getAuth();
    } catch {
      return res.status(503).json({ error: 'Authentication service unavailable' });
    }
    next();
  }

  router.post('/auth/signup', credentials, client, async (req, res) => {
    const { data, error } = await res.locals.auth.signUp(res.locals.credentials);
    if (error || !data.user) return providerError(res, error, 400, 'Unable to create account');
    res.status(201).json(data.user);
  });

  router.post('/auth/login', credentials, client, async (req, res) => {
    const { data, error } = await res.locals.auth.signInWithPassword(res.locals.credentials);
    if (error || !data.session) return providerError(res, error, 401, 'Invalid login credentials');
    const { access_token, refresh_token } = data.session;
    res.json({ access_token, refresh_token });
  });

  router.get('/public/info', (req, res) => {
    res.json({ message: 'Welcome stranger! This info is public.' });
  });

  function bearer(req, res, next) {
    const match = /^Bearer +([^\s,]+)$/i.exec(req.get('Authorization') || '');
    if (!match) {
      return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Access token required' });
    }
    res.locals.token = match[1];
    next();
  }

  const requireUser = [bearer, client, async (req, res, next) => {
    const { data, error } = await res.locals.auth.getUser(res.locals.token);
    if (error || !data.user) return providerError(res, error, 401, 'Invalid or expired token');
    res.locals.user = data.user;
    next();
  }];

  router.get('/protected/profile', requireUser, (req, res) => {
    const { id, email, created_at } = res.locals.user;
    res.json({ id, email, created_at });
  });

  router.get('/protected/dashboard', requireUser, (req, res) => {
    res.json({ user_id: res.locals.user.id, message: 'Welcome to your dashboard.' });
  });

  router.post('/auth/logout', requireUser, async (req, res) => {
    // This SDK overload sends the caller's JWT to /logout without a stored client session.
    const { error } = await res.locals.auth.admin.signOut(res.locals.token, 'local');
    if (error) return providerError(res, error, 401, 'Invalid or expired token');
    res.status(204).end();
  });

  return router;
}

module.exports = { authRoutes };
