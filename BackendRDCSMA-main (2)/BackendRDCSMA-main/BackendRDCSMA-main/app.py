import os
import uuid
import cv2
import numpy as np
from flask import Flask, request, jsonify, send_from_directory,make_response
from flask_cors import CORS
from flask_session import Session
from PIL import Image
from polars import datetime
from ultralytics import YOLO, settings
from gps_extraction import extract_gps
from pymongo import MongoClient
import bcrypt
from bson import ObjectId
from geopy.geocoders import Nominatim
from werkzeug.utils import secure_filename
# Initialize Flask App
app = Flask(__name__)
CORS(app)
from flask import send_from_directory
# Configure session
app.config["SESSION_TYPE"] = "filesystem"
Session(app)
import schedule
import time
from datetime import datetime

# MongoDB Connection

MONGO_URI = "mongodb+srv://chaitravc201:Chaitravc123@cluster0.rmy22j2.mongodb.net/road_damage_db?retryWrites=true&w=majority"
client = MongoClient(MONGO_URI)
db = client["road_damage_db"]
reports_collection = db["reports"]
admin_collection = db["admins"]

# Ensure MongoDB is connected
try:
    client.admin.command('ping')
    print("✅ Connected to MongoDB successfully!")
except Exception as e:
    print(f"❌ MongoDB Connection Failed: {e}")

def check_pending_reports():
    now = datetime.utcnow()

    reports = reports_collection.find({
        "status": "Pending",
        "escalated": False
    })

    for report in reports:
        created_at = report.get("created_at")
        days_limit = report.get("days_limit")

        if not created_at or days_limit is None: 
            continue

        time_passed = (now - created_at).total_seconds()
        limit_seconds = days_limit * 24 * 60 * 60

        
        if time_passed >= limit_seconds:
            depth = report.get("depth_points", [0])[0] if report.get("depth_points") else 0

            if depth > 0.7:
                department = "Emergency"
            elif depth > 0.4:
                department = "Maintenance"
            else:
                department = "Inspection"
                
            reports_collection.update_one(
                {"_id": report["_id"]},
                {
                    "$set": {
                        "status": "Escalated",
                        "escalated": True,
                        "department": department
                    }
                }
            )
            print(f"🚨 Escalated: {report['_id']}")

schedule.every(30).seconds.do(check_pending_reports)
print("🔥 Scheduler running...")

def run_scheduler():
    while True:
        schedule.run_pending()
        time.sleep(1)

import threading
threading.Thread(target=run_scheduler, daemon=True).start()

# ========== ADMIN LOGIN SETUP ==========
def create_admin():
    email = "admin4@example.com"
    password = "admin1233"
    hashed_pw = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())

    if admin_collection.find_one({"email": email}):
        print("✅ Admin already exists.")
    else:
        admin_collection.insert_one({"email": email, "password": hashed_pw})
        print("✅ Admin created successfully.")

@app.route("/update_limit", methods=["POST"])
def update_limit():
    try:
        data = request.get_json()

        report_id = data.get("report_id")
        days_limit = data.get("days_limit")

        if not report_id or days_limit is None:
            return jsonify({"error": "Missing data"}), 400

        reports_collection.update_one(
            {"_id": ObjectId(report_id)},
            {"$set": {"days_limit": float(days_limit)}}
        )

        return jsonify({"message": "Updated successfully"})

    except Exception as e:
        print("❌ ERROR:", str(e))
        return jsonify({"error": str(e)}), 500
    


@app.route("/escalated_reports", methods=["GET"])
def get_escalated_reports():
    reports = list(reports_collection.find({"status": "Escalated"}))

    for r in reports:
        r["_id"] = str(r["_id"])

    return jsonify({"reports": reports})


@app.route("/admin/login", methods=["POST"])
def admin_login():
    data = request.get_json()
    email = data.get("email")
    password = data.get("password")

    admin = admin_collection.find_one({"email": email})
    if admin and bcrypt.checkpw(password.encode("utf-8"), admin["password"]):
        return jsonify({"success": True, "message": "Login successful"})
    else:
        return jsonify({"success": False, "message": "Invalid email or password"})

# ========== YOLO SETUP ==========
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(BASE_DIR, "models", "Epoch-20", "best.pt")

try:
    model = YOLO(MODEL_PATH)
except Exception as e:
    print(f"❌ Error loading YOLO model: {e}")
    model = None

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ========== ROUTES ==========


from geopy.geocoders import Nominatim

geolocator = Nominatim(user_agent="road_complaint_app", timeout=10)

def get_location_name(lat, lon):
    try:
        location = geolocator.reverse((lat, lon), language="en")

        if location and location.raw.get("address"):
            address = location.raw["address"]

            road = address.get("road")
            area = (address.get("suburb") or 
                    address.get("neighbourhood") or 
                    address.get("hamlet") or 
                    address.get("locality"))

            city = address.get("city") or address.get("town") or address.get("village")
            state = address.get("state")
            country = address.get("country")

            return ", ".join(filter(None, [road, area, city, state, country]))

        return "Unknown Location"

    except Exception as e:
        print("❌ Reverse geocoding error:", e)
        return "Unknown Location"
    

@app.route("/upload", methods=["POST"])
def upload_image():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]
    lat = request.form.get("latitude")
    lon = request.form.get("longitude")

    print("📍 Received from frontend:", lat, lon)
    filename = f"{uuid.uuid4().hex}.jpg"
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(file_path)

    user_name = request.form.get("user_email", "anonymous")

    try:
        image = Image.open(file_path)
        image_np = np.array(image)
        image_bgr = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)

        if model is None:
            return jsonify({"error": "YOLO model failed to load"}), 500

        results = model(image_bgr, conf=0.15)
        detections = results[0] if len(results) > 0 else None

        detected_image_filename = f"detected_{filename}"
        detected_image_path = os.path.join(UPLOAD_FOLDER, detected_image_filename)

        depth_points = []

        if detections and detections.boxes:
            for box in detections.boxes:
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                conf_value = float(box.conf[0])
                class_id = int(box.cls[0])
                label = model.names[class_id]  # e.g., "D00", "D10"

                # Draw rectangle (green)
                cv2.rectangle(image_bgr, (x1, y1), (x2, y2), (0, 255, 0), 2)

                # Draw label with confidence
                text = f"{label} {conf_value:.2f}"
                (text_width, text_height), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
                cv2.rectangle(image_bgr, (x1, y1 - text_height - 6), (x1 + text_width, y1), (0, 255, 0), -1)
                cv2.putText(image_bgr, text, (x1, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1)

                depth_points.append(conf_value)

            cv2.imwrite(detected_image_path, image_bgr)
        else:
            cv2.imwrite(detected_image_path, image_bgr)

        gps_data = extract_gps(file_path)
        print("📷 Image GPS:", gps_data)

# ✅ Convert frontend values
        lat = float(lat) if lat else None
        lon = float(lon) if lon else None

# ✅ Use frontend GPS if available, else fallback to image GPS
        final_lat = lat if lat is not None else gps_data.get("gps_latitude")
        final_lon = lon if lon is not None else gps_data.get("gps_longitude")
        location_name = get_location_name(final_lat, final_lon) if final_lat and final_lon else "Unknown Location"
        print("✅ Final coords:", final_lat, final_lon)
        
        crack_points = len(detections.boxes) if detections and detections.boxes else 0
        crack_type = "Detected" if crack_points > 0 else "None"

        detection_data = {
            "original_image": filename,
            "detected_image": detected_image_filename,
            "user_name": user_name,
            "gps_latitude": final_lat,
            "gps_longitude": final_lon,
            # ✅ Get readable location
            "location": location_name,
            "crack_points": crack_points,
            "crack_type": crack_type,
            "depth_points": depth_points,
            "status": "Pending",
            "created_at": datetime.utcnow(),
            "escalated": False
        }

        report = reports_collection.insert_one(detection_data)
        report_id = str(report.inserted_id)
        detection_data["_id"] = report_id

        return jsonify({
            "message": "✅ Image uploaded successfully!",
            "report_id": report_id,
            "data": detection_data
        })

    except Exception as e:
        return jsonify({"error": f"❌ Processing failed: {str(e)}"}), 500

def get_uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


@app.route('/uploads/<filename>')
def uploaded_file(filename):
    try:
        response = make_response(send_from_directory('uploads', filename))
        response.headers["Content-Type"] = "image/jpeg"
        return response
    except Exception as e:
        print("❌ Image error:", e)
        return "Image not found", 404

@app.route("/reports", methods=["GET"])
def fetch_reports():
    try:
        reports_cursor = reports_collection.find({}, {
            "_id": 1,
            "original_image": 1,
            "detected_image": 1,
            "location": 1,
            "gps_latitude": 1,
            "gps_longitude": 1,
            "crack_points": 1,
            "crack_type": 1,
            "depth_points": 1,
            "status": 1,
            "escalated": 1
        })

        reports = []
        for report in reports_cursor:
            report["_id"] = str(report["_id"])
            reports.append(report)

        return jsonify({"reports": reports})
    except Exception as e:
        return jsonify({"error": f"❌ Failed to fetch reports: {str(e)}"}), 500
    
@app.route("/report/<report_id>", methods=["GET"])
def get_report(report_id):
    try:
        report = reports_collection.find_one({"_id": ObjectId(report_id)})
        if not report:
            return jsonify({"error": "Report not found"}), 404

        report["_id"] = str(report["_id"])

        # Ensure depth_points is returned as a list (or empty list if missing)
        if "depth_points" not in report or not isinstance(report["depth_points"], list):
            report["depth_points"] = []

        return jsonify(report)
    except Exception as e:
        return jsonify({"error": f"❌ Failed to fetch report: {str(e)}"}), 500

@app.route("/complaints/<username>", methods=["GET"])
def get_user_complaints(username):
    if not username:
        return jsonify({"error": "Missing username"}), 400

    try:
        user_reports = list(reports_collection.find({"user_name": username}))
        for report in user_reports:
            report["_id"] = str(report["_id"])
        return jsonify({"complaints": user_reports}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to fetch complaints: {str(e)}"}), 500

# Flask route (in app.py or your relevant backend file)
@app.route('/update_status/<string:report_id>', methods=['PUT'])
def update_status(report_id):
    data = request.get_json()
    new_status = data.get('status')

    if not new_status:
        return jsonify({"error": "No status provided"}), 400

    result = reports_collection.update_one(
        {"_id": ObjectId(report_id)},
        {"$set": {"status": new_status}}
    )

    if result.modified_count == 1:
        return jsonify({"message": "Status updated successfully"}), 200
    else:
        return jsonify({"error": "Update failed or no change"}), 500

@app.route("/user_reports", methods=["GET"])
def user_reports():
    user_email = request.args.get("user_email")
    if not user_email:
        return jsonify({"error": "User email is required"}), 400

    try:
        reports = list(reports_collection.find({"user_email": user_email}))
        for report in reports:
            report["_id"] = str(report["_id"])
            if "depth_points" not in report or not isinstance(report["depth_points"], list):
                report["depth_points"] = []

        return jsonify({"reports": reports})
    except Exception as e:
        return jsonify({"error": f"❌ Failed to fetch user reports: {str(e)}"}), 500
if __name__ == "__main__":
    create_admin()  # Ensure admin is created on first run
    app.run(host="0.0.0.0",debug=True, port=5000)