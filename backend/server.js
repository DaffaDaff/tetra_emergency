const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
require("dotenv").config();

const app = express();

var port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
  host: "127.0.0.1",
  user: "root",
  password: "root",
  database: "tetraflex",
});

// const db = mysql.createConnection({
//   host: "127.0.0.1",
//   user: "fijaytra_tetra",
//   password: "Tetraflex123",
//   database: "fijaytra_tetra",
// });

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err);
    return;
  }
  console.log("Connected to MySQL database.");
});

// API Endpoint to Get New Entries
app.get("/api/entries", (req, res) => {
  const query = 'SELECT latitude, longitude, timestamp, CallingSsi, DbId FROM _MASTERDECODE';
  
  db.query(query, (err, result) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: "Database query failed" });
      return;
    }
    res.json(result);
  });
});

// API Endpoint to Insert Data
app.post("/api/insert", (req, res) => {
  const { id } = req.body;
  const query = 'INSERT INTO sdsdata SELECT * FROM sdsdata_ WHERE DbId = ?;';
  
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: "Database insert failed" });
      return;
    }
    res.json({ success: true, id: result.insertId });
  });
});

// API Endpoint to Delete Data
app.delete("/api/delete/:id", (req, res) => {
    const id = req.params.id;
    const query = 'DELETE FROM sdsdata WHERE DbId = ?;';
    
    db.query(query, [id], (err, result) => {
      if (err) {
        console.error(err);
        res.status(500).json({ error: "Database delete failed" });
        return;
      }
      res.json({ success: true, id: result.insertId });
    });
  });

// API Endpoint to Get Group Attached
app.get("/api/group_attachment", (req, res) => {
  const query = `
  SELECT t1.Ssi, t1.GroupSsi 
  FROM groupattachment t1 
  JOIN ( 
    SELECT Ssi, MAX(Timestamp) 
    AS latest FROM groupattachment 
    GROUP BY Ssi 
  ) t2 ON t1.Ssi = t2.Ssi AND t1.Timestamp = t2.latest;`
  
  db.query(query, (err, result) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: "Database query failed" });
      return;
    }
    res.json(result);
  });
});

// API Endpoint to Get Grouped Entries
app.get("/api/grouped_entries/:group", (req, res) => {
  const group = req.params.group;
  let query = `
  SELECT t3.DbId, t3.CallingSsi, t1.GroupSsi, t3.latitude, t3.longitude, t3.timestamp
  FROM groupattachment t1 
  JOIN ( 
    SELECT Ssi, MAX(Timestamp) AS latest 
    FROM groupattachment 
    GROUP BY Ssi
  ) 
  t2 ON t1.Ssi = t2.Ssi AND t1.Timestamp = t2.latest
  JOIN _masterdecode t3 ON t1.Ssi = t3.CallingSsi
  JOIN ( 
    SELECT CallingSsi, MAX(Timestamp) AS latest 
    FROM _masterdecode 
    GROUP BY CallingSsi
  ) 
  t4 ON t3.CallingSsi = t4.CallingSsi AND t3.Timestamp = t4.latest 
  `;
  
  if (group != 0) {
    query += ` WHERE t1.GroupSsi = ?`;
  }

  db.query(query, [group], (err, result) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: "Database query failed" });
      return;
    }
    res.json(result);
  });
});

app.get("/api/get-recent-entry/:ssi/:number", (req, res) => {
  const ssi = req.params.ssi;
  const number = parseInt(req.params.number, 10);
  let query = `
    SELECT *
    FROM _MASTERDECODE
    WHERE CallingSsi = ?
    ORDER BY timestamp DESC
    LIMIT ?;
  `;

  db.query(query, [ssi, number], (err, result) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: "Database query failed" });
      return;
    }
    res.json(result);
  });
});

app.get("/api/get-detail/:id", (req, res) => {
  const id = req.params.id;
  const query = 'SELECT username, email FROM details WHERE id = ?;';

  db.query(query, [id], (err, result) => {
    if(err) {
      console.error(err);
      res.status(500).json({ error: "Get detail failed" });
      return;
    }
    res.json(result);
  });
});

const path = require("path");

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../tetraflex_react/build')));

// Fallback for all other routes (SPA support)
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, '../tetraflex_react/build', 'index.html'));
});

app.listen(port);console.log('Listening on localhost:'+ port);