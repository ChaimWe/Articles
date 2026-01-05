const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const flash = require("connect-flash");
const session = require("express-session");
const passport = require("passport");

// Models & Routes
const Article = require("./modals/article");
const articles = require("./routes/articles");
const users = require("./routes/users");

// Passport config
require("./config/passport")(passport);

// App setup
const app = express();

// Connect to MongoDB
mongoose.connect("mongodb://localhost/nodekb");
let db = mongoose.connection;

db.on("error", (err) => console.log(err));
db.once("open", () => console.log("connected to mongodb"));

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    secret: "keyboard cat",
    resave: true,
    saveUninitialized: true,
  })
);

// Passport middleware (after session)
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next)=>{
    res.locals.user =  req.user || null;
    next();
})

app.use(flash());
app.use((req, res, next) => {
  res.locals.messages = require("express-messages")(req, res);
  next();
});

// Routes
app.use("/articles", articles);
app.use("/users", users);

// View engine
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "pug");

// Home route
app.get("/", async (req, res) => {
  try {
    const articlesList = await Article.find({});
    res.render("index", { title: "Articles", articles: articlesList });
  } catch (err) {
    console.log(err);
    res.status(500).send("Server error");
  }
});

// Start server
app.listen(3000, () => console.log("server started on port 3000"));
