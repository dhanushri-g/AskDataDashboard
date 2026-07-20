# deploy-edge-function.ps1
# Run this script once to deploy the analyze-data edge function to Supabase.
# Prerequisites: Supabase CLI installed (npm install -g supabase)

param(
    [Parameter(Mandatory=$true, HelpMessage="Your Google Gemini API key from https://aistudio.google.com/apikey")]
    [string]$GeminiApiKey
)

$PROJECT_REF = "kthaogobpuwrravruqek"

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " AskData Dashboard — Edge Function Deployer" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Login check
Write-Host "[1/4] Checking Supabase login..." -ForegroundColor Yellow
try {
    $whoami = supabase --version 2>&1
    Write-Host "      Supabase CLI: $whoami" -ForegroundColor Green
} catch {
    Write-Host "      ERROR: Supabase CLI not found. Install it: npm install -g supabase" -ForegroundColor Red
    exit 1
}

# Step 2: Link project
Write-Host "[2/4] Linking to project $PROJECT_REF ..." -ForegroundColor Yellow
supabase link --project-ref $PROJECT_REF
if ($LASTEXITCODE -ne 0) {
    Write-Host "      ERROR: supabase link failed. Run: supabase login" -ForegroundColor Red
    exit 1
}
Write-Host "      Linked successfully." -ForegroundColor Green

# Step 3: Set Gemini secret
Write-Host "[3/4] Setting GEMINI_API_KEY secret..." -ForegroundColor Yellow
supabase secrets set GEMINI_API_KEY=$GeminiApiKey
if ($LASTEXITCODE -ne 0) {
    Write-Host "      ERROR: Failed to set secret." -ForegroundColor Red
    exit 1
}
Write-Host "      Secret set." -ForegroundColor Green

# Step 4: Deploy function
Write-Host "[4/4] Deploying analyze-data edge function..." -ForegroundColor Yellow
supabase functions deploy analyze-data --no-verify-jwt
if ($LASTEXITCODE -ne 0) {
    Write-Host "      ERROR: Deployment failed." -ForegroundColor Red
    exit 1
}
Write-Host "      Deployed successfully!" -ForegroundColor Green

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " Deployment complete!" -ForegroundColor Green
Write-Host " Function URL: https://$PROJECT_REF.supabase.co/functions/v1/analyze-data" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Cyan
