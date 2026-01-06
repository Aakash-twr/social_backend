const User = require("../schemas/UserSchema.js");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const formatDataToSend = (user) => {
  console.log("formatDataToSend called", process.env.SECRET_ACCESS_KEY);
  const access_token = jwt.sign(
    { id: user._id },
    process.env.SECRET_ACCESS_KEY,
    {
      expiresIn: "24h",
    }
  );

  return {
    access_token,
    fullname: user.personal_info.fullname,
  };
};

const signup = async (req, res) => {
  console.log("signup called");
  try {
    console.log(req.body.email);
    const { email, password, fullname } = req.body;

    // console.log(email, " - ", password, " - ", fullname);

    if (!email || !password || !fullname) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    bcrypt.hash(password, 10, async (err, hashed_password) => {
      let user = new User({
        personal_info: { fullname, email, password: hashed_password },
      });

      user
        .save()
        .then((u) => {
          return res.status(200).json(formatDataToSend(u));
        })
        .catch((err) => {
          if (err.code === 11000) {
            return res.status(500).json({ error: "Email already exist." });
          }
          return res.status(500).json({ error: err.message });
        });
    });
  } catch (error) {
    console.log(error);
  }
};

const signin = async (req, res) => {
  console.log("signin called");

  try {
    const { email, password } = req.body;

    console.log(email, " - ", password);

    if (!email || !password) {
      return res.status(400).json({ error: "Please fill all fields." });
    }

    const user = await User.findOne({ "personal_info.email": email });
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password." });
    }

    const isValid = bcrypt.compare(password, user.personal_info.password);

    if (isValid) {
      return res.status(200).json(formatDataToSend(user));
    } else {
      return res.status(400).json({ error: "Invalid email or password." });
    }
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

exports.signup = signup;
exports.signin = signin;
