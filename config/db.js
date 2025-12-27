const mongoose = require('mongoose');
mongoose
    .connect(
        process.env.MONGO_URI,
        {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        }
    )
    .then(() => console.log('connected to MongoDB'))
    .catch(err => console.log("Failed to connect to MongoDB", err));