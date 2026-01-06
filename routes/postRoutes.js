const router = require("express").Router();
const {
  getAllPosts,
  verifyJWT,
  createPost,
  updatePost,
  deletePost,
  searchPost,
  uploadImageUrl,
  likePost,
  addCommentOnPost,
  followUser,
  unfollowUser,
} = require("../controllers/posts");

router.post("/create_post", verifyJWT, createPost);
router.get("/uploadImageUrl", verifyJWT, uploadImageUrl);
router.post("/all_posts", verifyJWT, getAllPosts);
router.put("/:postId/edit", verifyJWT, updatePost);
router.delete("/:postId/delete", verifyJWT, deletePost);
router.get("/search", verifyJWT, searchPost);
router.post("/:postId/like", verifyJWT, likePost)
router.post("/:postId/comment", verifyJWT, addCommentOnPost)
router.post("/:userId/follow", verifyJWT, followUser)
router.post("/:userId/unfollow", verifyJWT, unfollowUser)

module.exports = router;
