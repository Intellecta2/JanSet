const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// Set up the database in the separate directory
const dbPath = path.join(__dirname, "../database/jansetu.db");
const db = new sqlite3.Database(dbPath);

// create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT UNIQUE,
    name TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    service TEXT,
    description TEXT,
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service TEXT,
    amount REAL,
    status TEXT DEFAULT 'Success',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Auth route (OTP simulation)
app.post("/auth/login", (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "Phone required" });
  
  // Create mock user if doesn't exist
  db.run("INSERT OR IGNORE INTO users (phone, name) VALUES (?, ?)", [phone, "Citizen"], function(err) {
    const token = jwt.sign({ phone, name: "Citizen" }, "jansetu-super-secret-key-2026");
    res.json({ token, user: { phone, name: "Citizen" } });
  });
});

// Middleware to protect routes (optional for MVP, skipping for immediate hackathon ease)
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (token == null) return next(); // Not strictly enforcing for MVP ease, but can enable

  jwt.verify(token, "jansetu-super-secret-key-2026", (err, user) => {
    if (err) return next();
    req.user = user;
    next();
  });
};

// Register complaint
app.post("/complaints", authenticateToken, (req, res) => {
  const { name, service, description } = req.body;

  db.run(
    "INSERT INTO complaints(name, service, description) VALUES (?, ?, ?)",
    [name || (req.user && req.user.name) || "Anonymous", service, description],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, status: 'Success' });
    }
  );
});

// Sync multiple offline complaints
app.post("/complaints/sync", (req, res) => {
  const { complaints } = req.body;
  
  if (!complaints || !Array.isArray(complaints)) {
    return res.status(400).json({ error: "Invalid payload format" });
  }

  const stmt = db.prepare("INSERT INTO complaints(name, service, description) VALUES (?, ?, ?)");
  
  let inserted = 0;
  for (const c of complaints) {
    stmt.run([c.name || "Anonymous", c.service, c.description], (err) => {
      if (!err) inserted++;
    });
  }
  
  stmt.finalize(() => {
    res.json({ synced: complaints.length, status: 'Success' });
  });
});

// Get complaints (Admin & User tracking)
app.get("/complaints", (req, res) => {
  db.all("SELECT * FROM complaints ORDER BY created_at DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Update complaint status (Admin)
app.put("/complaints/:id/status", (req, res) => {
  const { status } = req.body;
  db.run("UPDATE complaints SET status = ? WHERE id = ?", [status, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, updated: this.changes });
  });
});

// Create payment
app.post("/payments", (req, res) => {
  const { service, amount } = req.body;
  
  db.run(
    "INSERT INTO transactions(service, amount) VALUES (?, ?)",
    [service, amount],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, status: 'Success', receipt: \`TXN-\${Date.now()}\` });
    }
  );
});

// Get transactions (Admin / Analytics)
app.get("/transactions", (req, res) => {
  db.all("SELECT * FROM transactions ORDER BY created_at DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Get analytics (Admin)
app.get("/analytics", (req, res) => {
  let stats = {};
  db.get("SELECT COUNT(*) as total FROM complaints", [], (err, row) => {
    stats.totalComplaints = row.total;
    db.get("SELECT COUNT(*) as resolved FROM complaints WHERE status = 'Resolved'", [], (err, r_row) => {
      stats.resolvedComplaints = r_row.resolved;
      db.get("SELECT SUM(amount) as revenue FROM transactions", [], (err, rev_row) => {
        stats.totalRevenue = rev_row.revenue || 0;
        res.json(stats);
      });
    });
  });
});

app.listen(3000, () => console.log("JanSetu Backend running on port 3000"));
