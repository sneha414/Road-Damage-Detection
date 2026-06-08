import React, { useState } from "react";
import axios from "axios";
import "../styles/UploadForm.css";
import BASE_URL from "../api";

const UploadForm = ({ closeForm }) => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadResponse, setUploadResponse] = useState(null);
    const [loading, setLoading] = useState(false);
    const [latitude, setLatitude] = useState(null);
    const [longitude, setLongitude] = useState(null);

    const handleFileChange = (e) => {
        setSelectedFile(e.target.files[0]);
    };

    // 🔥 Helper to get GPS as Promise
    const getLocation = () => {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject("Geolocation not supported");
            } else {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        resolve({
                            lat: position.coords.latitude,
                            lon: position.coords.longitude
                        });
                    },
                    (error) => {
                        reject(error.message);
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 0
                    }
                );
            }
        });
    };

    const handleGetLocation = async () => {
    try {
        const location = await getLocation();

        console.log("Latitude:", location.lat);
        console.log("Longitude:", location.lon);

        setLatitude(location.lat);
        setLongitude(location.lon);
    } catch (error) {
        console.error("Location error:", error);
    }
};

const handleUpload = async (event) => {
    event.preventDefault();

    console.log("🔥 NEW HANDLE UPLOAD RUNNING");

    if (!selectedFile) {
        alert("Select image first");
        return;
    }

    try {
       const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => {
            console.error("❌ GPS Error:", error);

            if (error.code === 1) {
                alert("Location permission denied ❌");
            } else if (error.code === 2) {
                alert("Location unavailable 📍");
            } else if (error.code === 3) {
                alert("Location request timed out ⏳");
            }

            reject(error);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
});

        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        console.log("📍 GPS:", lat, lon);

        const formData = new FormData();
        formData.append("image", selectedFile);
        formData.append("latitude", lat);
        formData.append("longitude", lon);

        const response = await axios.post(
            `${BASE_URL}/upload`,
            formData
        );

        setUploadResponse(response.data);

    } catch (error) {
        console.error("❌ ERROR:", error);
    }
};

    return (
        <div className="upload-container">
            <h2>📤 Upload Road Image</h2>

            <form onSubmit={handleUpload} className="upload-form">
                <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    required
                />

                <button type="submit" disabled={loading}>
                    {loading ? "Uploading..." : "Upload"}
                </button>
                <button type="button" onClick={handleGetLocation}>Get Location</button>
            </form>

            {/* RESPONSE */}
            {uploadResponse && (
                <div className="upload-result">
                    {uploadResponse.error ? (
                        <p className="error">❌ {uploadResponse.error}</p>
                    ) : (
                        <div className="success">
                            <h3>✅ Upload Successful!</h3>

                            <p><strong>Report ID:</strong> {uploadResponse.report_id}</p>
                            <p><strong>Crack Points:</strong> {uploadResponse.data.crack_points}</p>
                            <p><strong>Crack Type:</strong> {uploadResponse.data.crack_type}</p>
                            <p><strong>GPS Location:</strong> {uploadResponse.data.location}</p>
                            <p><strong>Latitude:</strong> {uploadResponse.data.gps_latitude}</p>
                            <p><strong>Longitude:</strong> {uploadResponse.data.gps_longitude}</p>
                            <p><strong>Status:</strong> {uploadResponse.data.status}</p>

                            {/* IMAGES */}
                            <div className="image-preview">
                                <div>
                                    <p><strong>Original Image</strong></p>
                                    <img
                                        src={`${BASE_URL}/uploads/${uploadResponse.data.original_image}`}
                                        onError={(e) => e.target.src = "/placeholder.jpg"}
                                        alt="Original"
                                    />
                                </div>

                                <div>
                                    <p><strong>Detected Image</strong></p>
                                    <img
                                        src={`${BASE_URL}/uploads/${uploadResponse.data.detected_image}`}
                                        onError={(e) => e.target.src = "/placeholder.jpg"}
                                        alt="Detected"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default UploadForm;