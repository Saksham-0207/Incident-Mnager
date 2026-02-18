const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Database Setup
const db = new sqlite3.Database('./incidents.db', (err) => {
    if (err) console.error(err.message);
    console.log('Connected to the SQLite database.');
});

// Initialize Tables
db.serialize(() => {
    // Users Table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE,
        password TEXT
    )`);

    // Incidents Table
    db.run(`CREATE TABLE IF NOT EXISTS incidents (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        service TEXT,
        severity TEXT,
        status TEXT,
        owner TEXT,
        summary TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (!err) {
            // Seed if empty
            db.get("SELECT count(*) as count FROM incidents", (err, row) => {
                if (row.count === 0) {
                    console.log("Seeding incidents...");
                    const stmt = db.prepare("INSERT INTO incidents (title, service, severity, status, owner, summary, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)");
                    const services = ['Auth', 'Payment', 'Backend', 'Frontend', 'Database'];
                    const severities = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
                    const statuses = ['OPEN', 'MITIGATED', 'RESOLVED'];
                    
                    for (let i = 0; i < 200; i++) {
                        // Generate random past date for testing filters
                        const pastDate = new Date();
                        pastDate.setDate(pastDate.getDate() - Math.floor(Math.random() * 60)); // Random date in last 60 days
                        
                        stmt.run(
                            `Incident ${i + 1}`,
                            services[Math.floor(Math.random() * services.length)],
                            severities[Math.floor(Math.random() * severities.length)],
                            statuses[Math.floor(Math.random() * statuses.length)],
                            `user${i}@example.com`,
                            `Summary for incident ${i + 1}`,
                            pastDate.toISOString()
                        );
                    }
                    stmt.finalize();
                    console.log("Seeding complete.");
                }
            });
        }
    });
});

// --- API ROUTES ---

// 1. REGISTER
app.post('/api/register', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });
    const hashedPassword = bcrypt.hashSync(password, 8);
    db.run("INSERT INTO users (email, password) VALUES (?, ?)", [email, hashedPassword], function(err) {
        if (err) return res.status(400).json({ error: "User already exists" });
        res.json({ message: "User created successfully" });
    });
});

// 2. LOGIN
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
        if (err || !user) return res.status(400).json({ error: "User not found" });
        const isValid = bcrypt.compareSync(password, user.password);
        if (!isValid) return res.status(401).json({ error: "Invalid password" });
        res.json({ message: "Login successful", user: { email: user.email, id: user.id } });
    });
});

// 3. GET INCIDENTS (With Date Filtering)
app.get('/api/incidents', (req, res) => {
    const { page = 1, limit = 10, sort = 'createdAt', order = 'DESC', search = '', status, severity, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;
    
    // Base Query
    let query = "SELECT * FROM incidents WHERE (title LIKE ? OR summary LIKE ?)";
    let params = [`%${search}%`, `%${search}%`];

    // Dynamic Filters
    if (status) { query += " AND status = ?"; params.push(status); }
    if (severity) { query += " AND severity = ?"; params.push(severity); }
    
    // --- DATE FILTER LOGIC ---
    if (startDate) { query += " AND createdAt >= ?"; params.push(startDate + " 00:00:00"); }
    if (endDate) { query += " AND createdAt <= ?"; params.push(endDate + " 23:59:59"); }
    // -------------------------

    // Sorting & Pagination
    query += ` ORDER BY ${sort} ${order} LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    // Count Query (For Pagination)
    let countQuery = "SELECT count(*) as count FROM incidents WHERE (title LIKE ? OR summary LIKE ?)";
    let countParams = [`%${search}%`, `%${search}%`];
    if (status) { countQuery += " AND status = ?"; countParams.push(status); }
    if (severity) { countQuery += " AND severity = ?"; countParams.push(severity); }
    if (startDate) { countQuery += " AND createdAt >= ?"; countParams.push(startDate + " 00:00:00"); }
    if (endDate) { countQuery += " AND createdAt <= ?"; countParams.push(endDate + " 23:59:59"); }

    db.get(countQuery, countParams, (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        const totalRecords = row.count;
        db.all(query, params, (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ data: rows, totalPages: Math.ceil(totalRecords / limit), totalRecords });
        });
    });
});

// 4. GET SINGLE INCIDENT
app.get('/api/incidents/:id', (req, res) => {
    db.get("SELECT * FROM incidents WHERE id = ?", [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row);
    });
});

// 5. CREATE INCIDENT
app.post('/api/incidents', (req, res) => {
    const { title, service, severity, status, owner, summary } = req.body;
    if (!title) return res.status(400).json({ error: "Title is required" });
    
    const stmt = db.prepare("INSERT INTO incidents (title, service, severity, status, owner, summary) VALUES (?, ?, ?, ?, ?, ?)");
    stmt.run(title, service, severity, status, owner, summary, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, ...req.body });
    });
});

// 6. UPDATE INCIDENT
app.patch('/api/incidents/:id', (req, res) => {
    const { title, service, severity, status, owner, summary } = req.body;
    const stmt = db.prepare(`UPDATE incidents SET 
        title = COALESCE(?, title), service = COALESCE(?, service), 
        severity = COALESCE(?, severity), status = COALESCE(?, status), 
        owner = COALESCE(?, owner), summary = COALESCE(?, summary),
        updatedAt = CURRENT_TIMESTAMP WHERE id = ?`);
    stmt.run(title, service, severity, status, owner, summary, req.params.id, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Updated successfully" });
    });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));