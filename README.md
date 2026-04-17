# Vehicle Parking System

A complete full-stack vehicle parking management system with a modern web interface.

## Features

- 🅿️ **Real-time Parking Management** - Track available and occupied parking slots
- 🚗 **Vehicle Entry/Exit** - Log vehicle parking and exit with automatic fee calculation  
- 📊 **Live Statistics** - View occupancy rate and parking capacity
- 💾 **Parking History** - Complete record of all parked vehicles
- 💳 **Automatic Fee Calculation** - Calculate charges based on parking duration
- 🎨 **Responsive UI** - Beautiful, modern interface that works on all devices

## Project Structure

```
vehicle-parking-system/
├── backend/                 # Node.js + Express API
│   ├── server.js           # Main server file
│   ├── parking.db          # SQLite database (created on startup)
│   └── package.json        # Backend dependencies
└── frontend/               # Web Interface
    ├── index.html          # Complete HTML + CSS + JavaScript
    └── package.json        # Frontend config
```

## Requirements

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **Python** (v3.6 or higher) - For running the frontend server
- **npm** - Comes with Node.js

## Installation & Setup

### Step 1: Install Backend Dependencies

Open a terminal and navigate to the backend folder:

```bash
cd backend
npm install
```

### Step 2: Start the Backend Server

```bash
npm start
```

The backend will start on **http://localhost:5000**

You should see:
```
Server running on http://localhost:5000
Database: C:\Users\VETHAVARSHINI\OneDrive\Desktop\vechile parking system\backend\parking.db
Connected to SQLite database
```

### Step 3: Start the Frontend Server

Open a NEW terminal and navigate to the frontend folder:

```bash
cd frontend
npm start
```

The frontend will start on **http://localhost:3000**

### Step 4: Access the Application

Open your web browser and go to:
```
http://localhost:3000
```

## API Endpoints

### Parking Slots
- `GET /api/slots` - Get all parking slots
- `GET /api/stats` - Get parking statistics

### Vehicle Management
- `POST /api/vehicles/entry` - Park a vehicle
  ```json
  {
    "vehicleNumber": "ABC-1234",
    "slotNumber": "P001"
  }
  ```
- `POST /api/vehicles/exit` - Vehicle exit
  ```json
  {
    "vehicleNumber": "ABC-1234"
  }
  ```
- `GET /api/vehicles/parked` - Get currently parked vehicles
- `GET /api/vehicles/history` - Get parking history

## How to Use

1. **Park a Vehicle**
   - Enter the vehicle number (license plate)
   - Click on an available green slot to select it
   - Click "Park Vehicle" button

2. **Exit a Vehicle**
   - Enter the vehicle number
   - Click "Vehicle Exit" button
   - The system will calculate the parking fee and remove the vehicle

3. **View Statistics**
   - Dashboard shows real-time parking statistics
   - Occupancy rate updates automatically

4. **Check History**
   - View all parking records at the bottom
   - See entry/exit times and amounts paid

## Default Settings

- **Total Parking Slots**: 50 (P001 to P050)
- **Hourly Rate**: $10 per hour
- **Pricing**: Rounded up to the nearest hour

## Database

The system uses SQLite for data persistence. The database file (`parking.db`) is created automatically in the backend folder.

### Database Tables:
- `parking_slots` - Stores parking slot information
- `parked_vehicles` - Stores vehicle parking records

## Stopping the Application

### Stop Backend:
Press `Ctrl + C` in the backend terminal

### Stop Frontend:
Press `Ctrl + C` in the frontend terminal

## Troubleshooting

### "Cannot find module" error in backend
- Run `npm install` in the backend folder
- Ensure Node.js is installed

### Frontend won't connect to backend
- Make sure backend is running on port 5000
- Check if CORS is enabled (it is by default)
- Check browser console for errors (F12)

### Port already in use
- Backend (5000): Change PORT in server.js
- Frontend (3000): Use a different port with Python HTTP server

### Database not found
- Delete `parking.db` and restart the backend to recreate it

## Technologies Used

- **Backend**: Node.js, Express.js, SQLite3
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: SQLite
- **Architecture**: RESTful API
- **Styling**: CSS Grid, Flexbox with responsive design

## License

MIT License - Feel free to modify and use for learning purposes

## Support

For issues or improvements, check the backend console for errors and browser console (F12) for frontend issues.

---

**Happy Parking! 🅿️**
