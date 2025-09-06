import express from "express";
import bodyParser from "body-parser";
import pkg from "pg";

const { Pool } = pkg;

// ✅ Database connection (Render requires SSL)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const app = express();
const port = process.env.PORT || 3000; // ✅ Use Render's dynamic port

// View engine setup
app.set("view engine", "ejs");
app.set("views", "./views");

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

// ✅ Home route - list all books
app.get("/", async (req, res) => {
  try {
    const sort = req.query.sort || "date_read";
    let orderBy =
      sort === "rating"
        ? "rating DESC"
        : sort === "title"
        ? "title ASC"
        : "date_read DESC";

    const result = await pool.query(`SELECT * FROM books ORDER BY ${orderBy}`);
    res.render("index", { books: result.rows });
  } catch (err) {
    console.error("Error loading books:", err);
    res
      .status(500)
      .render("error", { message: "Could not load books. Please try again." });
  }
});

// ✅ Show form to add new book
app.get("/books/new", (req, res) => {
  res.render("new.ejs");
});

// ✅ Show form to edit book
app.get("/books/:id/edit", async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT * FROM books WHERE id=$1", [id]);
    res.render("edit.ejs", { book: result.rows[0] });
  } catch (err) {
    console.error("Edit load error:", err);
    res.status(500).send("Error loading book for edit");
  }
});

// ✅ Create a new book
app.post("/books", async (req, res) => {
  try {
    const { title, author, isbn, rating, notes, date_read } = req.body;
    const sql = `INSERT INTO books (title, author, isbn, rating, notes, date_read)
                 VALUES ($1,$2,$3,$4,$5,$6);`;
    const values = [
      title,
      author || null,
      isbn || null,
      rating || null,
      notes || null,
      date_read || null,
    ];
    await pool.query(sql, values);
    res.redirect("/");
  } catch (err) {
    console.error("Insert error:", err);
    res.status(500).send("Error adding book");
  }
});

// ✅ Update a book
app.post("/books/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { title, author, rating, notes, date_read } = req.body;
    await pool.query(
      "UPDATE books SET title=$1, author=$2, rating=$3, notes=$4, date_read=$5 WHERE id=$6",
      [title, author, rating, notes, date_read || null, id]
    );
    res.redirect("/");
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).send("Error updating book");
  }
});

// ✅ Delete a book
app.post("/books/:id/delete", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM books WHERE id=$1", [id]);
    res.redirect("/");
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).send("Error deleting book");
  }
});

// ✅ Fallback error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res
    .status(500)
    .render("error", { message: "Something went wrong. Please try again later." });
});

// ✅ Start server
app.listen(port, () => {
  console.log(`✅ Server running on http://localhost:${port}`);
});