import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import BASE_URL from "../api";

const SuperAdminDashboard = () => {
  const [reports, setReports] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    const fetchEscalatedReports = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/escalated_reports`);
        setReports(res.data.reports);
      } catch (err) {
        console.error("Error fetching escalated reports:", err);
      }
    };

    fetchEscalatedReports();
    const interval = setInterval(fetchEscalatedReports, 5000);
    return () => clearInterval(interval);
  }, []);

  const getDeptColor = (dept) => {
    if (dept === "Emergency") return "#ff4d4d";
    if (dept === "Maintenance") return "#ffa500";
    return "#4caf50";
  };

  return (
    <div style={{
      padding: "30px",
      background: "#f5f7fb",
      minHeight: "100vh"
    }}>

      {/* Header */}
      <h1 style={{
        textAlign: "center",
        marginBottom: "20px"
      }}>
        🚨 Super Admin Dashboard
      </h1>

       <button
    onClick={() => navigate("/")}
    style={{
      padding: "10px 18px",
      background: "#4caf50",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      cursor: "pointer",
      fontWeight: "bold",
      marginBottom: "20px"
    }}
  >
    ⬅ Home
  </button>


      {/* Cards Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns:  "repeat(2, 1fr)",
        gap: "25px",   // 🔥 spacing between cards
        padding: "10px"
      }}>
       
        {reports.length > 0 ? (
          reports.map((report) => (
            <div key={report._id} style={{
              background: "#fff",
              borderRadius: "15px",
              boxShadow: "0 6px 15px rgba(0,0,0,0.08)",
              overflow: "hidden",
              transition: "0.3s",
              borderTop: `5px solid ${getDeptColor(report.department)}`
            }}>

              {/* 🔥 FULL IMAGE (NO CROPPING) */}
              <div style={{
                width: "100%",
                padding: "10px",
                display: "flex",
                justifyContent: "center",
                background: "#f0f0f0"
              }}>
                <img
                  src={`${BASE_URL}/uploads/${report.detected_image}`}
                  alt="Detected"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "220px",
                    objectFit: "contain",   // 🔥 THIS FIXES CROPPING
                    borderRadius: "10px"
                  }}
                />
              </div>

              {/* Content */}
              <div style={{ padding: "15px" }}>

                <p style={{ marginBottom: "8px" }}>
                  <strong>ID:</strong> {report._id.slice(-6)}
                </p>

                <p style={{ marginBottom: "8px" }}>
                  <strong>Depth:</strong>{" "}
                  {report.depth_points?.[0] || "N/A"}
                </p>

                <p style={{ marginBottom: "8px" }}>
                  <strong>Location:</strong> {report.location || "Unknown"}
                </p>

                <p style={{
                  color: "red",
                  fontWeight: "bold",
                  marginBottom: "8px"
                }}>
                  🚨 {report.status}
                </p>

                <p style={{
                  color: getDeptColor(report.department),
                  fontWeight: "bold"
                }}>
                  {report.department || "N/A"}
                </p>

              </div>
            </div>
          ))
        ) : (
          <p>No escalated reports</p>
        )}
      </div>
    </div>
  );
};

export default SuperAdminDashboard;