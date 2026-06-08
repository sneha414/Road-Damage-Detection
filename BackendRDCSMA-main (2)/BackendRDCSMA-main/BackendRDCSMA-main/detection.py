from flask import Flask, request, jsonify, send_from_directory
import os
import cv2
import numpy as np
from ultralytics import YOLO
from PIL import Image
from pymongo import MongoClient
from app import MONGO_URI
from gps_extraction import extract_gps  # your gps file name

client = MongoClient(MONGO_URI)
db = client["road_damage_db"]
collection = db["reports"]
app = Flask(__name__)
UPLOAD_FOLDER = "uploads"
DETECTED_FOLDER = "detected"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(DETECTED_FOLDER, exist_ok=True)


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
model_weights_path = os.path.join(BASE_DIR, "models", "Epoch-27", "best.pt")

model = YOLO(model_weights_path)

print("Model path:", model_weights_path)
print("Exists:", os.path.exists(model_weights_path))


@app.route("/upload", methods=["POST"])
def upload_image():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    filepath = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(filepath)
    # 🔥 ADD THIS HERE
    latitude = request.form.get("latitude")
    longitude = request.form.get("longitude")
    # Load and process image
    image = Image.open(filepath)
    image = np.array(image)
    image = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)

    # Perform inference with YOLO
    results = model(image)

    if results:
        result = results[0]

    plotted_image = result.plot()
    detected_path = os.path.join(DETECTED_FOLDER, file.filename)
    cv2.imwrite(detected_path, plotted_image)

    # 🔥 Extract crack points
    crack_points = len(result.boxes)

    # 🔥 Extract GPS
    gps_data = extract_gps(filepath)

    # 🔥 CREATE DATA TO STORE
    report_data = {
        "filename": file.filename,
        "location": gps_data.get("location", "Unknown"),
        "latitude": latitude,
        "longitude": longitude,
        "depth_points": [crack_points],
        "status": "Pending"
    }

    # 🔥 INSERT INTO MONGODB
    try:
        collection.insert_one(report_data)
        print("✅ Saved to MongoDB")
    except Exception as e:
        print("❌ DB Error:", e)

    return jsonify({
        "original_image": f"/uploads/{file.filename}",
        "detected_image": f"/detected/{file.filename}",
        "crack_points": crack_points,
        "location": report_data["location"],
        "latitude": report_data["latitude"],
        "longitude": report_data["longitude"],
        "status": "Pending"
    })



   

@app.route("/uploads/<filename>")
def get_uploaded_file(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)

@app.route("/detected/<filename>")
def get_detected_file(filename):
    return send_from_directory(DETECTED_FOLDER, filename)

if __name__ == "__main__":
    app.run(debug=True)
