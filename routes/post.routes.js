const router = require('express').Router();
const postController = require('../controllers/post.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { body } = require('express-validator');
const multer = require('multer');

// Configuration de multer pour gérer les uploads.
// Ici, nous n'enregistrons pas sur le disque directement, multer va garder le fichier en mémoire.
// Votre contrôleur se chargera de la logique de sauvegarde.
const upload = multer();

// CRUD
router.get('/', postController.readPost);
// On utilise upload.single('file') pour indiquer qu'on attend un seul fichier dans un champ nommé 'file'.
router.post('/', requireAuth, upload.single('file'), postController.createPost);
router.put('/:id', requireAuth, upload.single('file'), postController.updatePost);
router.delete('/:id', requireAuth, postController.deletePost);

// Like & Unlike
router.patch('/like-post/:id', requireAuth, postController.likePost);
router.patch('/unlike-post/:id', requireAuth, postController.unlikePost);

// Comments
router.patch(
    '/comment-post/:id',
    requireAuth,
    // On valide que le champ 'text' n'est pas vide, on retire les espaces inutiles et on échappe les caractères HTML.
    body('text', 'Le commentaire ne peut pas être vide').notEmpty().trim().escape(),
    postController.commentPost
);
router.patch('/delete-comment-post/:id', requireAuth, postController.deleteCommentPost);

module.exports = router;