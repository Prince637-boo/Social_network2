const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const uploadController = require('../controllers/upload.controller');
const { authLimiter } = require('../middleware/rateLimiter.middleware');
const multer = require('multer');
const upload = multer();
const { body } = require('express-validator');


//auth
router.post(
    "/register",
    [ // On utilise un tableau pour enchaîner les middlewares
        authLimiter,
        body('pseudo', 'Le pseudo doit contenir au moins 3 caractères.').isLength({ min: 3 }).trim().escape(),
        body('email', 'Veuillez entrer un email valide.').isEmail().normalizeEmail(),
        body('password', 'Le mot de passe doit contenir au moins 6 caractères.').isLength({ min: 6 })
    ],
    authController.signUp);
router.post(
    "/login",
    [
        authLimiter,
        body('email', 'Veuillez entrer un email valide.').isEmail().normalizeEmail()
    ],
    authController.signIn);
router.get("/logout", authController.logout);

//user display: 'block'
router.get('/', userController.getAllUsers);
router.get('/search', userController.searchUsers); // Doit être avant /:id
router.get('/:id', userController.userInfo); // Laisser public pour voir les profils
router.put('/:id', requireAuth, userController.updateUser);
router.delete('/:id', requireAuth, userController.deleteUser);
router.patch('/follow/:id', requireAuth, userController.follow);
router.patch('/unfollow/:id', requireAuth, userController.unfollow);

// upload
router.post('/upload', requireAuth, upload.single('file'), uploadController.uploadProfil);



module.exports = router;