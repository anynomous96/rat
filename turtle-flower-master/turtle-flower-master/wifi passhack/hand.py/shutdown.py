import cv2
import mediapipe as mp
import os

mp_hands = mp.solutions.hands
hands = mp_hands.Hands()
mp_drawing = mp.solutions.drawing_utils

def shutdown_system():
    print("System shutting down...")
    os.system("shutdown /s /t 1") 

def detect_middle_finger(landmarks):
    if landmarks:
        wrist = landmarks[0]
        middle_finger_tip = landmarks[12]

        if middle_finger_tip.y < wrist.y:
            return True
    return False
cap = cv2.VideoCapture(1)

while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break

    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    result = hands.process(frame_rgb)

    if result.multi_hand_landmarks:
        for hand_landmarks in result.multi_hand_landmarks:
            mp_drawing.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)

            if detect_middle_finger(hand_landmarks.landmark):
                shutdown_system()
                break

    cv2.imshow('Hand Detection', frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
