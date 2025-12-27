const jwt = require('jsonwebtoken');
const UserModel = require('../models/user_mode');

/**
 * Ce middleware vérifie le token JWT à chaque requête.
 * S'il est valide, il attache les données de l'utilisateur à `res.locals.user`.
 * Utile pour savoir sur le frontend si un utilisateur est connecté ou non.
 */
module.exports.checkUser = (req, res, next) => {
    const token = req.cookies.jwt;
    if (token) {
        jwt.verify(token, process.env.TOKEN_SECRET, async (err, decodedToken) => {
            if (err) {
                res.locals.user = null;
                next();
            } else {
                let user = await UserModel.findById(decodedToken.id);
                res.locals.user = user;
                next();
            }
        });
    } else {
        res.locals.user = null;
        next();
    }
};

/**
 * Ce middleware protège une route.
 * Si l'utilisateur n'est pas authentifié (pas de token valide), il renvoie une erreur 401.
 */
module.exports.requireAuth = (req, res, next) => {
    const token = req.cookies.jwt;
    if (token) {
        jwt.verify(token, process.env.TOKEN_SECRET, (err, decodedToken) => {
            if (err) {
                console.log(err);
                res.status(401).json({ error: 'Non authentifié' });
            } else {
                // L'ID de l'utilisateur est dans le token, on peut le vérifier si besoin
                console.log('Utilisateur authentifié, ID:', decodedToken.id);
                next();
            }
        });
    } else {
        console.log('Pas de token');
        res.status(401).json({ error: 'Non authentifié, pas de token' });
    }
};