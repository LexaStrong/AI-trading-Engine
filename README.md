# NOVA - AI Vision Trading Engine & Toolset

NOVA is a high-end, locally-hosted Python Flask web application integrating complex statistical progression modules and Google Gemini's advanced algorithmic Vision AI for automated chart analysis.

## Features

- **🖼️ AI Vision Scanner Architecture:** Upload any chart snapshot. The backend intercepts the raw base64 data, feeds it directly into Gemini 1.5 Pro, and extracts a rigorous mathematical reading on topography, S/R zones, and market verdicts (Buy/Sell/Wait).
- **🧮 Pure Math Regression Engine:** By pasting sequential historical data arrays, NOVA calculates exact trajectory slopes and statistical variance vectors ($R^2$ values), filtering out 'noise' channels analytically.
- **📚 Predictive Trading Toolkit:** Includes intuitive platform guides (MT4, Binance, Exness, TradingView), support & resistance primers, and risk-management calculating scripts.
- **🗃️ Persistent Memory Ledgers:** Retains your analytical footprints logically through a timestamped `history.json` server-side DB, while safely scrubbing temporary graphical buffers.

## Prerequisites
- Python 3.8+
- [Google Gemini API Key](https://aistudio.google.com/)

## Installation & Execution

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd "Prediction app"
   ```

2. **Initialize python virtual environment:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows use `venv\Scripts\activate`
   ```

3. **Install application dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Launch the server securely:**
   ```bash
   python app.py
   ```

5. Access the full application at **http://127.0.0.1:5000** in your browser.

## Tech Stack
- **Backend:** Python + Flask
- **AI Integration:** Google GenerativeAI (`gemini-1.5-pro-latest`)
- **Frontend Architecture:** De-coupled HTML/JS/CSS structure, Vanilla JS asynchronous bindings.
- **Database:** Local JSON File I/O structure.

## Disclaimer
> **⚠️ For educational use only.** Financial markets contain extreme systemic risk. This algorithmic interface provides deterministic suggestions based on historical bounds and generalized topographical heuristics. Do not risk capital you cannot afford to lose. Past trajectory is not an explicit promise of future momentum.
