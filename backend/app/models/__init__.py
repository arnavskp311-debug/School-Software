"""ORM model package — import all models so Base.metadata.create_all() picks them up."""

from app.models import school     # noqa: F401
from app.models import user       # noqa: F401
from app.models import admission  # noqa: F401
from app.models import student    # noqa: F401
