# 🎨 Pranjal Kumar's 3D Anime Portfolio

A cutting-edge, interactive 3D portfolio website built with Three.js r158, featuring cel-shaded anime aesthetics, scroll-based navigation, and dynamic content zones.

## 📋 Files Included

```
├── index.html        # Main HTML with import map for Three.js CDN
├── styles.css        # Anime aesthetic styling with animations
├── script.js         # Complete Three.js scene logic (ES6 modules)
├── config.json       # Dynamic content configuration
└── README.md         # This file
```

## 🚀 Quick Start

### Option 1: Local Development (Recommended)
```bash
# Start a local server in the directory containing these files
python -m http.server 8000
# Then open: http://localhost:8000
```

### Option 2: Direct File Opening
- Simply open `index.html` in a modern browser
- Note: Some browsers may restrict loading due to CORS; local server is recommended

### Option 3: Deploy to Web
1. Upload all 4 files to your web hosting
2. Access via your domain

## ✨ Features

### 🎬 Visual Elements
- **Anime/Cel-Shaded Style**: MeshToonMaterial with 3-step gradients
- **Black Outlines**: All objects use inverted hull technique for anime look
- **Purple-Blue Sky Gradient**: Dynamic background (#0f0c29 → #302b63 → #24243e)
- **Bloom Post-Processing**: Enhanced glow effects for magic particles
- **Fog Effects**: FogExp2 for depth perception

### 🛣️ Curved Path World
- **Dynamic Path**: Sinusoidal curve (300 units) following: `Math.sin(z*0.05)*12 + Math.sin(z*0.02)*5`
- **Deformed Terrain**: Ground follows the curved path
- **Scroll-Based Movement**: No keyboard controls—pure scroll interaction

### 👨‍💻 Character System
- **Highly Visible Protagonist**: 1.5x scale character
  - Bright coral suit (#ff7675)
  - Yellow backpack (#fdcb6e)
  - Light skin tone (#ffdcb6)
  - Dark pants (#2d3436)
- **Walking Animation**: Smooth animation cycle
- **Smart Rotation**: Character always faces direction of travel
- **Spin Descent**: Initial spinning animation on load

### 🗺️ 7 Themed Zones

| Zone | Range | Theme | Features |
|------|-------|-------|----------|
| 0 | 0→-25 | Intro | Platform, cyan ring, wave animations |
| 1 | -25→-65 | About | 12 trees, 25 green orbs, nature theme |
| 2 | -65→-115 | Experience | 20 grey buildings (1.5x scale) with windows |
| 3 | -115→-175 | Projects | Cyan holographic floor, 6 tech pillars |
| 4 | -175→-225 | Skills | Magenta wireframe core, 10 orbiting orbs |
| 5 | -225→-265 | Education | Gold monument with 4 columns |
| 6 | -265→-300 | Contact | Blue portal with swirling particles |

### 🎆 Particle Systems
- **1000 Dust Particles**: Falling atmosphere
- **600 Cyan Streamers**: Elegant falling effects
- **2000 Stars**: Distant background stars
- **Portal Particles**: Animated in contact zone

### 🎮 Interactive UI
- **Loading Screen**: Animated loader with progress bar
- **Cinematic Intro**: Fade-in welcome message
- **Scroll Hint**: Indicates scroll-to-explore mechanic
- **Progress Bar**: 7 dots representing zones (right side)
- **Zone Indicator**: Current zone name & progress (top left)
- **Content Panels**: Context-aware information for each zone
- **Status Bar**: Real-time navigation feedback

### 📱 Responsive Design
- Works on desktop, tablet, and mobile
- Mouse drag for camera rotation
- Touch-friendly scroll navigation
- Adaptive UI for small screens

## ⚙️ Configuration

Edit `config.json` to customize content:

```json
{
  "personal": {
    "name": "Your Name",
    "title": "Your Title",
    "avatar": "👨‍💻",
    "bio": ["Bio line 1", "Bio line 2"],
    "stats": [{"label": "Projects", "value": "10+"}]
  },
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "period": "Month Year - Present",
      "description": "Job description",
      "icon": "🚀"
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "description": "Description",
      "emoji": "🚀",
      "tags": ["Tag1", "Tag2"],
      "gradient": "#ff6b6b,#ee5a6f"
    }
  ],
  "skills": [
    {
      "category": "Frontend",
      "items": [
        {"name": "React", "level": 85}
      ]
    }
  ],
  "education": [
    {
      "degree": "B.Tech",
      "institution": "University Name",
      "period": "2024-2027",
      "description": "Description",
      "icon": "🎓"
    }
  ],
  "certifications": [
    {"name": "Cert Name", "issuer": "Issuer", "icon": "📜"}
  ],
  "contact": {
    "greeting": "Let's Connect!",
    "message": "Message",
    "links": [
      {"icon": "📧", "text": "Email", "url": "mailto:..."}
    ]
  }
}
```

## 🎨 Customization

### Colors
Edit CSS variables in `styles.css`:
```css
:root {
    --primary-purple: #0f0c29;
    --secondary-purple: #302b63;
    --accent-cyan: #00d4ff;
    --accent-magenta: #ff00ff;
    --coral: #ff7675;
    --yellow: #fdcb6e;
    --gold: #f9ca24;
}
```

### Fonts
Default fonts: Audiowide (display), Space Mono (mono), Orbitron (tech)
Change in `styles.css` @import and CSS variables

### Animation Speed
Adjust in `script.js`:
- `scrollProgress += (targetScroll - scrollProgress) * 0.05` - Camera smoothing
- `child.userData.orbitAngle += 0.01` - Orbit speed
- `child.userData.wavePhase += 0.02` - Wave animation speed

### Character Scale
In `createCharacter()`:
```javascript
characterGroup.scale.multiplyScalar(1.5); // Change to 2.0 for larger
```

### Path Curvature
Modify `getPathX(z)`:
```javascript
function getPathX(z) {
    return Math.sin(z*0.05)*12 + Math.sin(z*0.02)*5; // Adjust multipliers
}
```

## 🔧 Technical Details

### Three.js Version
- **Version**: r158 (from CDN)
- **Path**: https://cdnjs.cloudflare.com/ajax/libs/three.js/r158/
- **Modules**: ES6 with import map

### Rendering Pipeline
1. Scene with FogExp2
2. RenderPass for base scene
3. UnrealBloomPass for glow effects
4. EffectComposer for post-processing

### Material System
- **MeshToonMaterial**: Anime/cel-shading effect
- **Custom Gradient Maps**: 3-step color gradients
- **Outline Technique**: Inverted hull method for black edges

### Performance
- Smooth 60 FPS on modern devices
- Optimized particle systems
- Efficient mesh reuse and instancing

## 🎮 Controls

| Input | Action |
|-------|--------|
| **Scroll/Wheel** | Move through zones |
| **Touch Drag** | Move through zones (mobile) |
| **Mouse Move** | Rotate camera around character |
| **Click Content Panel** | Close information panel |
| **Progress Dots** | Jump to specific zone |

## 🌐 Browser Support

- ✅ Chrome/Edge 90+
- ✅ Firefox 88+
- ✅ Safari 15+
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## 📊 Performance Tips

1. **For Low-End Devices**:
   - Reduce particle count in `createParticleSystems()`
   - Lower bloom pass strength
   - Reduce draw distance in fog

2. **For High-End Devices**:
   - Increase particle counts
   - Add more detailed models
   - Increase bloom radius

## 🐛 Troubleshooting

### Content doesn't load
- Check `config.json` is in same directory as `index.html`
- Use local server (not file://)
- Check browser console for errors

### Black screen
- Wait for loading screen (3 seconds)
- Check WebGL support in browser
- Clear browser cache

### Choppy animation
- Close other browser tabs
- Reduce particle count
- Update graphics drivers

### Images not showing
- Ensure config.json has correct paths
- For external URLs, check CORS headers

## 📝 Pranjal's Data

The portfolio is pre-filled with your actual data extracted from your LinkedIn profile:

- **Name**: Pranjal Kumar
- **Title**: Frontend Developer | Campus Ambassador | Java Developer
- **Experience**: 4 positions including Unstop & Google Cloud
- **Projects**: 6 projects including Cold Storage & Fake News Detection
- **Skills**: Frontend, Backend, Emerging Tech, Specializations
- **Education**: B.Tech (GL Bajaj) & Diploma (Govt. Polytechnic Lucknow)
- **Certifications**: 7 certifications from Google, Cisco, LinkedIn, etc.
- **Contact**: Email, LinkedIn, GitHub

## 🚀 Deployment

### Vercel (Recommended)
```bash
vercel deploy
```

### GitHub Pages
1. Create repo `username.github.io`
2. Push files to `main` branch
3. Access at `https://username.github.io`

### Netlify
1. Connect GitHub repo
2. Set build command: `none`
3. Set publish directory: `.`

## 📄 License

This portfolio is yours to customize and share. Feel free to modify and use it as your own!

## ✉️ Contact

- **Email**: kumargpla343@gmail.com
- **LinkedIn**: https://www.linkedin.com/in/thepranjalkumar
- **GitHub**: https://github.com/pranjalkumar

---

**Created with ❤️ using Three.js, ES6, and anime magic** ✨
