# 📊 AI Dashboard Studio

[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF.svg?style=flat&logo=vite)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.x-61DAFB.svg?style=flat&logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.x-38B2AC.svg?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E.svg?style=flat&logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI_Engine-8E75C2.svg?style=flat&logo=google-gemini)](https://deepmind.google/technologies/gemini/)

An elegant, premium AI-powered data analytics dashboard that enables users to upload a CSV file, ask questions in plain English, and instantly generate interactive charts, corresponding SQL statements, and natural language insights. 

It is designed with modern glassmorphic aesthetics, fluid micro-animations, and a highly resilient dual-layer fallback mechanism (Supabase Edge Function ↔ Client-side Gemini ↔ Local Mock Engine).
---

## 🌟 Project Overview

AI Dashboard Studio bridges the gap between raw data and visual analysis. By dragging and dropping a simple CSV file, users can directly converse with their data. Powered by **Google Gemini**, the application translates natural language questions into structured visual data layouts, drafts mock SQL queries representing the transaction, and delivers concise summaries of key findings.

---

## 🛠️ Features

* **📁 Multi-Method CSV Upload**: Drag-and-drop or select any `.csv` file. Parsed immediately in the browser using PapaParse with dynamic type casting.
* **💬 Natural Language Interface**: Chatbox supporting conversational data queries ("What are our top 5 products by margin?").
* **📊 Auto-Generated Interactive Charts**: Dynamically renders Recharts components (Bar, Line, Area, Pie) with curated color palettes, hover tooltips, and legends.
* **🧠 SQL Code Generation**: Visualizes the underlying SQL `SELECT` queries that represent the analytical request.
* **✨ AI Insights Sparkler**: Renders 1-2 sentence insights summarizing key observations about the generated chart data.
* **🖼️ High-Fidelity Image Export**: Downloads any chart card (including titles, insights, and visualizations) as a dark-theme PNG using `html2canvas`.
* **🔄 State-Machine Loading Overlay**: Animated multi-step progress bar (Analyzing dataset ➔ Generating SQL query ➔ Building dashboard).
* **📚 Workspace Side History**: Side panel capturing the last 20 queries, enabling quick query re-selection.
* **💡 Click-to-Fill Quick Prompts**: Built-in sample prompts for instant exploration.
* **🛡️ Triple-Layer API Resilience**: Bypasses network errors, API limits, or configuration issues through a cascading fallback pipeline:
  1. *Supabase Serverless Edge Function (Deno)*
  2. *Direct Browser-to-Gemini API Call*
  3. *Client-side Local Mock Analyzer*

---


## 💻 Tech Stack

* **Frontend**: React 18 (Hooks, Suspense), Vite, TypeScript 5
* **AI Engine**: Google Gemini API (`gemini-2.0-flash` model)
* **Backend / Database**: Supabase Serverless Platform, Supabase Edge Functions (Deno Runtime)
* **Charts**: Recharts
* **State Management**: Zustand
* **CSV Parsing**: PapaParse (dynamic typing, empty line skipping)
* **Export Utilities**: html2canvas (captures component canvas trees)
* **Styling**: Tailwind CSS 3, Radix UI (shadcn), Lucide icons, Framer Motion (animations)
* **Testing Tools**: Vitest (unit tests), Playwright (E2E testing)

---

## 📐 Project Architecture

```mermaid
graph TD
    User([User]) -->|1. Uploads CSV| FileUpload[FileUpload Component]
    FileUpload -->|2. PapaParse parses data| Zustand[Zustand Global Store]
    User -->|3. Submits Prompt| ChatInput[ChatInput Component]
    ChatInput -->|4. Checks State & Prep Payload| IndexPage[Index Page]
    
    %% Primary Route
    IndexPage -->|5a. Invoke Edge Function| EdgeFunction[Supabase Edge Function]
    EdgeFunction -->|6a. Call API| GeminiCloud[Google Gemini API]
    GeminiCloud -->|7a. Returns JSON Response| EdgeFunction
    EdgeFunction -->|8a. Format & Respond| IndexPage
    
    %% Fallback 1
    IndexPage -.->|5b. HTTP 404/Fail Fallback| GeminiClient[Client-side Gemini API Fetch]
    GeminiClient -.->|6b. Direct API Call| GeminiCloud
    GeminiCloud -.->|7b. Return JSON| GeminiClient
    GeminiClient -.->|8b. Clean Response| IndexPage
    
    %% Fallback 2
    IndexPage -.->|5c. HTTP 429/Fail Fallback| MockEngine[Local Mock Engine]
    MockEngine -.->|6c. Heuristic Chart Synthesis| IndexPage
    
    IndexPage -->|9. Render Output| ChartCard[ChartCard Component]
    ChartCard -->|10. Draw Canvas| Recharts[Recharts Graph Engine]
    ChartCard -->|11. Export as PNG| HTML2Canvas[html2canvas Utility]
```

---

## 📂 Folder Structure

```
├── .vscode/                   # VS Code configuration (Deno integration files)
├── supabase/                  # Supabase local configuration & code
│   ├── config.toml            # Project ID references
│   └── functions/             # Serverless Edge Functions
│       ├── analyze-data/      # The Deno serverless function
│       │   └── index.ts       # Core prompt construction and Gemini client
│       └── deno.json          # Deno compiler specifications
├── src/                       # React frontend source files
│   ├── components/            # UI Components
│   │   ├── dashboard/         # Dashboard layout, upload, chat, and cards
│   │   └── ui/                # shadcn primitives (button, input, toast)
│   ├── hooks/                 # Reusable custom React hooks
│   ├── integrations/          # Supabase Client connections
│   ├── lib/                   # Zustand store, global types, and utils
│   ├── pages/                 # Root routes (Index.tsx workspace)
│   └── test/                  # Test setups
└── tailwind.config.ts         # Visual tokens, palettes, and animations
```

---

## 🚀 Installation

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or higher)
* [NPM](https://www.npmjs.com/) or [Bun](https://bun.sh/)
* Google Gemini API Key ([Get it from Google AI Studio](https://aistudio.google.com/))
* Supabase Account & Project ID (Optional for local development)

### Step-by-Step Setup
1. **Clone the Repository**:
   ```bash
   git clone https://github.com/dhanushri-g/AskDataDashboard.git
   cd AskDataDashboard
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
   VITE_SUPABASE_ANON_KEY="your-anon-public-key"
   VITE_GEMINI_API_KEY="your-google-gemini-api-key"
   ```

---

## 🔑 Environment Variables

| Variable | Description | Requirement |
|---|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project API URL endpoint. | **Required** |
| `VITE_SUPABASE_ANON_KEY` | Public anon key of your Supabase instance. | **Required** |
| `VITE_GEMINI_API_KEY` | Client-side Google Gemini key (enables direct local fallback bypass). | **Optional** (highly recommended for local testing) |
| `GEMINI_API_KEY` | Supabase Server Secret variable (used in cloud deployed functions). | **Required for Cloud Function** |

---

## 💻 Running Locally

Start the Vite development server:
```bash
npm run dev
```
The application will start on **`http://localhost:8080`**.

### Verify Code Quality & Builds
```bash
# Run TypeScript compilation checks
npx tsc --noEmit

# Run ESLint linter
npm run lint

# Compile production bundle
npm run build
```

---

## ☁️ Deployment

### 1. Frontend Hosting
The frontend compiles into a static single-page application (SPA). You can deploy the generated `dist/` directory to **Vercel**, **Netlify**, or **GitHub Pages**.

### 2. Supabase Edge Function Deployment
To deploy the Edge Function to the cloud, use the automated script or the CLI:

#### Method A: PowerShell Automated Deploy (Recommended)
```powershell
.\deploy-edge-function.ps1 -GeminiApiKey "YOUR_GEMINI_API_KEY"
```

#### Method B: Manual CLI Deploy
```bash
# Link your local CLI to your project
supabase link --project-ref your-project-id

# Set the Gemini API key secret in Supabase
supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY

# Deploy the Edge function
supabase functions deploy analyze-data --no-verify-jwt
```

---

## 🧠 AI Workflow

The translation of natural language into visual charts follows a strict structured query generation flow:

```
[User Request] ➔ [Context Extraction] ➔ [Prompt Compilation] ➔ [JSON Mode Request] ➔ [Validation] ➔ [Render]
```

1. **Context Extraction**: The app reads the dataset schema (column list), overall row counts, and the first 3 rows of data as string values.
2. **Prompt Compilation**: A system prompt instructs the model on rules:
   * Define an query execution logic (`sql` representation).
   * Map keywords: "trend" to `line`/`area`, "comparison" to `bar`, "share" to `pie`.
   * Return exactly `5-12` data aggregations.
3. **Structured JSON Mode**: The prompt queries Gemini with `responseMimeType: "application/json"`, enforcing the following return scheme:
   ```json
   {
     "sql": "SELECT category, SUM(sales) FROM dataset GROUP BY category",
     "chartType": "bar",
     "title": "Sales by Category",
     "insight": "Category X has the highest volume of sales.",
     "xKey": "category",
     "yKeys": ["sales"],
     "data": [
       { "category": "A", "sales": 100 },
       { "category": "B", "sales": 80 }
     ]
   }
   ```

---

## 📁 Supported File Formats

* **CSV (`.csv`)**: Standard comma-separated files.
  * Autodetects header keys on row 1.
  * Converts numeric strings to floats automatically.
  * Handles empty rows and missing cells safely.

---

## 📊 Supported Chart Types

| Chart Type | Best Used For | Visualization Style |
|---|---|---|
| **Bar Chart** | Categorical comparisons (e.g. Sales by Product). | Flat rectangular blocks with rounded caps. |
| **Line Chart** | Continuous temporal trends (e.g. Monthly Revenue). | Smooth monotone paths with custom strokes. |
| **Area Chart** | Cumulative volumes and trends over time. | Filled gradient paths representing weight volumes. |
| **Pie Chart** | Parts-of-a-whole distributions (e.g. Market Share). | Exploded donut rings with percentage tags. |

---

## 💡 Example Queries

* `"Show total revenue by region"` (Generates a Bar/Pie Chart comparing sales regions)
* `"Monthly sales trend over time"` (Generates a Line Chart plotting chronological months)
* `"Top 5 products by revenue"` (Returns a sorted Bar Chart displaying the highest values)
* `"Distribution of order values"` (Aggregates order totals in categories)

---

## 🛡️ Error Handling & Resilience

This application is built defensively to prevent outages or generic error states:

* **HTTP 404 (Function Not Found)**: Automatically catches missing remote Edge Functions and switches to browser fallback.
* **HTTP 429 (Rate Limits/Quota Exceeded)**: Detects API key limits and moves execution to a **Local Mock Generator**, creating an interactive chart simulating the query heuristics using your live dataset structure.
* **Invalid Key Format**: Pre-validates keys in `.env` (ensures they start with `AIzaSy`). Falls back to mock execution immediately if the key is structurally incorrect to bypass request failures.

---

## 🚀 Performance & Security

* **Performance**: State synchronization is managed via lightweight sub-component hook subscriptions in Zustand, avoiding unnecessary DOM updates in long lists.
* **Security**: API Secrets are kept server-side in Supabase Secrets. For local development, keys in `.env` are protected using standard build file ignore patterns.

---

## 🔮 Future Improvements

- [ ] Support for Excel (`.xlsx` / `.xls`) and JSON file uploads.
- [ ] Multi-series chart overlays (double Y-axis layouts).
- [ ] Direct export of aggregated tabular data as CSV.
- [ ] Interactive chart drill-downs (click on a segment to filter the dataset).

---

## 📄 License
This project is licensed under the MIT License - see the LICENSE file for details.

---

## ✍️ Author
**Dhanushri G**  
*Full Stack Developer & Technical Engineer*  
* GitHub: [@dhanushri-g](https://github.com/dhanushri-g)

---

## ❤️ Acknowledgements
* [Google AI Studio](https://aistudio.google.com/) for Gemini models.
* [Supabase](https://supabase.com) for their serverless ecosystem.
* [Recharts](https://recharts.org/) for beautiful React charts.
