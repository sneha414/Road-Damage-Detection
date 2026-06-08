import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/AdminDashboard.css";
import BASE_URL from "../api";

// ✅ moved OUTSIDE component to fix ESLint warning
const highPriorityLocations = [
    "Saptapur", "HosaYellapurCross", "Gandhinagar", "Akkipeth",
    "ShriNagar", "Kalyanagar", "JubileeCircle", "TollNaka",
    "Vidyagiri", "Old SP Circle"
];

const AdminDashboard = () => {
    const [reports, setReports] = useState([]);
    const navigate = useNavigate();
    const [rowLimits, setRowLimits] = useState({});
    const [seenEscalations, setSeenEscalations] = useState(new Set());

    // ---------------- FETCH REPORTS ----------------
    useEffect(() => {
        const fetchReports = async () => {
            try {
                const response = await axios.get(`${BASE_URL}/reports`);
                let fetchedReports = response.data.reports;

                let highestDepth = 0;
                fetchedReports.forEach(report => {
                    const depthValue = report.depth_points?.[0] || 0;
                    if (depthValue > highestDepth) highestDepth = depthValue;
                });

                const locationCount = new Map();
                fetchedReports.forEach((report) => {
                    const key = report.location;
                    locationCount.set(key, (locationCount.get(key) || 0) + 1);
                });

                fetchedReports = fetchedReports.map((report) => {
                    let priorityScore = 0;

                    if ((report.depth_points?.[0] || 0) === highestDepth) {
                        priorityScore += 10;
                    }

                    if (locationCount.get(report.location) > 1) {
                        priorityScore += 10;
                    }

                    if (highPriorityLocations.some(word => report.location?.includes(word))) {
                        priorityScore += 10;
                    }

                    return { ...report, priorityScore };
                });

                fetchedReports.sort((a, b) => b.priorityScore - a.priorityScore);

                setReports([...fetchedReports]);
            } catch (error) {
                console.error("Error fetching reports:", error);
            }
        };

        fetchReports();

        const interval = setInterval(fetchReports, 5000); // auto refresh
        return () => clearInterval(interval);

    }, []);

    // ---------------- ESCALATION CHECK ----------------
    useEffect(() => {
        const checkEscalation = async () => {
            try {
                const res = await axios.get(`${BASE_URL}/reports`);

                const escalatedReports = res.data.reports.filter(
                    (r) => r.escalated === true
                );

                const escalatedIds = escalatedReports.map(r => r._id);

                if (seenEscalations.size === 0) {
                    setSeenEscalations(new Set(escalatedIds));
                    return;
                }

                const newOnes = escalatedIds.filter(
                    (id) => !seenEscalations.has(id)
                );

                if (newOnes.length > 0) {
                    alert(`🚨 ${newOnes.length} new escalated issue(s)!`);
                    setSeenEscalations(new Set([...seenEscalations, ...newOnes]));
                }

            } catch (err) {
                console.error("Error checking escalations:", err);
            }
        };

        checkEscalation();

        const interval = setInterval(checkEscalation, 5000);
        return () => clearInterval(interval);

    }, [seenEscalations]);

    // ---------------- STATUS UPDATE ----------------
    const handleStatusChange = async (e, reportId) => {
        const newStatus = e.target.value;
        try {
            await axios.put(`${BASE_URL}/update_status/${reportId}`, {
                status: newStatus
            });

            setReports((prevReports) =>
                prevReports.map((r) =>
                    r._id === reportId ? { ...r, status: newStatus } : r
                )
            );
        } catch (error) {
            console.error("Failed to update status:", error);
            alert("Status update failed.");
        }
    };

    // ---------------- LIMIT HANDLING ----------------
    const handleLimitChange = (reportId, value) => {
        setRowLimits((prev) => ({
            ...prev,
            [reportId]: value
        }));
    };

    const updateLimit = async (reportId) => {
        const value = rowLimits[reportId];

        if (!value) {
            alert("Enter value");
            return;
        }

        await axios.post(`${BASE_URL}/update_limit`, {
            report_id: reportId,
            days_limit: Number(value)
        });

        alert("Updated for this complaint!");
    };

    // ---------------- LOGOUT ----------------
    const handleLogout = () => {
        localStorage.removeItem("adminToken");
        navigate("/");
    };

    // ---------------- PRIORITY COLOR ----------------
    const getPriorityColor = (score) => {
        if (score === 30) return "red";
        if (score === 20) return "yellow";
        if (score === 10) return "orange";
        return "green";
    };

    // ---------------- UI ----------------
    return (
        <div className="admin-dashboard" style={{
            padding: "20px",
            background: "#f4f6fb",
            minHeight: "100vh"
        }}>

            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px"
            }}>
                <h2 style={{ margin: 0 }}>🛠 Admin Dashboard</h2>

                <div style={{ display: "flex", gap: "10px" }}>
                    <button
                        onClick={() => navigate("/super-admin")}
                        style={{
                            background: "#4caf50",
                            color: "white",
                            border: "none",
                            padding: "8px 14px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontWeight: "bold"
                        }}
                    >
                        🚨 Super Admin
                    </button>

                    <button
                        onClick={handleLogout}
                        style={{
                            background: "#f44336",
                            color: "white",
                            border: "none",
                            padding: "8px 14px",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontWeight: "bold"
                        }}
                    >
                        Logout
                    </button>
                </div>
            </div>

            <div className="reports-container">
                <h3>Uploaded Reports</h3>

                <table className="reports-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Image</th>
                            <th>Location</th>
                            <th>Depth</th>
                            <th>Priority Score</th>
                            <th>Status</th>
                            <th>Escalation</th>
                        </tr>
                    </thead>

                    <tbody>
                        {reports.length > 0 ? (
                            reports.map((report) => (
                                <tr
                                    key={report._id}
                                    style={{
                                        backgroundColor: report.status === "Escalated" ? "#ffcccc" : "white"
                                    }}
                                >
                                    <td>{report._id}</td>

                                    <td>
                                        <img
                                            src={
                                                report.detected_image
                                                    ? `${BASE_URL}/uploads/${report.detected_image}`
                                                    : "/placeholder.jpg"
                                            }
                                            alt="Detected"
                                            className="report-img"
                                            style={{
                                                border: report.status === "Escalated" ? "3px solid red" : "none"
                                            }}
                                            onError={(e) => {
                                                e.target.src = "/placeholder.jpg";
                                            }}
                                        />
                                    </td>

                                    <td>{report.location || "Unknown"}</td>

                                    <td>
                                        {report.depth_points?.length > 0
                                            ? report.depth_points[0]
                                            : "N/A"}
                                    </td>

                                    <td style={{
                                        backgroundColor: getPriorityColor(report.priorityScore),
                                        color: "black",
                                        fontWeight: "bold"
                                    }}>
                                        {report.priorityScore}
                                    </td>

                                    <td>
                                        <select
                                            value={report.status || "Pending"}
                                            onChange={(e) => handleStatusChange(e, report._id)}
                                        >
                                            <option value="Pending">Pending</option>
                                            <option value="InReview">InReview</option>
                                            <option value="WorkStarted">WorkStarted</option>
                                            <option value="InProgress">InProgress</option>
                                            <option value="Completed">Completed</option>
                                        </select>

                                        {report.status === "Escalated" && (
                                            <div style={{ color: "red", fontWeight: "bold" }}>
                                                🚨 This complaint has been escalated!
                                            </div>
                                        )}
                                    </td>

                                    <td>
                                        <div style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "8px"
                                        }}>
                                            <input
                                                type="number"
                                                placeholder="Days"
                                                value={rowLimits[report._id] || ""}
                                                onChange={(e) =>
                                                    handleLimitChange(report._id, e.target.value)
                                                }
                                            />

                                            <button
                                                onClick={() => updateLimit(report._id)}
                                                style={{
                                                    background: "#2196f3",
                                                    color: "white",
                                                    border: "none",
                                                    padding: "6px 10px",
                                                    borderRadius: "5px",
                                                    cursor: "pointer",
                                                    fontWeight: "bold"
                                                }}
                                            >
                                                Set
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="7">No reports available.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AdminDashboard;