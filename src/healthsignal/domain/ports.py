"""Domain Port: Abstract contract for reading consolidated dashboard clinical data."""

from abc import ABC, abstractmethod
from typing import Any, Dict


class DashboardRepositoryPort(ABC):
    """Port inverted by infrastructure adapters (JSON file, SQL DB, API)."""

    @abstractmethod
    def load_database(self) -> Dict[str, Any]:
        """Return the consolidated clinical dashboard payload."""
