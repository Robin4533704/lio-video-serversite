const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const axios = require("axios");
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;
const FIRMWARE_URL = process.env.FIRMWARE_URL || "http://localhost:8000";

// Global state
const cameraState = {
    isRecording: false,
    streamSource: '1x'
};

// Mock Database (In-memory)
const mockDatabase = {
    videoGroups: []
};

// Middleware
app.use(cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
}));
app.use(express.json());

// Serve static files
const UPLOADS_PATH = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_PATH)) {
    fs.mkdirSync(UPLOADS_PATH, { recursive: true });
}
app.use('/uploads', express.static(UPLOADS_PATH));

console.log("📦 Using Mock Database (MongoDB not required)");

// Firmware communication
const callFirmware = async (endpoint, data = {}) => {
    const url = `${FIRMWARE_URL}${endpoint}`;
    console.log(`[PROXY] Calling firmware: ${url}`);
    
    try {
        const response = await axios.post(url, data, {
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' }
        });
        return response.data;
    } catch (error) {
        console.error(`Firmware API Error: ${error.message}`);
        
        // Mock response if firmware is not running
        if (endpoint === '/api/record/start') {
            return { success: true, message: "Recording started (mock)" };
        } else if (endpoint === '/api/photo/snap') {
            return { success: true, message: "Photo captured (mock)" };
        } else if (endpoint === '/api/stream/set_source') {
            return { success: true, message: "Stream switched (mock)" };
        } else if (endpoint === '/api/record/stop') {
            return { success: true, message: "Recording stopped (mock)" };
        } else if (endpoint === '/api/system/reboot_wifi') {
            return { success: true, message: "WiFi rebooted (mock)" };
        }
        
        throw error;
    }
};

// API Routes
app.post("/api/stream/set_source", async (req, res) => {
    const { zoom } = req.body;
    
    if (!['1x', '3x', '5x'].includes(zoom)) {
        return res.status(400).json({ 
            success: false, 
            message: "Invalid zoom level." 
        });
    }
    
    try {
        const firmwareResponse = await callFirmware('/api/stream/set_source', { zoom });
        cameraState.streamSource = zoom;
        
        res.json({
            success: true,
            message: `Switched to ${zoom} zoom`,
            firmwareResponse
        });
    } catch (error) {
        cameraState.streamSource = zoom;
        res.json({
            success: true,
            message: `Switched to ${zoom} zoom (mock)`,
            firmwareResponse: { success: true, message: "Mock response" }
        });
    }
});

app.post("/api/record/start", async (req, res) => {
    if (cameraState.isRecording) {
        return res.status(409).json({ 
            success: false, 
            message: "Recording is already active." 
        });
    }
    
    try {
        const firmwareResponse = await callFirmware('/api/record/start');
        const timestamp = new Date().toISOString()
            .replace(/T/, '_')
            .replace(/:/g, '')
            .replace(/\..+/, '')
            .slice(0, 15);
        
        const filePaths = ['1x', '3x', '5x'].map(zoom => ({
            zoom,
            type: 'video',
            filePath: `VID_${timestamp}_${zoom}.mp4`
        }));

        const newGroup = {
            id: Date.now().toString(),
            timestamp,
            recordedAt: new Date(),
            files: filePaths
        };
        
        mockDatabase.videoGroups.push(newGroup);
        cameraState.isRecording = true;

        res.json({
            success: true,
            message: "Recording started",
            timestamp,
            firmwareResponse
        });
    } catch (error) {
        const timestamp = new Date().toISOString()
            .replace(/T/, '_')
            .replace(/:/g, '')
            .replace(/\..+/, '')
            .slice(0, 15);
        
        const filePaths = ['1x', '3x', '5x'].map(zoom => ({
            zoom,
            type: 'video',
            filePath: `VID_${timestamp}_${zoom}.mp4`
        }));

        const newGroup = {
            id: Date.now().toString(),
            timestamp,
            recordedAt: new Date(),
            files: filePaths
        };
        
        mockDatabase.videoGroups.push(newGroup);
        cameraState.isRecording = true;

        res.json({
            success: true,
            message: "Recording started (mock)",
            timestamp,
            firmwareResponse: { success: true, message: "Mock recording started" }
        });
    }
});

app.post("/api/record/stop", async (req, res) => {
    if (!cameraState.isRecording) {
        return res.status(409).json({ 
            success: false, 
            message: "No active recording to stop." 
        });
    }
    
    try {
        const firmwareResponse = await callFirmware('/api/record/stop');
        cameraState.isRecording = false;
        
        res.json({
            success: true,
            message: "Recording stopped",
            firmwareResponse
        });
    } catch (error) {
        cameraState.isRecording = false;
        res.json({
            success: true,
            message: "Recording stopped (mock)",
            firmwareResponse: { success: true, message: "Mock recording stopped" }
        });
    }
});

app.post("/api/photo/snap", async (req, res) => {
    try {
        const firmwareResponse = await callFirmware('/api/photo/snap');
        const timestamp = new Date().toISOString()
            .replace(/T/, '_')
            .replace(/:/g, '')
            .replace(/\..+/, '')
            .slice(0, 15);
        
        const filePaths = ['1x', '3x', '5x'].map(zoom => ({
            zoom,
            type: 'photo',
            filePath: `IMG_${timestamp}_${zoom}.jpg`
        }));

        const newGroup = {
            id: Date.now().toString(),
            timestamp,
            recordedAt: new Date(),
            files: filePaths
        };
        
        mockDatabase.videoGroups.push(newGroup);

        res.json({
            success: true,
            message: "Photos captured",
            timestamp,
            firmwareResponse
        });
    } catch (error) {
        const timestamp = new Date().toISOString()
            .replace(/T/, '_')
            .replace(/:/g, '')
            .replace(/\..+/, '')
            .slice(0, 15);
        
        const filePaths = ['1x', '3x', '5x'].map(zoom => ({
            zoom,
            type: 'photo',
            filePath: `IMG_${timestamp}_${zoom}.jpg`
        }));

        const newGroup = {
            id: Date.now().toString(),
            timestamp,
            recordedAt: new Date(),
            files: filePaths
        };
        
        mockDatabase.videoGroups.push(newGroup);

        res.json({
            success: true,
            message: "Photos captured (mock)",
            timestamp,
            firmwareResponse: { success: true, message: "Mock photo captured" }
        });
    }
});

app.post("/api/system/reboot_wifi", async (req, res) => {
    try {
        const firmwareResponse = await callFirmware('/api/system/reboot_wifi');
        
        res.json({
            success: true,
            message: "WiFi reboot initiated",
            firmwareResponse
        });
    } catch (error) {
        res.json({
            success: true,
            message: "WiFi reboot initiated (mock)",
            firmwareResponse: { success: true, message: "Mock WiFi reboot" }
        });
    }
});

app.get("/api/gallery/groups", async (req, res) => {
    try {
        const groups = [...mockDatabase.videoGroups].reverse(); // Newest first
        
        res.json({
            success: true,
            data: groups
        });
    } catch (error) {
        console.error("Gallery fetch error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch gallery data"
        });
    }
});

app.get("/api/status", (req, res) => {
    res.json({
        success: true,
        data: {
            cameraState,
            servers: {
                api: `http://localhost:${port}`,
                firmware: FIRMWARE_URL,
                database: "mock (in-memory)"
            },
            statistics: {
                totalGroups: mockDatabase.videoGroups.length,
                isRecording: cameraState.isRecording,
                currentZoom: cameraState.streamSource
            }
        }
    });
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        timestamp: new Date().toISOString(),
        services: {
            api: "running",
            firmware: FIRMWARE_URL,
            database: "mock"
        }
    });
});

app.listen(port, () => {
    console.log(`✅ API Server running on port ${port} (Mock Database)`);
    console.log(`🔗 Firmware URL: ${FIRMWARE_URL}`);
    console.log(`📁 Uploads folder: ${UPLOADS_PATH}`);
    console.log(`📊 Using Mock Database (No MongoDB required)`);
    console.log(`🌐 Health check: http://localhost:${port}/health`);
    console.log(`📱 Status: http://localhost:${port}/api/status`);
});