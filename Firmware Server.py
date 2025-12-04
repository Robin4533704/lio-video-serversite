
import subprocess
import os
from datetime import datetime

class RecordingManager:
    def __init__(self):
        self.recording_processes = []
        self.is_recording = False
        
    def start_recording(self):
        """4K 30fps recording শুরু করুন তিনটি ক্যামেরা থেকে"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # প্রতিটি ক্যামেরার জন্য আলাদা GStreamer pipeline
        for i, zoom in enumerate(['1x', '3x', '5x']):
            filename = f"/mnt/tfcard/VID_{timestamp}_{zoom}.mp4"
            
            # Raspberry Pi-specific H.265 hardware encoding pipeline
            pipeline = (
                f"libcamera-vid --camera {i} "
                f"--width 3840 --height 2160 --framerate 30 "
                f"--codec h264 "
                f"--inline "
                f"-o {filename}"
            )
            
            # Alternative: GStreamer pipeline (যদি libcamera-vid কাজ না করে)
            gstreamer_pipeline = (
                f"gst-launch-1.0 v4l2src device=/dev/video{i} ! "
                f"video/x-raw,width=3840,height=2160,framerate=30/1 ! "
                f"videoconvert ! "
                f"omxh265enc ! "
                f"h265parse ! "
                f"mp4mux ! "
                f"filesink location={filename}"
            )
            
            print(f"Starting recording: {filename}")
            process = subprocess.Popen(pipeline, shell=True)
            self.recording_processes.append(process)
        
        self.is_recording = True
        return timestamp
        
    def stop_recording(self):
        """সকল রেকর্ডিং বন্ধ করুন"""
        for process in self.recording_processes:
            process.terminate()
            process.wait()
        
        self.recording_processes = []
        self.is_recording = False
        return True