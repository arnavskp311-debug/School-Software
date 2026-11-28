"""ORM model package.

Import every model module here so that Base.metadata.create_all() picks them up.
"""

from app.models import school  # noqa: F401
