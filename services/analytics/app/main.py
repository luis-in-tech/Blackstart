"""FastAPI 0.164.0 entrypoint for Blackstart read-only telemetry & macro stress engine."""

from __future__ import annotations

import hmac
import html
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.responses import HTMLResponse, JSONResponse

from app.analytics import compute_feeder_load_analytics
from app.config import load_settings
from app.ml_engine import run_isolation_forest_disaggregation, run_monte_carlo_macro_stress
from app.schemas import (
    FeederAnalysisRequest,
    FeederAnalysisResponse,
    FeederLoadRequest,
    FeederLoadResponse,
    HealthResponse,
    MacroStressRequest,
    MacroStressResponse,
)

settings = load_settings()

app = FastAPI(
    title="Blackstart Analytics Engine",
    version="0.2.0",
    description=(
        "Strictly read-only OT distribution telemetry, Isolation Forest, and Monte Carlo engine."
    ),
)


@app.middleware("http")
async def security_and_internal_auth_middleware(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Attach security headers and enforce optional internal service key on mutating calls."""
    if (
        settings.internal_api_key
        and request.url.path not in ("/", "/health", "/favicon.ico")
        and not hmac.compare_digest(
            request.headers.get("x-blackstart-internal-key", ""),
            settings.internal_api_key,
        )
    ):
        return JSONResponse(
            status_code=401,
            content={"detail": "Unauthorized internal service key"},
        )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-OT-Posture"] = "read-only-air-gapped"
    return response


def _render_status_page() -> str:
    """Render a self-contained dark-mode status page for browser visitors."""
    console_url = html.escape(settings.web_console_url, quote=True)
    raw_tz = settings.tz.strip()
    timezone_label = (
        "Asia/Manila (UTC+8)"
        if not raw_tz or raw_tz.startswith(":") or raw_tz.upper() == "UTC"
        else html.escape(raw_tz)
    )
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Blackstart Analytics Engine</title>
  <style>
    :root {{
      color-scheme: dark;
      --bg: #070B14;
      --surface: #0D131F;
      --border: rgba(148, 163, 184, 0.16);
      --cyan: #22D3EE;
      --emerald: #10B981;
      --amber: #F59E0B;
      --text: #F1F5F9;
      --muted: #94A3B8;
    }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background:
        radial-gradient(circle at 18% 15%, rgba(34, 211, 238, 0.10), transparent 42%),
        radial-gradient(circle at 82% 85%, rgba(16, 185, 129, 0.08), transparent 45%),
        var(--bg);
      color: var(--text);
      font-family: Inter, "Segoe UI", system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }}
    .card {{
      width: 100%;
      max-width: 760px;
      background: rgba(13, 19, 31, 0.92);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 32px;
      box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.85);
    }}
    .pill {{
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid rgba(16, 185, 129, 0.35);
      background: rgba(16, 185, 129, 0.10);
      color: var(--emerald);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
    }}
    .dot {{
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--emerald);
    }}
    h1 {{
      margin: 18px 0 10px;
      font-size: 28px;
      line-height: 1.2;
      letter-spacing: -0.02em;
    }}
    .subtitle {{
      margin: 0;
      color: var(--muted);
      font-size: 14px;
      line-height: 1.6;
    }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin: 24px 0;
    }}
    .metric {{
      background: rgba(7, 11, 20, 0.85);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px;
    }}
    .metric-label {{
      color: var(--muted);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }}
    .metric-value {{
      margin-top: 6px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
    }}
    .metric-value.cyan {{ color: var(--cyan); }}
    .metric-value.emerald {{ color: var(--emerald); }}
    table {{
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 13px;
    }}
    th, td {{
      text-align: left;
      padding: 10px 8px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    }}
    th {{
      color: var(--muted);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 600;
    }}
    code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: var(--cyan);
    }}
    .tag-public {{
      color: var(--emerald);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 600;
    }}
    .tag-key {{
      color: var(--amber);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      font-weight: 600;
    }}
    .actions {{
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 26px;
    }}
    .btn-primary {{
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 11px 18px;
      border-radius: 10px;
      background: var(--cyan);
      color: #070B14;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
    }}
    .btn-primary:hover {{ opacity: 0.92; }}
    .btn-secondary {{
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 11px 16px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: rgba(7, 11, 20, 0.8);
      color: var(--text);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      text-decoration: none;
    }}
    .btn-secondary:hover {{ border-color: rgba(34, 211, 238, 0.45); }}
  </style>
</head>
<body>
  <main class="card">
    <div class="pill">
      <span class="dot" aria-hidden="true"></span>
      <span>ONLINE · AIR-GAPPED OT READ-ONLY</span>
    </div>
    <h1>Blackstart Analytics Engine</h1>
    <p class="subtitle">
      This is the headless Python FastAPI ML &amp; Monte Carlo microservice powering Blackstart.
      Use the interactive Blackstart Web Console for executive simulations, feeder loss triage,
      capital tranches, and field sync.
    </p>

    <section class="grid" aria-label="Service telemetry metadata">
      <div class="metric">
        <div class="metric-label">Runtime</div>
        <div class="metric-value cyan">FastAPI · Python 3.14</div>
      </div>
      <div class="metric">
        <div class="metric-label">OT Posture</div>
        <div class="metric-value emerald">Read-Only Air-Gapped</div>
      </div>
      <div class="metric">
        <div class="metric-label">Timezone</div>
        <div class="metric-value">{timezone_label}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Endpoint Security</div>
        <div class="metric-value">Internal Key Protected</div>
      </div>
    </section>

    <table>
      <thead>
        <tr>
          <th>Endpoint</th>
          <th>Purpose</th>
          <th>Access</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><code>GET /health</code></td>
          <td>Service readiness &amp; OT posture check</td>
          <td><span class="tag-public">Public</span></td>
        </tr>
        <tr>
          <td><code>POST /analyze/feeders</code></td>
          <td>Isolation Forest feeder loss disaggregation</td>
          <td><span class="tag-key">Internal Key Required</span></td>
        </tr>
        <tr>
          <td><code>POST /simulate/macro-stress</code></td>
          <td>1,000-path Luzon Monte Carlo stress engine</td>
          <td><span class="tag-key">Internal Key Required</span></td>
        </tr>
        <tr>
          <td><code>POST /v1/analytics/feeder-load</code></td>
          <td>RA 10173 hashed metering aggregation</td>
          <td><span class="tag-key">Internal Key Required</span></td>
        </tr>
      </tbody>
    </table>

    <div class="actions">
      <a class="btn-primary" href="{console_url}">Open Blackstart Web Console &rarr;</a>
      <a class="btn-secondary" href="/health">View /health JSON</a>
    </div>
  </main>
</body>
</html>"""


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def root_status() -> HTMLResponse:
    """Serve a human-friendly status page for direct browser visits."""
    return HTMLResponse(content=_render_status_page(), status_code=200)


@app.get("/favicon.ico", include_in_schema=False)
def favicon() -> Response:
    """Avoid noisy 401/404 browser favicon requests on the status page."""
    return Response(status_code=204)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service health and confirm read-only air-gapped OT posture."""
    return HealthResponse()


@app.post("/analyze/feeders", response_model=FeederAnalysisResponse)
def analyze_feeders(payload: FeederAnalysisRequest) -> FeederAnalysisResponse:
    """Run Isolation Forest loss disaggregation, ERC bleed calculation, and tranche gate check."""
    return run_isolation_forest_disaggregation(payload)


@app.post("/simulate/macro-stress", response_model=MacroStressResponse)
def simulate_macro_stress(payload: MacroStressRequest) -> MacroStressResponse:
    """Execute 1,000-iteration vectorized Monte Carlo Luzon & Pax Silica stress simulation."""
    return run_monte_carlo_macro_stress(payload)


@app.post("/v1/analytics/feeder-load", response_model=FeederLoadResponse)
def analyze_feeder_load(payload: FeederLoadRequest) -> FeederLoadResponse:
    """Aggregate RA 10173 hashed metering records into per-feeder health summaries."""
    return compute_feeder_load_analytics(payload)
