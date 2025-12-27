const PostModel = require('../models/post.model');
const UserModel = require('../models/user_mode');
const mongoose = require('mongoose');
const ObjectId = mongoose.Types.ObjectId;
const { validationResult } = require('express-validator');
const { uploadErrors } = require('../utils/errors.utils');
const fs = require('fs');
const { promisify } = require('util');
const pipeline = promisify(require('stream').pipeline);


module.exports.readPost = async (req, res) => {
    // On récupère le numéro de page et la limite depuis les query parameters
    // avec des valeurs par défaut.
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10; // 10 posts par page par défaut
    const skip = (page - 1) * limit;

    try {
        // On récupère le nombre total de posts pour la pagination côté client
        const totalPosts = await PostModel.countDocuments();
        const posts = await PostModel.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            totalPosts,
            totalPages: Math.ceil(totalPosts / limit),
            currentPage: page,
            posts
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};

module.exports.createPost = async (req, res) => {
    let fileName;

    if (req.file) {
        try {
            if (
                req.file.mimetype !== "image/jpg" &&
                req.file.mimetype !== "image/jpeg" &&
                req.file.mimetype !== "image/png"
            ) {
                throw { message: "invalid file" };
            }

            if (req.file.size > 500000) {
                throw { message: "max size" };
            }
        } catch (err) {
            const errors = uploadErrors(err);
            return res.status(400).json({ errors });
        }

        fileName = res.locals.user._id + Date.now() + '.jpg';

        await pipeline(
            req.file.stream,
            fs.createWriteStream(
                `${__dirname}/../../client/public/uploads/posts/${fileName}`
            )
        );
    }

    const newPost = new PostModel({
        posterId: res.locals.user._id,
        message: req.body.message,
        // On enregistre le chemin de l'image si elle existe
        picture: req.file ? `./uploads/posts/${fileName}` : "",
        video: req.body.video,
        likers: [],
        comments: [],
    });

    try {
        const post = await newPost.save(); // On attend que le post soit bien sauvegardé
        const populatedPost = await post.populate('posterId', '-password'); // On populate pour avoir les infos de l'auteur
        return res.status(201).json(populatedPost);
    } catch (err) {
        return res.status(400).send(err);
    }
};

module.exports.updatePost = async (req, res) => {
    if (!ObjectId.isValid(req.params.id))
        return res.status(400).send('ID unknown : ' + req.params.id);

    try {
        const post = await PostModel.findById(req.params.id);
        if (!post) return res.status(404).send('Post not found');

        // Vérifier que l'utilisateur est bien l'auteur du post
        if (post.posterId.toString() !== res.locals.user._id.toString()) {
            return res.status(403).json({ error: "Action non autorisée" });
        }

        const updatedRecord = {
            message: req.body.message
        };

        if (req.file) {
            try {
                if (
                    req.file.mimetype !== "image/jpg" &&
                    req.file.mimetype !== "image/jpeg" &&
                    req.file.mimetype !== "image/png"
                ) {
                    throw { message: "invalid file" };
                }

                if (req.file.size > 500000) {
                    throw { message: "max size" };
                }
            } catch (err) {
                const errors = uploadErrors(err);
                return res.status(400).json({ errors });
            }

            const fileName = post.posterId + Date.now() + '.jpg';

            await pipeline(
                req.file.stream,
                fs.createWriteStream(
                    `${__dirname}/../../client/public/uploads/posts/${fileName}`
                )
            );
            updatedRecord.picture = `./uploads/posts/${fileName}`;

            // Supprimer l'ancienne image si elle existe
            if (post.picture) {
                const oldPicturePath = path.join(__dirname, '/../../client/public', post.picture.substring(1));
                if (fs.existsSync(oldPicturePath)) fs.unlinkSync(oldPicturePath);
            }
        }

        const updatedPost = await PostModel.findByIdAndUpdate(
            req.params.id,
            { $set: updatedRecord },
            { new: true }
        );

        return res.status(200).json(updatedPost);
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
};

module.exports.deletePost = async (req, res) => {
    if (!ObjectId.isValid(req.params.id))
        return res.status(400).send('ID unknown : ' + req.params.id);

    try {
        const post = await PostModel.findById(req.params.id);
        if (!post) return res.status(404).send('Post not found');

        // Vérifier que l'utilisateur est bien l'auteur du post
        if (post.posterId.toString() !== res.locals.user._id.toString()) {
            return res.status(403).json({ error: "Action non autorisée" });
        }

        await post.deleteOne();
        res.status(200).json({ message: "Successfully deleted." });
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
};

module.exports.likePost = async (req, res) => {
    if (!ObjectId.isValid(req.params.id))
        return res.status(400).send('ID unknown : ' + req.params.id);

    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const [post, user] = await Promise.all([
            // Ajouter l'ID de l'utilisateur au tableau 'likers' du post
            PostModel.findByIdAndUpdate(
                req.params.id,
                { $addToSet: { likers: res.locals.user._id } },
                { new: true, session }
            ),
            // Ajouter l'ID du post au tableau 'likes' de l'utilisateur
            UserModel.findByIdAndUpdate(
                res.locals.user._id,
                { $addToSet: { likes: req.params.id } },
                { new: true, session }
            )
        ]);

        if (!post || !user) throw new Error('Post or User not found');

        await session.commitTransaction();
        res.status(200).json({ message: "Post liked successfully", data: { post, user } });
    } catch (err) {
        await session.abortTransaction();
        return res.status(400).json({ error: err.message });
    } finally {
        session.endSession();
    }
};

module.exports.unlikePost = async (req, res) => {
    if (!ObjectId.isValid(req.params.id))
        return res.status(400).send('ID unknown : ' + req.params.id);

    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const [post, user] = await Promise.all([
            // Retirer l'ID de l'utilisateur du tableau 'likers' du post
            PostModel.findByIdAndUpdate(req.params.id, { $pull: { likers: res.locals.user._id } }, { new: true, session }),
            // Retirer l'ID du post du tableau 'likes' de l'utilisateur
            UserModel.findByIdAndUpdate(res.locals.user._id, { $pull: { likes: req.params.id } }, { new: true, session })
        ]);

        if (!post || !user) throw new Error('Post or User not found');

        await session.commitTransaction();
        res.status(200).json({ message: "Post unliked successfully", data: { post, user } });
    } catch (err) {
        await session.abortTransaction();
        return res.status(400).json({ error: err.message });
    } finally {
        session.endSession();
    }
};

module.exports.commentPost = async (req, res) => {
    if (!ObjectId.isValid(req.params.id))
        return res.status(400).send('ID unknown : ' + req.params.id);

    // Vérification des erreurs de validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const post = await PostModel.findByIdAndUpdate(
            req.params.id,
            {
                $push: {
                    comments: {
                        commenterId: res.locals.user._id,
                        commenterPseudo: res.locals.user.pseudo,
                        text: req.body.text,
                        timestamp: new Date().getTime()
                    }
                }
            },
            { new: true }
        );

        if (!post) return res.status(404).send('Post not found');
        res.status(200).json(post);
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
};

module.exports.deleteCommentPost = async (req, res) => {
    if (!ObjectId.isValid(req.params.id))
        return res.status(400).send('ID unknown : ' + req.params.id);

    try {
        const post = await PostModel.findById(req.params.id);
        if (!post) return res.status(404).send('Post not found');

        const theComment = post.comments.find((comment) =>
            comment._id.equals(req.body.commentId)
        );

        if (!theComment) return res.status(404).send('Comment not found');

        // Vérifier que l'utilisateur est bien l'auteur du commentaire OU l'auteur du post
        if (theComment.commenterId.toString() !== res.locals.user._id.toString() && post.posterId.toString() !== res.locals.user._id.toString()) {
            return res.status(403).json({ error: "Action non autorisée" });
        }

        await post.updateOne({ $pull: { comments: { _id: req.body.commentId } } });
        res.status(200).json({ message: "Comment deleted" });
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
};