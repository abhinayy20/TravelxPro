const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const cors = require('cors');

let nodemailer;
let transporter = null;
try {
  nodemailer = require('nodemailer');
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    // verify transporter
    transporter.verify().then(() => console.log('Mailer ready')).catch(err => console.warn('Mailer verify failed:', err.message));
  }
} catch (err) {
  console.warn('nodemailer not available or not configured:', err && err.message);
}

const app = express();
const PORT = process.env.PORT || 3000;
const dataDir = path.join(__dirname, 'data');
const submissionsFile = path.join(dataDir, 'submissions.json');
const bookingsFile = path.join(dataDir, 'bookings.json');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from project root
app.use(express.static(path.join(__dirname)));

// Contact API — saves submission and optionally sends an email notification
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, message, package: pkg } = req.body || {};
    const entry = {
      id: Date.now(),
      name: name || '',
      email: email || '',
      message: message || '',
      package: pkg || null,
      timestamp: new Date().toISOString()
    };

    await fs.mkdir(dataDir, { recursive: true });
    let arr = [];
    try {
      const existing = await fs.readFile(submissionsFile, 'utf8');
      arr = JSON.parse(existing);
    } catch (e) {
      arr = [];
    }
    arr.push(entry);
    await fs.writeFile(submissionsFile, JSON.stringify(arr, null, 2));

    let emailSent = false;
    if (transporter) {
      const notifyTo = process.env.CONTACT_NOTIFY_EMAIL || process.env.SMTP_USER;
      if (notifyTo) {
        const mail = {
          from: process.env.SMTP_FROM || process.env.SMTP_USER || `no-reply@travelx.pro`,
          to: notifyTo,
          subject: `TravelX Pro: New contact from ${entry.name || 'Website'}`,
          text: `Name: ${entry.name}\nEmail: ${entry.email}\nPackage: ${entry.package}\n\nMessage:\n${entry.message}`
        };
        try {
          const info = await transporter.sendMail(mail);
          console.log('Notification email sent:', info && info.messageId);
          emailSent = true;
        } catch (err) {
          console.error('Failed to send notification email:', err && err.message);
        }
      }
    }

    return res.json({ ok: true, id: entry.id, emailSent });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// Booking API — save booking and optionally notify
app.post('/api/book', async (req, res) => {
  try {
    const payload = req.body || {};
    const entry = Object.assign({}, payload, { id: Date.now(), timestamp: new Date().toISOString() });

    await fs.mkdir(dataDir, { recursive: true });
    let arr = [];
    try {
      const existing = await fs.readFile(bookingsFile, 'utf8');
      arr = JSON.parse(existing);
    } catch (e) {
      arr = [];
    }
    arr.push(entry);
    await fs.writeFile(bookingsFile, JSON.stringify(arr, null, 2));

    // optional email notification for bookings
    let emailSent = false;
    if (transporter) {
      const notifyTo = process.env.CONTACT_NOTIFY_EMAIL || process.env.SMTP_USER;
      if (notifyTo) {
        const mail = {
          from: process.env.SMTP_FROM || process.env.SMTP_USER || `no-reply@travelx.pro`,
          to: notifyTo,
          subject: `TravelX Pro: New booking from ${entry.name || 'Website'}`,
          text: `Name: ${entry.name || ''}\nEmail: ${entry.email || ''}\nPhone: ${entry.phone || ''}\nPackage: ${entry.package || entry.packageId || ''}\nDate: ${entry.date || ''}\nNotes:\n${entry.notes || ''}`
        };
        try {
          const info = await transporter.sendMail(mail);
          console.log('Booking notification sent:', info && info.messageId);
          emailSent = true;
        } catch (err) {
          console.error('Failed to send booking email:', err && err.message);
        }
      }
    }

    return res.json({ ok: true, id: entry.id, emailSent });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.listen(PORT, () => console.log(`Server running: http://localhost:${PORT}`));
