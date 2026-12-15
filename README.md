# ⚡ MarkBase

**The zero-setup, pure Markdown, cloud-synced knowledge vault.**

MarkBase is built for developers, researchers, and indie hackers who want the portability and ownership of local `.md` files (like Obsidian) combined with the frictionless, zero-setup cloud sync of modern web apps. No proprietary databases. No heavy build steps. Just pure text, synced securely.

## 🚀 Features
- **Pure Markdown**: Notes are stored as raw text. No proprietary lock-in.
- **Rich Live Preview**: Real-time rendering with full **LaTeX** (KaTeX) and **Code Block Syntax Highlighting** (Highlight.js).
- **Zero-Setup Cloud Sync**: Powered by Supabase. Sign up, and your vault is instantly available on any device (mobile, tablet, desktop).
- **Folder-Based Organization**: Structure your knowledge with ordered/unordered directories, just like a local file system.
- **Mobile-First Architecture**: Built to run blazing fast on low-end devices (tested on $150 Android phones via Termux).

## 🛠️ Tech Stack
- **Frontend**: Vanilla HTML/CSS/JS (Zero build steps, maximum performance)
- **Editor/Renderer**: `markdown-it`, `KaTeX`, `Highlight.js`
- **Backend & Sync**: Supabase (PostgreSQL, Auth, Realtime)

## 🏁 Getting Started
1. Clone the repository:
```bash
   git clone https://github.com/harun-manikandan/MarkBase.git
   cd MarkBase
```
2. Start a local server:
```bash
   python -m http.server 8000
```
3. Open your browser to `http://localhost:8000`

## 📜 License & Copyright
**ALL RIGHTS RESERVED © HYNAWEB**  
This project is proprietary software developed by HYNAWEB. Unauthorized copying, distribution, or modification of this codebase is strictly prohibited.

---
*Built in 72 hours by a solo founder. Learn through mistakes. Build in public.*
