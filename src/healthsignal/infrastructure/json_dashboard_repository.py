"""Infrastructure Adapter: Loads consolidated RISA dashboard data from JSON."""

import json
from pathlib import Path
from typing import Any, Dict

from healthsignal.domain.ports import DashboardRepositoryPort


class JsonDashboardRepository(DashboardRepositoryPort):
    """Concrete repository reading dashboard/data/healthsignal_db.json."""

    def __init__(self, json_path: Path):
        self._json_path = Path(json_path)

    def load_database(self) -> Dict[str, Any]:
        with self._json_path.open("r", encoding="utf-8") as fh:
            return json.load(fh)
