const rateLimit = require('express-rate-limit');

/**
 * Limiteur pour les routes d'authentification (plus strict).
 * Bloque une IP après 10 tentatives en 15 minutes.
 */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Limite chaque IP à 10 requêtes par `window`
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Trop de tentatives depuis cette IP, veuillez réessayer après 15 minutes.',
});

/**
 * Limiteur général pour les autres routes API.
 */
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limite chaque IP à 100 requêtes par `window`
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = { authLimiter, apiLimiter };