const UserModel = require('../models/user_mode');
const { promisify } = require('util');
const pipeline = promisify(require('stream').pipeline);
const { uploadErrors } = require('../utils/errors.utils');
const fs = require('fs');
const path = require('path');

module.exports.uploadProfil = async (req, res) => {
    // On vérifie d'abord s'il y a un fichier
    if (!req.file) {
        return res.status(400).send({ message: 'No file uploaded.' });
    }

    // Validation du fichier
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

    // Le nom du fichier est basé sur l'ID de l'utilisateur pour être unique
    const fileName = req.body.userId + ".jpg";
    const filePath = `${__dirname}/../../client/public/uploads/profil/${fileName}`;

    await pipeline(
        req.file.stream,
        fs.createWriteStream(filePath)
    );

    try {
        const updatedUser = await UserModel.findByIdAndUpdate(
            req.body.userId,
            { $set: { picture: "./uploads/profil/" + fileName } },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        ).select('-password');
        return res.status(200).json(updatedUser);
    } catch (err) {
        return res.status(500).send({ message: "Error updating user picture", error: err });
    }
};