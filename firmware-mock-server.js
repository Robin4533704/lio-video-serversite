const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8000; // Mock server runs on 8000

app.use(cors());
app.use(express.json());

// Uploads folder তৈরি করুন
const UPLOAD_FOLDER = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_FOLDER)) {
    // Recursive: true ensures parent directories are also created if needed
    fs.mkdirSync(UPLOAD_FOLDER, { recursive: true });
}

// Mock state
const cameraState = {
    isRecording: false,
    streamSource: '1x'
};

// --- Mock Utility Functions ---

const startRecording = () => {
    // Consistent timestamp generation (YYYYMMDD_HHMMSS)
    const timestamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '').replace(/\..+/, '').slice(0, 15);
    
    // Create mock files
    ['1x', '3x', '5x'].forEach(zoom => {
        const filename = `VID_${timestamp}_${zoom}.mp4`;
        const filepath = path.join(UPLOAD_FOLDER, filename);
        
        // Create dummy file (1MB for video mock)
        fs.writeFileSync(filepath, Buffer.alloc(1024 * 1024)); 
        console.log(`[MOCK] Created: ${filename}`);
    });
    
    cameraState.isRecording = true;
    return timestamp;
};

const takePhoto = () => {
    // Consistent timestamp generation (YYYYMMDD_HHMMSS)
    const timestamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '').replace(/\..+/, '').slice(0, 15);
    
    // Create mock photo files
    ['1x', '3x', '5x'].forEach(zoom => {
        const filename = `IMG_${timestamp}_${zoom}.jpg`;
        const filepath = path.join(UPLOAD_FOLDER, filename);
        
        // Create dummy file (512KB for photo mock)
        fs.writeFileSync(filepath, Buffer.alloc(512 * 1024)); 
        console.log(`[MOCK] Created: ${filename}`);
    });
    
    return timestamp;
};

// --- API Routes (Mimicking RPi Firmware) ---

app.post('/api/stream/set_source', (req, res) => {
    const { zoom } = req.body;
    
    if (!['1x', '3x', '5x'].includes(zoom)) {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid zoom level' 
        });
    }
    
    cameraState.streamSource = zoom;
    console.log(`[MOCK] Stream source switched to: ${zoom}`);
    
    // Mocking the RPi response with a stream URL/port
    const STREAM_PORTS = {'1x': 5000, '3x': 5001, '5x': 5002};
    const RPi_IP = "192.168.4.1"; // Default RPi AP IP
    
    res.json({
        success: true,
        message: `Switched to ${zoom} zoom`,
        stream_url: `tcp://${RPi_IP}:${STREAM_PORTS[zoom]}`,
        active_stream_port: STREAM_PORTS[zoom]
    });
});

app.post('/api/record/start', (req, res) => {
    if (cameraState.isRecording) {
        return res.status(409).json({
            success: false,
            message: 'Already recording'
        });
    }
    
    const timestamp = startRecording();
    
    res.json({
        success: true,
        message: 'Recording started',
        timestamp
    });
});

app.post('/api/record/stop', (req, res) => {
    if (!cameraState.isRecording) {
        return res.status(409).json({
            success: false,
            message: 'Not recording'
        });
    }
    
    cameraState.isRecording = false;
    
    res.json({
        success: true,
        message: 'Recording stopped'
    });
});

app.post('/api/photo/snap', (req, res) => {
    const timestamp = takePhoto();
    
    res.json({
        success: true,
        message: 'Photos captured',
        timestamp
    });
});

app.post('/api/system/reboot_wifi', (req, res) => {
    console.log('[MOCK] WiFi reboot requested');
    
    res.json({
        success: true,
        message: 'WiFi reboot initiated'
    });
});

app.get('/api/files/list', (req, res) => {
    // This endpoint is primarily for RPi debugging/direct file access, 
    // though the main Node.js server uses MongoDB. 
    // Keeping this mock for completeness.
    try {
        const files = fs.readdirSync(UPLOAD_FOLDER);
        
        const fileList = files.filter(filename => filename.match(/\.(mp4|jpg)$/i)).map(filename => {
            const filePath = path.join(UPLOAD_FOLDER, filename);
            const stat = fs.statSync(filePath);
            
            return {
                name: filename,
                path: `/uploads/${filename}`,
                size: stat.size,
                modified: stat.mtimeMs,
                type: filename.endsWith('.mp4') ? 'video' : 'photo'
            };
        });
        
        res.json({
            success: true,
            files: fileList
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error reading mock files',
            error: error.message
        });
    }
});

// Serve files from uploads directory (for testing file access)
app.use('/uploads', express.static(UPLOAD_FOLDER));

app.get('/', (req, res) => {
    res.json({
        message: '✅ Mock Firmware Server (Node.js) is active.',
        info: 'Running on port 8000. Mocks the RPi libcamera API for local testing.',
    });
});

app.listen(PORT, () => {
    console.log(`✅ Mock Firmware Server running on port ${PORT}`);
    console.log(`📁 Upload folder: ${UPLOAD_FOLDER}`);
});