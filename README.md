# Nexora AI Website

A modern, responsive website for Nexora AI - Realistic AI Chat Companions mobile application.

## Features

- 🚀 Modern, responsive design
- 📱 Mobile-optimized interface
- 🎨 Beautiful gradient animations
- 📄 Family Policy page
- 🗑️ Account deletion guide
- 📊 App-ads.txt for monetization

## Pages

- **Home** (`/`) - Main landing page with app features and download links
- **Family Policy** (`/family-policy`) - Google Play Families Policy compliance page
- **Delete Account Guide** (`/delete-account`) - Step-by-step account deletion instructions
- **App Ads** (`/app-ads.txt`) - Google AdMob configuration

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and visit `http://localhost:3000`

## Production Deployment

### Railway.com Deployment

1. Install Railway CLI:
   ```bash
   npm install -g @railway/cli
   ```

2. Login to Railway:
   ```bash
   railway login
   ```

3. Deploy to Railway:
   ```bash
   railway up
   ```

The app will be automatically deployed and you'll get a live URL.

### Manual Deployment

1. Install dependencies:
   ```bash
   npm install --production
   ```

2. Start the server:
   ```bash
   npm start
   ```

## Environment Variables

- `PORT` - Server port (default: 3000)

## Project Structure

```
nexora-web/
├── public/                 # Static HTML files
│   ├── index.html         # Main landing page
│   ├── nexora_family_policy.html
│   ├── delete_account_guide.html
│   └── app-ads.txt
├── server.js              # Express server
├── package.json           # Dependencies and scripts
├── railway.json          # Railway deployment config
└── README.md             # This file
```

## Technologies Used

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **HTML5** - Markup
- **CSS3** - Styling with modern features
- **Railway** - Cloud hosting platform

## License

MIT License - see LICENSE file for details.

## Support

For support, email support@nexoraai.com or visit our website.