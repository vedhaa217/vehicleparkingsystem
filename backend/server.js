const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Database initialization
const dbPath = path.join(__dirname, 'parking.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
    process.exit(1);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize database tables with proper serialization
function initializeDatabase() {
  db.serialize(() => {
    // Create parking_slots table
    db.run(`
      CREATE TABLE IF NOT EXISTS parking_slots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slot_number TEXT UNIQUE NOT NULL,
        status TEXT DEFAULT 'available',
        price_per_hour REAL DEFAULT 10.0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (err) => {
      if (err && !err.message.includes('already exists')) {
        console.error('Error creating parking_slots table:', err);
      }
    });

    // Create parked_vehicles table
    db.run(`
      CREATE TABLE IF NOT EXISTS parked_vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        vehicle_number TEXT NOT NULL,
        slot_id INTEGER NOT NULL,
        entry_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        exit_time DATETIME,
        amount_paid REAL,
        status TEXT DEFAULT 'parked',
        FOREIGN KEY (slot_id) REFERENCES parking_slots(id)
      )
    `, (err) => {
      if (err && !err.message.includes('already exists')) {
        console.error('Error creating parked_vehicles table:', err);
      }
    });

    // Initialize default parking slots
    const totalSlots = 50;
    for (let i = 1; i <= totalSlots; i++) {
      db.run(
        `INSERT OR IGNORE INTO parking_slots (slot_number, status, price_per_hour) VALUES (?, ?, ?)`,
        [`P${String(i).padStart(3, '0')}`, 'available', 10.0]
      );
    }

    db.get(`SELECT COUNT(*) as count FROM parking_slots`, (err, row) => {
      if (!err && row) {
        console.log(`Database initialized with ${row.count} parking slots`);
      }
    });
  });
}

// ===== PARKING SLOTS ROUTES =====

// Get all parking slots
app.get('/api/slots', (req, res) => {
  db.all(
    `SELECT ps.*, 
     CASE WHEN pv.id IS NOT NULL THEN pv.vehicle_number ELSE NULL END as vehicle_number,
     CASE WHEN pv.id IS NOT NULL THEN pv.entry_time ELSE NULL END as entry_time
     FROM parking_slots ps 
     LEFT JOIN parked_vehicles pv ON ps.id = pv.slot_id AND pv.status = 'parked'
     ORDER BY ps.slot_number`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

// Get parking statistics
app.get('/api/stats', (req, res) => {
  db.all(
    `SELECT 
     COUNT(*) as total_slots,
     SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) as available_slots,
     SUM(CASE WHEN status = 'occupied' THEN 1 ELSE 0 END) as occupied_slots
     FROM parking_slots`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      const stats = rows[0];
      res.json({
        totalSlots: stats.total_slots,
        availableSlots: stats.available_slots,
        occupiedSlots: stats.occupied_slots,
        occupancyRate: stats.total_slots > 0 ? ((stats.occupied_slots / stats.total_slots) * 100).toFixed(2) : 0
      });
    }
  );
});

// Get revenue statistics
app.get('/api/revenue', (req, res) => {
  // Today's revenue
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  db.get(
    `SELECT COALESCE(SUM(amount_paid), 0) as today_revenue FROM parked_vehicles 
     WHERE exit_time >= ? AND exit_time < ? AND status = 'exited'`,
    [today.toISOString(), tomorrow.toISOString()],
    (err, todayRow) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      // Monthly revenue
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

      db.get(
        `SELECT COALESCE(SUM(amount_paid), 0) as monthly_revenue FROM parked_vehicles 
         WHERE exit_time >= ? AND exit_time < ? AND status = 'exited'`,
        [monthStart.toISOString(), monthEnd.toISOString()],
        (err, monthRow) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }

          // Last 7 days revenue
          const sevenDaysAgo = new Date(today);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

          db.all(
            `SELECT DATE(exit_time) as date, COALESCE(SUM(amount_paid), 0) as revenue 
             FROM parked_vehicles 
             WHERE exit_time >= ? AND status = 'exited' 
             GROUP BY DATE(exit_time) 
             ORDER BY DATE(exit_time)`,
            [sevenDaysAgo.toISOString()],
            (err, chartData) => {
              if (err) {
                return res.status(500).json({ error: err.message });
              }

              res.json({
                todayRevenue: todayRow.today_revenue.toFixed(2),
                monthlyRevenue: monthRow.monthly_revenue.toFixed(2),
                chartData: chartData
              });
            }
          );
        }
      );
    }
  );
});

// ===== VEHICLE ENTRY/EXIT ROUTES =====

// Park vehicle
app.post('/api/vehicles/entry', (req, res) => {
  const { vehicleNumber, slotNumber } = req.body;

  if (!vehicleNumber || !slotNumber) {
    return res.status(400).json({ error: 'Vehicle number and slot number are required' });
  }

  // Get slot ID
  db.get(`SELECT id FROM parking_slots WHERE slot_number = ?`, [slotNumber], (err, slot) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (!slot) {
      return res.status(404).json({ error: 'Slot not found' });
    }

    if (slot.status === 'occupied') {
      return res.status(400).json({ error: 'Slot is already occupied' });
    }

    // Add parked vehicle record
    db.run(
      `INSERT INTO parked_vehicles (vehicle_number, slot_id) VALUES (?, ?)`,
      [vehicleNumber, slot.id],
      function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }

        // Update slot status
        db.run(
          `UPDATE parking_slots SET status = 'occupied' WHERE id = ?`,
          [slot.id],
          (err) => {
            if (err) {
              return res.status(500).json({ error: err.message });
            }
            res.json({ 
              message: 'Vehicle parked successfully',
              parkedVehicleId: this.lastID,
              slotNumber: slotNumber
            });
          }
        );
      }
    );
  });
});

// Exit vehicle
app.post('/api/vehicles/exit', (req, res) => {
  const { vehicleNumber } = req.body;

  if (!vehicleNumber) {
    return res.status(400).json({ error: 'Vehicle number is required' });
  }

  // Find parked vehicle
  db.get(
    `SELECT pv.*, ps.price_per_hour, ps.id as slot_id FROM parked_vehicles pv 
     JOIN parking_slots ps ON pv.slot_id = ps.id 
     WHERE pv.vehicle_number = ? AND pv.status = 'parked'`,
    [vehicleNumber],
    (err, vehicle) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      if (!vehicle) {
        return res.status(404).json({ error: 'Parked vehicle not found' });
      }

      // Calculate parking duration and fee
      const entryTime = new Date(vehicle.entry_time);
      const exitTime = new Date();
      const duration = (exitTime - entryTime) / (1000 * 60 * 60); // hours
      const amountPaid = Math.ceil(duration) * vehicle.price_per_hour;

      // Update vehicle exit record
      db.run(
        `UPDATE parked_vehicles SET exit_time = ?, status = 'exited', amount_paid = ? WHERE vehicle_number = ? AND status = 'parked'`,
        [exitTime.toISOString(), amountPaid, vehicleNumber],
        (err) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }

          // Update slot status
          db.run(
            `UPDATE parking_slots SET status = 'available' WHERE id = ?`,
            [vehicle.slot_id],
            (err) => {
              if (err) {
                return res.status(500).json({ error: err.message });
              }
              res.json({
                message: 'Vehicle exited successfully',
                vehicleNumber: vehicleNumber,
                duration: duration.toFixed(2),
                amountDue: amountPaid
              });
            }
          );
        }
      );
    }
  );
});

// Get all parked vehicles
app.get('/api/vehicles/parked', (req, res) => {
  db.all(
    `SELECT pv.*, ps.slot_number FROM parked_vehicles pv 
     JOIN parking_slots ps ON pv.slot_id = ps.id 
     WHERE pv.status = 'parked'
     ORDER BY pv.entry_time DESC`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

// Get vehicle history
app.get('/api/vehicles/history', (req, res) => {
  db.all(
    `SELECT pv.*, ps.slot_number FROM parked_vehicles pv 
     JOIN parking_slots ps ON pv.slot_id = ps.id 
     ORDER BY pv.entry_time DESC 
     LIMIT 100`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Database: ${dbPath}`);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});
