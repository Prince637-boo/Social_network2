const express = require('express');
const cookieParser = require('cookie-parser');
const userRoutes = require('./routes/user.routes');
const postRoutes = require('./routes/post.routes');
require('dotenv').config({ path: './config/.env' });
const cors = require('cors');
const helmet = require('helmet');
const { checkUser, requireAuth } = require('./middleware/auth.middleware');
const { apiLimiter } = require('./middleware/rateLimiter.middleware');
require('./config/db');

const app = express();

const corsOptions = {
    origin: process.env.CLIENT_URL,
    credentials: true,
    allowedHeaders: ['sessionId', 'Content-Type'],
    exposedHeaders: ['sessionId'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    preflightContinue: false,
};

// --- Middlewares ---

// Middlewares de sécurité (à placer en premier)
app.use(helmet()); // Utilise les configurations de sécurité par défaut et recommandées
app.use(helmet.crossOriginResourcePolicy({ policy: 'cross-origin' })); // Permet le chargement de ressources cross-origin si nécessaire
app.use(cors(corsOptions));

// Middlewares pour parser le corps des requêtes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// jwt
app.use(checkUser); // On applique checkUser à toutes les requêtes
app.get('/jwtid', requireAuth, (req, res) => { res.status(200).send(res.locals.user?._id) });

//routes
app.use('/api/user', apiLimiter, userRoutes);
app.use('/api/post', apiLimiter, postRoutes);


//server
app.listen(process.env.PORT, () => {
    console.log(`Listening on port ${process.env.PORT}`);
});
