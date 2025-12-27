const UserModel = require('../models/user_mode');
const jwt = require('jsonwebtoken');
const { signUpErrors, signInErrors } = require('../utils/errors.utils');
const { validationResult } = require('express-validator');

// On va ignorer la validation de l'email pour l'instant, comme demandé.
// const UNIVERSITY_EMAIL_DOMAIN = 'mon-universite.fr';

const maxAge = 3 * 24 * 60 * 60 * 1000; // 3 jours en millisecondes

const createToken = (id) => {
    return jwt.sign({ id }, process.env.TOKEN_SECRET, {
        expiresIn: maxAge
    })
};

module.exports.signUp = async (req, res) => {
    // Vérification des erreurs de validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { pseudo, email, password } = req.body

    // On ignore la validation de l'email pour l'instant
    // if (!email.endsWith(`@${UNIVERSITY_EMAIL_DOMAIN}`)) {
    //     return res.status(400).json({ error: `L'inscription est réservée aux étudiants avec une adresse @${UNIVERSITY_EMAIL_DOMAIN}` });
    // }

    try {
        // On crée une instance du modèle mais on ne la sauvegarde pas encore
        const user = new UserModel({ pseudo, email, password });
        // On sauvegarde explicitement l'utilisateur et on attend que l'opération soit terminée
        await user.save();
        return res.status(201).json({ user: user._id });
    } catch (err) {
        // Ici, on ne gère plus que les erreurs de la base de données (ex: pseudo/email déjà pris)
        const errors = signUpErrors(err);
        res.status(400).send({ errors });
    }
};

module.exports.signIn = async (req, res) => {
    // Vérification des erreurs de validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
        const user = await UserModel.login(email, password); // On va créer cette méthode statique dans le modèle
        const token = createToken(user._id);

        // On envoie le token dans un cookie sécurisé
        res.cookie('jwt', token, { httpOnly: true, maxAge: maxAge });

        // On renvoie l'ID et le pseudo de l'utilisateur
        res.status(200).json({
            userId: user._id,
            pseudo: user.pseudo
        });
    } catch (err) {
        const errors = signInErrors(err);
        res.status(400).json({ errors });
    }
};

module.exports.logout = (req, res) => {
    // On remplace le cookie par un cookie vide qui expire immédiatement
    res.cookie('jwt', '', { maxAge: 1 });
    res.redirect('/'); // ou res.status(200).json({ message: 'Déconnecté' })
}