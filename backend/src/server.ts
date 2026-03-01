import express, { Request, Response } from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import sqlite3 from "sqlite3";
import path from "path";

const app = express();
app.use(cors());
app.use(express.json());

// Type interfaces
interface UserPayload {
    phone: string;
    name: string;
}

// Ensure the JWT secret is accessible
const JWT_SECRET = process.env.JWT_SECRET || "jansetu-super-secret-key-2026";

// Setup database connection
const dbPath = path.join(__dirname, "../../database/jansetu.db");
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error("Error connecting to database:", err.message);
    } else {
        console.log("Connected to the SQLite database.");
    }
});

// Create tables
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
    media TEXT DEFAULT '[]',
    status TEXT DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
        if (!err) {
            db.run(`ALTER TABLE complaints ADD COLUMN media TEXT DEFAULT '[]'`, (err) => { });
        }
    });

    db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service TEXT,
    amount REAL,
    status TEXT DEFAULT 'Success',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

    db.run(`CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doc_type TEXT,
    citizen_name TEXT,
    status TEXT DEFAULT 'Verified',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Middleware to protect routes
const authenticateToken = (req: any, res: Response, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
        if (err) return res.sendStatus(403);
        req.user = user as UserPayload;
        next();
    });
};

// --- AUTHENTICATION API --- //

app.post("/api/auth/login", (req: Request, res: Response) => {
    const { phone } = req.body;
    if (!phone) {
        return res.status(400).json({ error: "Phone number is required." });
    }

    // UPSERT User
    db.run("INSERT OR IGNORE INTO users (phone, name) VALUES (?, ?)", [phone, "JanSetu Citizen"], function (err) {
        if (err) return res.status(500).json({ error: err.message });

        // Mock OTP verification
        const token = jwt.sign({ phone, name: "JanSetu Citizen" }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, user: { phone, name: "JanSetu Citizen" } });
    });
});

// --- BHASHINI AI INTENT ROUTING SIMULATION --- //
function extractIntent(description: string): string {
    const lower = description.toLowerCase();
    if (lower.includes("water") || lower.includes("pipe") || lower.includes("paani") || lower.includes("jal") || lower.includes("leak")) {
        return "Water Supply";
    }
    if (lower.includes("wire") || lower.includes("light") || lower.includes("bijli") || lower.includes("electricity") || lower.includes("power")) {
        return "Electricity Board";
    }
    if (lower.includes("road") || lower.includes("pothole") || lower.includes("sadak") || lower.includes("street")) {
        return "Roads & Transport";
    }
    if (lower.includes("garbage") || lower.includes("kachra") || lower.includes("sanitation") || lower.includes("waste")) {
        return "Sanitation";
    }
    // Default fallback
    return "General Administration";
}

// --- COMPLAINTS API --- //

// Register a new complaint
app.post("/api/complaints", (req: any, res: Response) => {
    const { name, description, media } = req.body;
    let { service } = req.body;

    if (!description) {
        return res.status(400).json({ error: "Description is required." });
    }

    // AI Intent Routing if service is not explicitly provided
    if (!service || service === 'Auto') {
        service = extractIntent(description);
    }

    const citizenName = name || (req.user ? req.user.name : "Anonymous Citizen");

    db.run(
        "INSERT INTO complaints(name, service, description, media) VALUES (?, ?, ?, ?)",
        [citizenName, service, description, JSON.stringify(media || [])],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, service_routed: service, status: 'Success', message: 'Complaint registered successfully.' });
        }
    );
});

// Batch sync offline complaints
app.post("/api/complaints/sync", (req: Request, res: Response) => {
    const { complaints } = req.body;

    if (!complaints || !Array.isArray(complaints)) {
        return res.status(400).json({ error: "Invalid payload format. Expected array of complaints." });
    }

    db.serialize(() => {
        db.run("BEGIN TRANSACTION");
        const stmt = db.prepare("INSERT INTO complaints(name, service, description, media) VALUES (?, ?, ?, ?)");

        let inserted = 0;

        complaints.forEach((c) => {
            // Allow intent routing on sync if service is 'Auto'
            let finalService = c.service;
            if (!finalService || finalService === 'Auto') finalService = extractIntent(c.description);

            stmt.run([c.name || "Anonymous", finalService, c.description, JSON.stringify(c.media || [])], (err) => {
                if (!err) inserted++;
            });
        });

        stmt.finalize(() => {
            db.run("COMMIT", (err) => {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ synced: inserted, status: 'Success' });
            });
        });
    });
});

// Get all complaints
app.get("/api/complaints", (req: Request, res: Response) => {
    db.all("SELECT * FROM complaints ORDER BY created_at DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Update complaint status
app.put("/api/complaints/:id/status", (req: Request, res: Response) => {
    const { status } = req.body;
    const { id } = req.params;

    if (!status) return res.status(400).json({ error: "Status is required." });

    db.run("UPDATE complaints SET status = ? WHERE id = ?", [status, id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0) return res.status(404).json({ error: "Complaint not found." });

        res.json({ success: true, updated: this.changes });
    });
});

// --- PAYMENTS API --- //

// Create Payment
app.post("/api/payments", (req: Request, res: Response) => {
    const { service, amount } = req.body;

    if (!service || !amount) {
        return res.status(400).json({ error: "Service and amount are required." });
    }

    db.run(
        "INSERT INTO transactions(service, amount) VALUES (?, ?)",
        [service, amount],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({
                id: this.lastID,
                status: 'Success',
                receipt: `TXN-${Date.now().toString().slice(-6)}`
            });
        }
    );
});

// Get all transactions
app.get("/api/transactions", (req: Request, res: Response) => {
    db.all("SELECT * FROM transactions ORDER BY created_at DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// --- DOCUMENT SERVICES API --- //
app.post("/api/documents/scan", (req: Request, res: Response) => {
    const { docType, name } = req.body;
    db.run("INSERT INTO documents(doc_type, citizen_name) VALUES (?, ?)", [docType || 'Certificate', name || 'Citizen'], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, status: 'Verified', message: 'Document successfully digitized to DigiLocker.' });
    });
});

// --- ANALYTICS API (Admin) --- //

app.get("/api/analytics", (req: Request, res: Response) => {
    const stats = {
        totalComplaints: 0,
        resolvedComplaints: 0,
        pendingComplaints: 0,
        totalRevenue: 0,
        documentsScanned: 0,
        recentTransactions: []
    };

    db.serialize(() => {
        db.get("SELECT COUNT(*) as total FROM complaints", [], (err, row: any) => {
            if (!err && row) stats.totalComplaints = row.total;
        });

        db.get("SELECT COUNT(*) as resolved FROM complaints WHERE status = 'Resolved'", [], (err, row: any) => {
            if (!err && row) stats.resolvedComplaints = row.resolved;
        });

        db.get("SELECT COUNT(*) as pending FROM complaints WHERE status != 'Resolved'", [], (err, row: any) => {
            if (!err && row) stats.pendingComplaints = row.pending;
        });

        db.get("SELECT COUNT(*) as docs FROM documents", [], (err, row: any) => {
            if (!err && row) stats.documentsScanned = row.docs;
        });

        db.get("SELECT SUM(amount) as revenue FROM transactions", [], (err, row: any) => {
            if (!err && row) stats.totalRevenue = row.revenue || 0;

            db.all("SELECT * FROM transactions ORDER BY created_at DESC LIMIT 5", [], (err, rows) => {
                if (!err && rows) stats.recentTransactions = rows as never[];
                res.json(stats);
            });
        });
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 JanSetu Backend is running on http://localhost:${PORT}`);
});
