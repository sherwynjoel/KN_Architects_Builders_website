<?php
/**
 * KN Architects - Live Editor Backend
 * This script handles saving updated content and image uploads.
 */

header('Content-Type: application/json');

// Path to the content JSON
$contentFile = '../../src/data/content.json';

// Simple authentication (optional, you can add a password check here)
// For now, it's open for development.

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';

    if ($action === 'save_text') {
        $data = json_decode($_POST['data'], true);
        if ($data) {
            file_put_contents($contentFile, json_encode($data, JSON_PRETTY_PRINT));
            echo json_encode(['status' => 'success', 'message' => 'Content saved successfully']);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Invalid data']);
        }
    } 
    elseif ($action === 'upload_image') {
        if (isset($_FILES['image'])) {
            $uploadDir = '../uploads/';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
            
            $fileName = time() . '_' . basename($_FILES['image']['name']);
            $targetFile = $uploadDir . $fileName;
            
            if (move_uploaded_file($_FILES['image']['tmp_path'], $targetFile)) {
                $url = '/uploads/' . $fileName;
                echo json_encode(['status' => 'success', 'url' => $url]);
            } else {
                echo json_encode(['status' => 'error', 'message' => 'Upload failed']);
            }
        }
    }
    exit;
}

echo json_encode(['status' => 'error', 'message' => 'Invalid request']);
