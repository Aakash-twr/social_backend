const mongoose = require("mongoose");

const userSchema = mongoose.Schema({
  personal_info: {
    fullname: {
      type: String,
      lowercase: true,
      required: true,
      minlength: [3, "Name must be at least 3 characters long"],
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      unique: true,
    },
    password: String,
    bio: {
      type: String,
      maxlength: [200, "Bio must be at most 200 characters long"],
      default: "No bio provided",
    },
    profile_img: {
      type: String,
      default:
        "https://img.freepik.com/free-vector/blue-circle-with-white-user_78370-4707.jpg?t=st=1741849444~exp=1741853044~hmac=a9936963a52373ab381f0ef1f3d5d4512120db1ab4f7dae17129450acbde7d02&w=740",
    },
  },
  social_links: {
    instagram: {
      type: String,
      default: "",
    },
    github: {
      type: String,
      default: "",
    },
    website: {
      type: String,
      default: "",
    },
  },
  account_info: {
    total_posts: {
      type: Number,
      default: 0,
    },
    followers: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Types.ObjectId, ref: "User" }]
  },
});

module.exports = mongoose.model("User", userSchema);
