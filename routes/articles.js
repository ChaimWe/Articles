const express = require("express");
const router = express.Router();
const Article = require("../modals/article");
const { body, validationResult } = require("express-validator");

// Authentication middleware
const ensureAuthentication = (req, res, next) =>
  req.isAuthenticated() ? next() : res.redirect("/users/login");

// Load edit form
router.get("/edit/:id", ensureAuthentication, async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).send("Article not found");

    res.render("edit_article", { title: "Edit Article", article });
  } catch (err) {
    console.log(err);
  }
});

// Edit article
router.post("/edit/:id",
  [
    body("title").notEmpty().withMessage("Title is required"),
    body("body").notEmpty().withMessage("Body is required"),
  ],
  async (req, res) => {
    const errors = validationResult(req);

    try {
      // Fetch the original article
      const originalArticle = await Article.findById(req.params.id);
      if (!originalArticle) return res.status(404).send("Article not found");

      // Build updated author list
      let authors = originalArticle.author.split(',').map(a => a.trim());
      if (!authors.includes(req.user.name)) {
        authors.push(req.user.name);
      }
      const newAuthor = authors.join(', ');

      // If validation errors, re-render form
      if (!errors.isEmpty()) {
        return res.render("edit_article", {
          title: "Edit Article",
          article: {
            _id: req.params.id,
            title: req.body.title,
            body: req.body.body,
            author: newAuthor
          },
          errors: errors.array()
        });
      }

      // Update the article
      const article = await Article.findByIdAndUpdate(req.params.id, {
        title: req.body.title,
        body: req.body.body,
        author: newAuthor
      });

      if (!article) return res.status(404).send("Article not found");

      res.redirect("/");
    } catch (err) {
      console.log(err);
      res.status(500).send("Update failed");
    }
  }
);

// Delete article
router.post("/delete/:id", ensureAuthentication, async (req, res) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).send("Article not found");
    res.redirect("/");
  } catch (err) {
    console.log(err);
    res.status(500).send("Deletion failed");
  }
});

// Add article route
router.get("/add", ensureAuthentication, (req, res) => {
  res.render("add_article", { title: "Add" });
});

router.post("/add",
  [
    body("title").notEmpty().withMessage("Title is required"),
    body("body").notEmpty().withMessage("Body is required"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.render("add_article", {
        title: "Add",
        errors: errors.array(),
        article: req.body,
      });
    }

    try {
      let article = new Article({
        title: req.body.title,
        author: req.user.name,
        body: req.body.body,
      });

      await article.save();
      req.flash("success", "Article added");
      res.redirect("/");
    } catch (err) {
      console.log(err);
      res.status(500).send("Unable to add article");
    }
  }
);

// Get single article
router.get("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).send("Article not found");
    res.render("article", { article });
  } catch (err) {
    console.log(err);
  }
});

module.exports = router;
