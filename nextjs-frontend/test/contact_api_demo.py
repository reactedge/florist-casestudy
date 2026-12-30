"""Run with py-api-contact's dev environment and its src and tests on PYTHONPATH."""

from pathlib import Path
from tempfile import TemporaryDirectory

import httpx
import uvicorn
from conftest import Providers

from contactus.config import Settings
from contactus.main import create_app

if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        settings = Settings(
            _env_file=None,
            consumers={
                "127.0.0.1": {
                    "origins": ["http://127.0.0.1:3088"],
                    "categories": ["general", "bouquet", "delivery", "availability", "privacy"],
                    "sender": "demo@flowers.test",
                    "recipient": "owner@flowers.test",
                    "turnstile_secret": "secret-127.0.0.1",
                    "brevo_api_key": "mock",
                }
            },
            contact_submissions_db=Path(directory) / "test.sqlite",
            otel_endpoint="http://127.0.0.1:4317",
        )
        # Mock only outbound provider calls so the API still exports its real spans.
        app = create_app(settings, transport=httpx.MockTransport(Providers().dispatch))
        uvicorn.run(app, host="127.0.0.1", port=8002, access_log=False)
