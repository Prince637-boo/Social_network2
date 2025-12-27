const UserModel = require('../models/user_mode');
const mongoose = require('mongoose');
const objectId = mongoose.Types.ObjectId;
// 🔹 Récupérer tous les utilisateurs
module.exports.getAllUsers = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20; // 20 utilisateurs par page
    const skip = (page - 1) * limit;

    try {
        const totalUsers = await UserModel.countDocuments();
        const users = await UserModel.find()
            .select('-password')
            .sort({ createdAt: -1 }) // Optionnel, trier par date d'inscription
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            totalUsers,
            totalPages: Math.ceil(totalUsers / limit),
            currentPage: page,
            users
        });
    } catch (err) {
        return res.status(400).json({ error: err.message });
    }
};

// 🔹 Récupérer un utilisateur par ID
module.exports.userInfo = async (req, res) => {
    const userId = req.params.id;

    if (!objectId.isValid(userId))
        return res.status(400).send('ID unknown : ' + userId);

    try {
        const user = await UserModel.findById(userId).select('-password');
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.status(200).json(user);
    } catch (err) {
        console.error('Error fetching user:', err);
        return res.status(400).json({ error: err.message });
    }
};

// 🔹 Mettre à jour un utilisateur
module.exports.updateUser = async (req, res) => {
    const userId = req.params.id;

    // --- CONTRÔLE D'AUTORISATION ---
    // On vérifie que l'ID de l'utilisateur qui fait la requête (stocké dans le token)
    // est le même que l'ID dans les paramètres de la route.
    if (res.locals.user._id.toString() !== userId) {
        return res.status(403).json({ error: "Accès non autorisé. Vous ne pouvez modifier que votre propre profil." });
    }
    if (!objectId.isValid(userId))
        return res.status(400).send('ID unknown : ' + userId);

    try {
        const updatedUser = await UserModel.findOneAndUpdate(
            { _id: userId },
            { $set: { bio: req.body.bio } }, // On met à jour seulement la bio pour l'instant
            { new: true, runValidators: true } // `new: true` pour recevoir le document mis à jour
        ).select('-password');

        if (!updatedUser) return res.status(404).json({ message: "User not found" });

        return res.status(200).json(updatedUser);
    } catch (err) {
        console.error('Update error:', err);
        // Mongoose validation errors can be more specific
        return res.status(500).json({ error: err.message });
    }
};
module.exports.deleteUser = async (req, res) => {
    const userId = req.params.id;

    // --- CONTRÔLE D'AUTORISATION ---
    if (res.locals.user._id.toString() !== userId) {
        return res.status(403).json({ error: "Accès non autorisé. Vous ne pouvez supprimer que votre propre compte." });
    }

    if (!objectId.isValid(userId))
        return res.status(400).send('ID unknown : ' + userId);
    try {
        await UserModel.deleteOne({ _id: userId });
        return res.status(200).json({ message: "User deleted successfully" });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
};

module.exports.follow = async (req, res) => {
    const followerId = req.params.id; // Celui qui suit
    const followedId = req.body.idToFollow; // Celui qui est suivi

    if (!objectId.isValid(followerId) || !objectId.isValid(followedId))
        return res.status(400).send('One or more IDs are unknown');

    if (followerId === followedId)
        return res.status(400).json({ message: "You can't follow yourself" });

    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const [follower, followed] = await Promise.all([
            // On ajoute followedId à la liste `following` de followerId
            UserModel.findByIdAndUpdate(
                followerId,
                { $addToSet: { following: followedId } },
                { new: true, session }
            ),
            // On ajoute followerId à la liste `followers` de followedId
            UserModel.findByIdAndUpdate(
                followedId,
                { $addToSet: { followers: followerId } },
                { new: true, session }
            )
        ]);

        if (!follower || !followed) {
            throw new Error("One or more users not found");
        }

        await session.commitTransaction();

        return res.status(200).json({
            message: "User followed successfully",
            data: { follower, followed }
        });

    } catch (err) {
        await session.abortTransaction();
        console.error('Follow error:', err);
        return res.status(500).json({ error: err.message });
    } finally {
        session.endSession();
    }
}

module.exports.unfollow = async (req, res) => {
    const followerId = req.params.id; // Celui qui ne suit plus
    const followedId = req.body.idToUnfollow; // Celui qui n'est plus suivi

    if (!objectId.isValid(followerId) || !objectId.isValid(followedId))
        return res.status(400).send('One or more IDs are unknown');

    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const [follower, followed] = await Promise.all([
            // On retire followedId de la liste `following` de followerId
            UserModel.findByIdAndUpdate(
                followerId,
                { $pull: { following: followedId } }, // Utilisation de $pull pour retirer un élément
                { new: true, session }
            ),
            // On retire followerId de la liste `followers` de followedId
            UserModel.findByIdAndUpdate(
                followedId,
                { $pull: { followers: followerId } },
                { new: true, session }
            )
        ]);

        if (!follower || !followed) {
            throw new Error("One or more users not found");
        }

        await session.commitTransaction();

        return res.status(200).json({
            message: "User unfollowed successfully",
            data: { follower, followed }
        });

    } catch (err) {
        await session.abortTransaction();
        console.error('Unfollow error:', err);
        return res.status(500).json({ error: err.message });
    } finally {
        session.endSession();
    }
}

// 🔹 Rechercher des utilisateurs
module.exports.searchUsers = async (req, res) => {
    const query = req.query.q;

    if (!query) {
        return res.status(400).json({ error: "Le paramètre de recherche 'q' est manquant." });
    }

    try {
        // Recherche insensible à la casse
        const users = await UserModel.find({ pseudo: { $regex: query, $options: 'i' } })
            .select('-password').limit(10); // On limite à 10 résultats pour la performance
        res.status(200).json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
