#!/usr/bin/env python3
import argparse
import json
from pathlib import Path

import cv2
import mediapipe as mp


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--frames-dir", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--fps", required=True, type=float)
    return parser.parse_args()


def main():
    args = parse_args()
    frames_dir = Path(args.frames_dir)
    output_path = Path(args.output)
    frame_paths = sorted(frames_dir.glob("*.png"))

    pose = mp.solutions.pose.Pose(
        static_image_mode=True,
        model_complexity=1,
        enable_segmentation=False,
        min_detection_confidence=0.5,
    )

    frames = []

    for index, frame_path in enumerate(frame_paths):
        image = cv2.imread(str(frame_path))
        if image is None:
            continue

        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        result = pose.process(rgb_image)
        landmarks = result.pose_landmarks.landmark if result.pose_landmarks else []

        frames.append(
            {
                "timestampMs": int((index / max(args.fps, 1.0)) * 1000),
                "keypoints": [
                    {
                        "x": landmark.x,
                        "y": landmark.y,
                        "z": landmark.z,
                        "visibility": landmark.visibility,
                    }
                    for landmark in landmarks
                ],
            }
        )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps({"fps": args.fps, "frames": frames}, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
