const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Route for the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Route for family policy
app.get('/family-policy', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'nexora_family_policy.html'));
});

// Route for delete account guide
app.get('/delete-account', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'delete_account_guide.html'));
});

// Route for app-ads.txt
app.get('/app-ads.txt', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'app-ads.txt'));
});

// Health check endpoint for Railway
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Start the server
app.listen(PORT, () => {
    console.log(`🚀 Nexora AI server is running on port ${PORT}`);
    console.log(`📱 Visit: http://localhost:${PORT}`);
    console.log(`📄 Family Policy: http://localhost:${PORT}/family-policy`);
    console.log(`🗑️ Delete Account Guide: http://localhost:${PORT}/delete-account`);
});
