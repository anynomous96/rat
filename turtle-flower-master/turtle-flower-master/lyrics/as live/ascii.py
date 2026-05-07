import cv2
import os

# ASCII characters (darkest → lightest)
ASCII_CHARS = "@%#*+=-:. "

def get_ascii_char(gray_value):
    """Convert a grayscale pixel to an ASCII char"""
    scale = len(ASCII_CHARS)
    return ASCII_CHARS[int(gray_value / 255 * (scale - 1))]

def frame_to_ascii(frame, width=120):
    """Convert a video frame to ASCII"""
    height, original_width = frame.shape[:2]
    aspect_ratio = height / float(original_width)
    new_height = int(aspect_ratio * width * 0.55)
    resized_frame = cv2.resize(frame, (width, new_height))
    gray = cv2.cvtColor(resized_frame, cv2.COLOR_BGR2GRAY)

    ascii_image = ""
    for y in range(0, gray.shape[0], 2):
        for x in range(gray.shape[1]):
            pixel = gray[y, x]
            ascii_image += get_ascii_char(pixel)
        ascii_image += "\n"
    return ascii_image

def play_ascii_video(video_path):
    """Play a video as ASCII art in the terminal"""
    if not os.path.exists(video_path):
        print("❌ Video file not found:", video_path)
        return

    cap = cv2.VideoCapture(video_path)

    if not cap.isOpened():
        print("⚠️ Error opening video file.")
        return

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            ascii_frame = frame_to_ascii(frame)
            os.system('cls' if os.name == 'nt' else 'clear')
            print(ascii_frame)

            # Control playback speed (smaller = faster)
            cv2.waitKey(30)
    except KeyboardInterrupt:
        print("⏹️ Playback stopped.")
    finally:
        cap.release()

# 🔥 Direct video file path here (no terminal input needed)
VIDEO_FILE = "sample.mp4"

if __name__ == "__main__":
    play_ascii_video(VIDEO_FILE)
