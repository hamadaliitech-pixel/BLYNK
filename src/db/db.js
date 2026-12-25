const mongoose = require("mongoose");

const connectDb = () => {
    return mongoose.connect(process.env.MONGO_URI)
        .then(() => console.log("Database connected"))
        .catch((err) => {
            console.log(err);
            process.exit(1);
        });
};

module.exports = connectDb;
