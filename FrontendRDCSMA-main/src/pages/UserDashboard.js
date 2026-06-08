import React, { useState, useRef, useEffect } from "react";
import "../styles/UserDashboard.css";
import BASE_URL from "../api";

const UserDashboard = ({ navigateToStatus }) => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewURL, setPreviewURL] = useState(null); // 🔍 Image preview before upload
    const [uploadResponse, setUploadResponse] = useState(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [uploadCount, setUploadCount] = useState(0);
    const [askUserName, setAskUserName] = useState(false);
    const [tempUploadTriggered, setTempUploadTriggered] = useState(false);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        if (selectedFile) {
            const objectUrl = URL.createObjectURL(selectedFile);
            setPreviewURL(objectUrl);
            return () => URL.revokeObjectURL(objectUrl);
        }
    }, [selectedFile]);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
        }
    };

    const startCamera = async () => {
    try {
        setCameraActive(true);

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "environment"
            }
        });

        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
    } catch (err) {
        console.error("Camera access denied:", err);
        setCameraActive(false);
    }
};

    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current) return;
        const context = canvasRef.current.getContext("2d");
        context.drawImage(videoRef.current, 0, 0, 300, 200);

        canvasRef.current.toBlob((blob) => {
            const file = new File([blob], "captured_image.jpg", { type: "image/jpeg" });
            setSelectedFile(file);
            setCameraActive(false);

            if (videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(track => track.stop());
                videoRef.current.srcObject = null;
            }
        }, "image/jpeg");
    };

    const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile) return alert("Please select or capture an image first!");

    if (uploadCount >= 0 && !sessionStorage.getItem("username")) {
        setAskUserName(true);
        setTempUploadTriggered(true);
        return;
    }

    setUploadCount(prev => prev + 1);

    try {
        // ✅ GET LOCATION HERE
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
                resolve,
                reject,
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
        formData.append("latitude", lat);      // ✅ ADD THIS
        formData.append("longitude", lon);     // ✅ ADD THIS

        const username = sessionStorage.getItem("username") || "anonymous";
        formData.append("user_email", username);

        const response = await fetch(`${BASE_URL}/upload`, {
            method: "POST",
            body: formData,
        });

        const result = await response.json();

        if (response.ok) {
            setUploadResponse(result.data);
            console.log("✅ Upload successful:", result.data);
        } else {
            console.error("❌ Upload failed:", result.error);
            setUploadResponse({ error: result.error });
        }

    } catch (error) {
        console.error("❌ ERROR:", error);
        alert("Failed to get location");
    }
};

    const handleNameSubmit = (e) => {
        e.preventDefault();
        const nameInput = e.target.elements.username.value.trim();
        if (!nameInput) return alert("Please enter a valid name.");
        sessionStorage.setItem("username", nameInput);
        setAskUserName(false);

        if (tempUploadTriggered) {
            setTempUploadTriggered(false);
            handleUpload(new Event("submit"));
        }
    };

    return (
        <div className="dashboard-container" style={{ border: "4px solid black" }}>
            <h2 className="dashboard-title">User Dashboard</h2>

            <div className="upload-options-row">
                <label className="file-upload">
                    📁 Upload from Device
                    <input type="file" accept="image/*" onChange={handleFileChange} />
                </label>

                <button className="camera-button" onClick={startCamera}>
                    📸 Capture from Camera
                </button>
                <button
  type="button"
  onClick={() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        console.log("✅ LOCATION WORKING:", pos.coords);
        alert("Lat: " + pos.coords.latitude);
      },
      (err) => {
        console.error("❌ ERROR:", err);
        alert("Error: " + err.message);
      }
    );
  }}
>
  
</button>
            </div>

            {cameraActive && (
                <div className="camera-container">
                    <video ref={videoRef} autoPlay playsInline></video>
                    <button className="capture-button" onClick={capturePhoto}>Capture Photo</button>
                    <canvas ref={canvasRef} width="300" height="200" style={{ display: "none" }}></canvas>
                </div>
            )}

            {previewURL && (
                <div className="image-preview">
                    <h4>Image Preview:</h4>
                    <img src={previewURL} alt="Preview" className="uploaded-image" />
                </div>
            )}

            <button className="upload-btn" onClick={handleUpload}>🚀 Upload Image</button>

            {askUserName && (
                <form onSubmit={handleNameSubmit} className="name-form">
                    <h3>Please enter your name:</h3>
                    <input type="text" name="username" placeholder="Your Name" required />
                    <button type="submit">Submit</button>
                </form>
            )}

            {uploadResponse && (
                <div className="upload-result">
                    {uploadResponse.error ? (
                        <p className="error">❌ {uploadResponse.error}</p>
                    ) : (
                        <div className="upload-success">
                            <h3>✅ Upload Successful!</h3>
                            <p><strong>Report ID:</strong> {uploadResponse._id}</p>
                            <p><strong>Crack Points:</strong> {uploadResponse.crack_points}</p>
                            <p><strong>Crack Type:</strong> {uploadResponse.crack_type}</p>
                            <p><strong>GPS Location:</strong> {uploadResponse.location}</p>
                            <p><strong>Latitude:</strong> {uploadResponse.gps_latitude}</p>
                            <p><strong>Longitude:</strong> {uploadResponse.gps_longitude}</p>
                            <p><strong>Depth Point:</strong> {uploadResponse.depth_points?.[0] || "No depth points"}</p>
                            <p><strong>Status:</strong> {uploadResponse.status}</p>

                            <div className="image-preview">
                                {uploadResponse.original_image && (
                                    <div className="image-container">
                                        <h4>Original Image:</h4>
                                        <img
                                            src={`${BASE_URL}/uploads/${uploadResponse.original_image}`}
                                            alt="Uploaded road damage"
                                            className="uploaded-image"
                                        />
                                    </div>
                                )}
                                {uploadResponse.detected_image && (
                                    <div className="image-container">
                                        <h4>Detected Damage:</h4>
                                        <img
                                            src={`${BASE_URL}/uploads/${uploadResponse.detected_image}`}
                                            alt="Detected road damage"
                                            className="uploaded-image"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            <p className="status-instruction">
                📷 Upload an image from your device or capture one using your camera, then click 'Upload Image' to submit. 📄 Click 'View Application Status' to monitor the processing status of your submission.
            </p>
        </div>
    );
};

export default UserDashboard;