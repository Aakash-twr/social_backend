const Post = require("../schemas/PostSchema.js");
const User = require("../schemas/UserSchema.js");
const jwt = require("jsonwebtoken");
const aws = require("aws-sdk");
const { nanoid } = require("nanoid");
const redis = require('../config/redis.js');
const { publishNotification } = require("../services/notificationPublisher.js");

const verifyJWT = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (token === null) {
    return res.status(401).json({ error: "No access token found." });
  }

  jwt.verify(token, process.env.SECRET_ACCESS_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid access token." });
    }

    req.user = user;
    next();
  });
};

// setting up s3 bucket
const s3 = new aws.S3({
  region: "ap-south-1",
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

const generateUploadUrl = async () => {
  const date = new Date();
  const imageName = `${nanoid()}-${date.getTime()}.jpeg`;

  return await s3.getSignedUrlPromise("putObject", {
    Bucket: "social-back",
    Key: imageName,
    Expires: 1000, //ms
    ContentType: "image/jpeg",
  });
};

const createPost = async (req, res, next) => {
  console.log("post body :", req.body);
  const { title, content, imageUrl } = req.body;
  console.log("post title :", title);

  if (!title || !content) {
    return res.status(400).json({ message: "Please fill all the fields." });
  }
  try {
    if (!req.user || !req.user.id) {
      return res.status(400).json({ message: "User not found" });
    }

    const userId = req.user.id;
    console.log("User ID:", userId);
    const post = new Post({
      user: userId,
      title,
      content,
      imageUrl,
    });

    await redis.del('posts-cache')
    await post.save();
    res.status(201).json({ message: "Post created successfully" });
  } catch (error) {
    console.error("Error creating post:", error.message, error);
    res
      .status(500)
      .json({ error: "Error creating post", details: error.message });
  }
};

const uploadImageUrl = async (req, res) => {
  generateUploadUrl()
    .then((url) => res.status(200).json({ uploadUrl: url }))
    .catch((err) => {
      console.log(err);
      return res.status(500).json({ error: err.message });
    });
};

const getAllPosts = async (req, res) => {
  const { pageNo } = req.body;
  const POST_PER_PAGE = 2;

  try {
    //first check cache
    const cachedPost = await redis.get('posts-cache');
    if(cachedPost) {
      console.log("cached post loop")
      return res.status(200).json({
        source: 'posts-cache',
        posts: JSON.parse(cachedPost)
      })
    }
    
    // if nothing in cache
    console.log('outside cache loop')
    const posts = await Post.find()
      .populate("user", "personal_info.fullname")
      .skip(pageNo * POST_PER_PAGE - POST_PER_PAGE)
      .limit(POST_PER_PAGE);
    // to fetch in descending order (.sort({ createdAt: -1 }))
    await redis.set("posts-cache", JSON.stringify(posts), "EX", 60) // 60 sec

    res.status(200).json({source: 'database', posts});
  } catch (error) {
    res.status(500).json({ error: "Error fetching posts", error });
  }
};

const updatePost = async (req, res) => {
  const { title, content, imageUrl } = req.body;
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (post.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this post" });
    }

    if (title) post.title = title;
    if (content) post.content = content;
    if (imageUrl) post.imageUrl = imageUrl;

    await redis.del('posts-cache')
    await post.save();

    res.status(200).json({ message: "Post updated successfully", post });
  } catch (error) {
    res.status(500).json({ message: "Error updating post", error });
  }
};

const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (post.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this post" });
    }

    await redis.del('posts-cache')
    await post.deleteOne();

    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting post", error });
  }
};

const searchPost = async (req, res) => {
  const { query } = req.query;

  try {
    const posts = await Post.find({
      $or: [
        { title: { $regex: query, $options: "i" } },
        { content: { $regex: query, $options: "i" } },
      ],
    }).limit(5);
    res.status(200).json(posts);
  } catch (error) {
    res.status(500).json({ error: "Cannot find the post" });
  }
};

const likePost = async (req, res) => {
  console.log("like post called")
  const post = await Post.findById(req.params.postId);

  // console.log("post :", post)

  if(!post) return res.status(404).json({error: "Post not found"})

  const userIndex = post.likes.indexOf(req.user.id);
  console.log('user index :', userIndex)

  let isLiked = false;
  if(userIndex === -1){
    post.likes.push(req.user.id)
    isLiked = true
  } else {
    post.likes.splice(userIndex, 1)
  }

  console.log('is liked :', isLiked)
  
  await post.save()

  // Only send notification on "like"
  if (!isLiked && post.user.id !== req.user.id) {
    console.log('like loop called')
    const notification = {
      type: 'LIKE',
      fromUserId: req.user.id,
      toUserId: post.user.id,
      postId: post._id,
      message: `User ${req.user.username} liked your post.`,
      timestamp: new Date(),
    }
    console.log('dummy notification before')
    await publishNotification(notification);
    console.log('dummy notification after')
  }

  res.status(200).json({ message: "Post liked/unliked", like: post.likes.length })
}

const addCommentOnPost = async (req, res) => {
  const { text } = req.body;

  try {
    const post = await Post.findById(req.params.postId)

  if(!post) return res.status(404).json({ error: "Post not found" })
    
  post.comments.push({ user: req.user.id, text })
  await post.save()

  res.status(200).json({ message: "Comment added successfully" })
  } catch (error) {
    res.status(500).json({ error: error })
  }
}

const followUser =async  (req, res) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const userToFollow = await User.findById(req.params.userId);

  if(!currentUser || !userToFollow) {
    return res.status(404).json({ error: "User not found"})
  }

  if(currentUser._id.equals(userToFollow._id)) {
    return res.status(400).json({error: "You cannot follow yourself"})
  }

  if(!userToFollow.account_info.followers.includes(currentUser._id.toString())){
    userToFollow.account_info.followers.push(currentUser._id);
    currentUser.account_info.following.push(userToFollow._id)

    const notification = {
      type: "Follow",
      fromUserId: currentUser.personal_info.fullname,
      toUserId: userToFollow.personal_info.fullname,
      message: `${currentUser.personal_info.fullname} started following you`
    }
    console.log('dummy notification before')
    await publishNotification(notification);
    console.log('dummy notification after')

    await userToFollow.save();
    await currentUser.save();
    return res.status(200).json({message: "User followed successfully"})
  }
  res.status(400).json({error: "Already following"})
  } catch (err) {
    res.status(500).json({error: "server error", err})
  }
}

const unfollowUser = async(req, res) => {
  try {
    const currentUser = await User.findById(req.user.id);
    const userToUnfollow = await User.findById(req.params.userId);

  if(!currentUser || !userToUnfollow) {
    return res.status(404).json({error: "User not found"})
  }

  if(currentUser._id.equals(userToUnfollow._id)) {
    return res.status(400).json({error: "You cannot unfollow yourself"});
  }

  if(!userToUnfollow.account_info.followers.includes(currentUser._id.toString())) {
    return res.status(400).json({error: "You are not following this user"})
  }

  userToUnfollow.account_info.followers.pull(currentUser._id);
  currentUser.account_info.following.pull(userToUnfollow._id);

    const notification = {
      type: "Follow",
      fromUserId: currentUser,
      toUserId: userToUnfollow,
      message: `${currentUser} started following you`
    }
    console.log('dummy notification before')
    await publishNotification(notification);
    console.log('dummy notification after')

  await userToUnfollow.save();
  await currentUser.save();

  res.status(200).json({message: "User unfollowed successfully"})
  } catch (error) {
    res.status(500).json({error: "server error", err});
  }
}

exports.createPost = createPost;
exports.verifyJWT = verifyJWT;
exports.getAllPosts = getAllPosts;
exports.updatePost = updatePost;
exports.deletePost = deletePost;
exports.searchPost = searchPost;
exports.uploadImageUrl = uploadImageUrl;
exports.likePost = likePost;
exports.addCommentOnPost = addCommentOnPost;
exports.followUser = followUser;
exports.unfollowUser = unfollowUser;
