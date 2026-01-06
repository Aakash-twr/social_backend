const mongoose = require("mongoose");

const connectDb = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URL
      // {
      //   useNewUrlParser: true,
      //   useUnifiedTopology: true,
      // }
    );
    console.log("db connected...");
  } catch (error) {
    console.error("Db connection failed :", error);
    process.exit(1);
  }
};

module.exports = connectDb;
