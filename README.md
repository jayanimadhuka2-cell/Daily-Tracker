# DailyFlow AI - Smart Daily Finance, Task & Routine Tracker

A modern, mobile-responsive personal productivity and finance dashboard web application. Track daily income and expenses with interactive category pie charts, manage time-scheduled tasks with live audio reminders, and get personalized daily routines or study help from the built-in **Google Gemini AI Assistant**.

## ✨ Key Features

- **📊 Financial Summary & Pie Chart Analytics:**
  - Real-time calculation of Today's **Income**, **Expenses**, and **Net Balance** in Sri Lankan Rupees (`Rs.`).
  - Interactive **Pie Chart** with a 3-way view switcher: **Overall (All)**, **Expenses Breakdown**, and **Income Breakdown** with percentage tooltips.
- **✅ At-a-Glance Daily Task Manager:**
  - Quick-add task bar with priority levels (`High`, `Medium`, `Low`) and target time slots.
  - Auto-sorting list (pending tasks stay on top, completed tasks move down) with a live completion progress bar.
- **🔔 Real-Time Task Reminders & Sound Alerts:**
  - Built-in Web Audio API chime and browser push notifications when a scheduled task's time arrives, complete with an interactive quick-dismiss/done popup.
- **✨ Built-in AI Coach & Routine Planner (Gemini API):**
  - Context-aware AI assistant that reads your current tasks and finances to generate custom **Time-Blocked Daily Routines**, money-saving tips, and answers to any study or general knowledge questions.
  - Client-side API key storage (`localStorage`) so your key stays private in your browser.
- **🌓 Light & Dark Mode + Mobile Responsive:**
  - Seamless Light/Dark theme switcher and mobile-first layout ready to be installed via **"Add to Home Screen"**.

## 🛠️ Technologies Used

- **HTML5 & JavaScript (ES6+)**
- **Tailwind CSS** (CDN with class-based Dark Mode)
- **Chart.js** (Interactive Pie Charts)
- **Lucide Icons**
- **Google Gemini API** (`gemini-3.5-flash-lite`)
- **Web Audio API & Browser Notifications API**

## 🚀 How to Use

1. **Live Web App:** Open the hosted GitHub Pages link on your desktop or mobile browser.
2. **Enable Reminders:** Click the **🔔 Alerts** button in the top navbar and allow browser notifications to receive audio and popup alerts at scheduled task times.
3. **Setup AI Assistant:** Click **🔑 AI Key** (or **✨ AI Assistant** at the bottom right), paste your free API key from [Google AI Studio](https://aistudio.google.com/apikey), and save.

## 📁 Project Structure

```text
daily-tracker/
├── index.html      # Complete single-file app (UI, Tailwind config, Chart.js & Gemini AI logic)
├── style.css       # Custom font and scrollbar styling
├── script.js       # Modular JS backup
└── README.md       # Project documentation
