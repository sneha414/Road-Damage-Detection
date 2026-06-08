# 🚧 Smart Road AI-Damage Detection and Issue Tracker 


---

## 📌 Project Overview

**Road Damage Detection & Complaint Management System** is an AI-powered web platform designed to streamline road maintenance reporting in smart cities and municipalities. It allows citizens to upload road images, which are automatically analyzed by a YOLOv8-based deep learning model to detect and classify road cracks. GPS coordinates embedded in uploaded images are extracted and converted into real-world addresses.

Municipal administrators access a dedicated dashboard to monitor, sort, and resolve complaints based on an intelligent priority scoring system that considers crack depth and the number of unique user reports for the same location.


---

## 🎯 Objectives

- Automate road damage detection using AI to reduce manual inspection workloads.
- Enable citizens to easily report road damage with minimal technical knowledge.
- Provide an accurate priority ranking system for road repair allocation.
- Give municipal authorities a real-time dashboard to monitor and manage complaints.
- Reduce road accident risk through faster damage identification and resolution.
- Support smart city initiatives with data-driven infrastructure maintenance.

---

## 🏗 System Architecture

The system follows a **3-tier client-server architecture**:

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND (React.js)               │
│         User Dashboard  |  Admin Dashboard           │
└───────────────────────┬─────────────────────────────┘
                        │ HTTP / REST API
         ┌──────────────▼──────────────┐
         │     BACKEND (Node.js)        │
         │  Express.js REST API Server  │
         │  Auth | Complaints | Reports │
         └──────┬──────────────┬────────┘
                │              │
    ┌───────────▼───┐    ┌─────▼──────────────────┐
    │  PostgreSQL    │    │   Flask AI Microservice │
    │  (Database)    │    │   YOLOv8 Crack Detection│
    └───────────────┘    └─────────────────────────┘
```

**Flow:**
1. User submits an image via React frontend.
2. Node.js backend receives the request and forwards the image to the Flask AI microservice.
3. Flask runs YOLOv8 inference and returns crack type, depth, and confidence scores.
4. GPS metadata is extracted from the image EXIF data and converted to an address.
5. All data is stored in PostgreSQL.
6. Admin dashboard fetches and displays sorted complaints in real time.

---

## 🌟 Features

### 🔍 AI-Based Road Damage Detection
- Users upload road images directly from their device or browser.
- YOLOv8 model analyzes the image and detects crack presence.
- Identifies **crack type** (longitudinal, transverse, alligator, pothole).
- Estimates **crack depth** for quantitative severity assessment.
- Returns detection confidence score alongside results.

---

### 📍 Automatic Geo-Tagging
- Automatically extracts **GPS coordinates** from image EXIF metadata.
- Uses a **reverse geocoding API** (e.g., OpenStreetMap Nominatim) to convert coordinates into a human-readable address.
- Associates each complaint with a precise real-world location.
- Enables map-based visualization of reported damage areas.

---

### 👥 User Dashboard
- Secure **user registration and login** with JWT-based authentication.
- Submit new road damage complaints by uploading an image.
- View all **past complaints** submitted by the user.
- Track **real-time status** of each complaint (Pending / In Review / Resolved).
- Intuitive, mobile-friendly UI.

---

### 🛠 Admin Dashboard
- Secure **admin login** with role-based access control.
- View **all complaints** across all users in a dynamic table.
- Sort complaints by **priority score** and **crack depth**.
- Update the **status** of any complaint (Pending → In Review → Resolved).
- Filter complaints by location, date, or status.
- Overview statistics (total reports, resolved, pending).

---

### 🔢 Priority Calculation System

Each complaint receives a **Priority Score** computed as follows:

| Factor                | Points Awarded | Condition                                         |
| --------------------- | -------------- | ------------------------------------------------- |
| Depth-Based Priority  | +10            | Crack depth above threshold                       |
| Multiple User Reports | +10            | 2 or more users report same location & crack type |

**Sorting Logic:**
1. **Primary:** Priority Score (descending — higher score = higher urgency)
2. **Secondary:** Crack Depth Value (descending — greater depth = greater urgency, when scores are equal)

---

## 🛠 Technologies Used

| Layer               | Technology                                      |
| ------------------- | ----------------------------------------------- |
| **Frontend**        | React.js, HTML5, CSS3, Bootstrap / Tailwind CSS |
| **Backend**         | Node.js, Express.js                             |
| **AI Microservice** | Python, Flask                                   |
| **AI Model**        | YOLOv8 (Ultralytics), PyTorch                   |
| **Database**        | PostgreSQL (or MySQL / MongoDB)                 |
| **Image Metadata**  | Pillow (PIL), `piexif`                          |
| **Geocoding**       | OpenStreetMap Nominatim / Google Maps API       |
| **Authentication**  | JWT (JSON Web Tokens), bcrypt                   |
| **Version Control** | Git, GitHub                                     |

---

## 🗂 Project Structure

```
road-damage-detection/
│
├── frontend/                        # React.js Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UserDashboard.jsx
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── ComplaintForm.jsx
│   │   │   └── ReportTable.jsx
│   │   ├── pages/
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
├── backend/                         # Node.js + Express Backend
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── complaintController.js
│   │   └── adminController.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Complaint.js
│   │   └── Report.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── complaintRoutes.js
│   │   └── adminRoutes.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── config/
│   │   └── db.js
│   ├── .env
│   ├── server.js
│   └── package.json
│
├── ai-service/                      # Flask AI Microservice
│   ├── models/
│   │   └── best.pt                  # Trained YOLOv8 weights
│   ├── detect.py                    # Main inference script
│   ├── app.py                       # Flask API server
│   ├── utils.py                     # Helper functions
│   └── requirements.txt
│
├── database/
│   └── schema.sql                   # Database schema
│
└── README.md
```

---

## 🗃 Database Structure

### `users` Table
| Column          | Type      | Description            |
| --------------- | --------- | ---------------------- |
| `id`            | INT (PK)  | Unique user ID         |
| `name`          | VARCHAR   | Full name              |
| `email`         | VARCHAR   | Email address (unique) |
| `password_hash` | VARCHAR   | Bcrypt-hashed password |
| `role`          | ENUM      | `user` or `admin`      |
| `created_at`    | TIMESTAMP | Registration date      |

### `complaints` Table
| Column           | Type      | Description                        |
| ---------------- | --------- | ---------------------------------- |
| `id`             | INT (PK)  | Unique complaint ID                |
| `user_id`        | INT (FK)  | References `users.id`              |
| `image_url`      | VARCHAR   | Path to uploaded image             |
| `crack_type`     | VARCHAR   | Detected crack category            |
| `crack_depth`    | FLOAT     | Estimated crack depth value        |
| `confidence`     | FLOAT     | YOLOv8 confidence score            |
| `latitude`       | DECIMAL   | GPS latitude from image            |
| `longitude`      | DECIMAL   | GPS longitude from image           |
| `address`        | TEXT      | Reverse-geocoded address           |
| `priority_score` | INT       | Computed priority score            |
| `status`         | ENUM      | `Pending`, `In Review`, `Resolved` |
| `created_at`     | TIMESTAMP | Submission timestamp               |

### `reports` Table
| Column          | Type      | Description                       |
| --------------- | --------- | --------------------------------- |
| `id`            | INT (PK)  | Unique report ID                  |
| `complaint_id`  | INT (FK)  | References `complaints.id`        |
| `user_id`       | INT (FK)  | References `users.id`             |
| `location_hash` | VARCHAR   | Hash of lat/lng for deduplication |
| `crack_type`    | VARCHAR   | Crack type at this location       |
| `created_at`    | TIMESTAMP | Report timestamp                  |

---

## 🤖 AI Model Details

### YOLOv8 — You Only Look Once (Version 8)

YOLOv8 by Ultralytics is a state-of-the-art single-stage object detection model. It processes the entire image in one forward pass, making it significantly faster than two-stage detectors while maintaining high accuracy.

**Model Input:**
- Road surface images (JPG / PNG)
- Resized to `640×640` pixels before inference
- Normalized pixel values fed into the convolutional backbone

**Model Output:**
- Bounding boxes around detected cracks
- Class label per detection (crack type)
- Confidence score per detection (0.0 – 1.0)
- Estimated depth value derived from bounding box dimensions

**Crack Categories Detected:**
| Class                | Description                                       |
| -------------------- | ------------------------------------------------- |
| `longitudinal_crack` | Cracks running parallel to road direction         |
| `transverse_crack`   | Cracks running perpendicular to road direction    |
| `alligator_crack`    | Interconnected cracking resembling alligator skin |
| `pothole`            | Depressions or holes in the road surface          |

**Python Inference Script (`detect.py`):**

```python
from ultralytics import YOLO
from PIL import Image
import piexif
import json

# Load trained model
model = YOLO("models/best.pt")

def run_detection(image_path):
    results = model(image_path)
    detections = []

    for result in results:
        for box in result.boxes:
            detection = {
                "crack_type": result.names[int(box.cls)],
                "confidence": float(box.conf),
                "bbox": box.xyxy.tolist(),
                "depth_estimate": estimate_depth(box)
            }
            detections.append(detection)

    return detections

def estimate_depth(box):
    # Depth estimation based on bounding box area
    x1, y1, x2, y2 = box.xyxy[0]
    area = (x2 - x1) * (y2 - y1)
    depth = round(float(area) / 1000, 2)
    return depth

def extract_gps(image_path):
    img = Image.open(image_path)
    exif_data = piexif.load(img.info.get("exif", b""))
    gps = exif_data.get("GPS", {})
    if not gps:
        return None, None
    lat = convert_dms_to_dd(gps.get(piexif.GPSIFD.GPSLatitude))
    lon = convert_dms_to_dd(gps.get(piexif.GPSIFD.GPSLongitude))
    return lat, lon

def convert_dms_to_dd(dms):
    if not dms:
        return None
    d, m, s = [x[0] / x[1] for x in dms]
    return d + m / 60 + s / 3600
```

---

## ⚙️ Complete Step-by-Step Execution Guide

> **Prerequisites:** Make sure the following are installed on your system before proceeding.

| Tool       | Version | Download               |
| ---------- | ------- | ---------------------- |
| Node.js    | v18+    | https://nodejs.org     |
| Python     | 3.9+    | https://python.org     |
| PostgreSQL | 14+     | https://postgresql.org |
| Git        | Latest  | https://git-scm.com    |

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/your-username/road-damage-detection.git
cd road-damage-detection
```

---

### Step 2 — Database Setup

**2.1 — Start PostgreSQL and create the database:**

```bash
psql -U postgres
```

```sql
CREATE DATABASE road_damage_db;
\c road_damage_db
```

**2.2 — Import the schema:**

```bash
psql -U postgres -d road_damage_db -f database/schema.sql
```

**2.3 — Verify tables were created:**

```sql
\dt
-- Expected: users, complaints, reports
```

---

### Step 3 — Backend Setup (Node.js + Express)

**3.1 — Navigate to the backend directory:**

```bash
cd backend
```

**3.2 — Install all dependencies:**

```bash
npm install
```

**3.3 — Create the environment configuration file:**

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=road_damage_db
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_key
FLASK_API_URL=http://localhost:5001
```

**3.4 — Start the backend server:**

```bash
npm start
```

> Expected output: `Server running on http://localhost:5000`

**3.5 — (Optional) Run in development mode with auto-reload:**

```bash
npm run dev
```

---

### Step 4 — AI Service Setup (Python + Flask + YOLOv8)

**4.1 — Navigate to the AI service directory:**

```bash
cd ../ai-service
```

**4.2 — Create and activate a Python virtual environment:**

```bash
# On Windows
python -m venv venv
venv\Scripts\activate

# On macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

**4.3 — Install all Python dependencies:**

```bash
pip install -r requirements.txt
```

The `requirements.txt` includes:

```
ultralytics==8.0.196
torch>=2.0.0
torchvision>=0.15.0
flask==3.0.0
flask-cors==4.0.0
Pillow==10.0.0
piexif==1.1.3
numpy==1.24.0
requests==2.31.0
```

**4.4 — Download the pre-trained YOLOv8 base model (if not already trained):**

```bash
python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"
```

> If you have a custom-trained `best.pt` file, place it in `ai-service/models/best.pt`.

**4.5 — Test the detection script independently:**

```bash
python detect.py --image sample_road.jpg
```

Expected output:

```json
{
  "crack_type": "longitudinal_crack",
  "confidence": 0.91,
  "depth_estimate": 3.24,
  "latitude": 12.9716,
  "longitude": 77.5946,
  "address": "MG Road, Bengaluru, Karnataka, India"
}
```

**4.6 — Start the Flask API server:**

```bash
python app.py
```

> Expected output: `Flask AI service running on http://localhost:5001`

---

### Step 5 — Frontend Setup (React.js)

**5.1 — Navigate to the frontend directory:**

```bash
cd ../frontend
```

**5.2 — Install all dependencies:**

```bash
npm install
```

**5.3 — Create the environment configuration file:**

```bash
cp .env.example .env
```

Edit `.env`:

```env
REACT_APP_API_URL=http://localhost:5000/api
```

**5.4 — Start the React development server:**

```bash
npm start
```

> The application will open automatically at `http://localhost:3000`

---

### Step 6 — Access the Application

| Component       | URL                         |
| --------------- | --------------------------- |
| User Interface  | http://localhost:3000       |
| Admin Dashboard | http://localhost:3000/admin |
| Backend API     | http://localhost:5000/api   |
| Flask AI API    | http://localhost:5001       |

**Default Admin Credentials (change after first login):**

```
Email:    admin@roadsystem.com
Password: admin123
```

---

## 🔄 Project Workflow — End-to-End Execution Flow

```
1. USER REGISTRATION / LOGIN
   └── User visits the web app and registers or logs in securely.

2. COMPLAINT SUBMISSION
   └── User navigates to "Submit Complaint" and uploads a road image.

3. IMAGE PREPROCESSING
   └── System extracts EXIF GPS data from the image.
   └── GPS coordinates are sent to geocoding API → human-readable address.

4. AI DETECTION (Flask + YOLOv8)
   └── Node.js backend forwards image to Flask AI microservice.
   └── YOLOv8 runs inference on the image.
   └── Returns: crack_type, confidence, depth_estimate.

5. DATA STORAGE
   └── Complaint (with all metadata) is stored in PostgreSQL.
   └── Priority score is calculated and saved.

6. USER CONFIRMATION
   └── User sees detection results and submits the final complaint.

7. PRIORITY SCORING ENGINE
   └── System checks: Has this location + crack type been reported before?
   └── If 2+ reports exist → +10 priority points.
   └── If crack depth exceeds threshold → +10 priority points.

8. ADMIN DASHBOARD
   └── Admin logs in and views all complaints sorted by priority score.
   └── Admin updates complaint status (Pending → In Review → Resolved).

9. USER TRACKING
   └── User can log in and view real-time status of all submitted complaints.
```

---

## 📊 Output — What the System Generates

| Output                  | Description                                                |
| ----------------------- | ---------------------------------------------------------- |
| **Detection Result**    | Crack type, depth estimate, and confidence score per image |
| **Geo-Tagged Location** | GPS coordinates + reverse-geocoded address                 |
| **Priority Score**      | Computed urgency ranking (0–20 points) for each complaint  |
| **Admin Report Table**  | Sorted list of all complaints with status and priority     |
| **Status Updates**      | Real-time complaint tracking visible to users              |
| **Annotated Image**     | YOLOv8-generated bounding boxes overlaid on original image |

---


---

## 🚀 Future Enhancements

- [ ] **Mobile Application** — React Native app for on-the-go reporting with live camera integration.
- [ ] **Map Dashboard** — Interactive map view for admins showing complaint hotspots.
- [ ] **SMS/Email Notifications** — Automated alerts to users when complaint status changes.
- [ ] **Advanced Depth Estimation** — Integration with stereo vision or LiDAR for precise depth.
- [ ] **Severity Trend Analysis** — Charts showing road degradation trends over time.
- [ ] **Multi-Language Support** — Regional language support for wider accessibility.
- [ ] **Offline Mode** — Allow users to submit reports without active internet; sync later.
- [ ] **Government API Integration** — Direct complaint forwarding to municipal portals.

---


