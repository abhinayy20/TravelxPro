# TravelX Pro

Modern multi-page static travel website (HTML, CSS, JS).

Open `index.html` or run the Node server for the contact API.

Static-only (no API):
```bash
python -m http.server 8000
# open http://localhost:8000
```

Run Node server (recommended for contact form):

```bash
cd "C:\Users\ASUS\OneDrive\Desktop\TravelX-Pro"
npm install
npm start
# open http://localhost:3000
```

Project structure:
- pages/
- css/
- js/
- assets/images/

API:
- POST `/api/contact` — receives `{ name, email, message, package }` and saves to `data/submissions.json`.
