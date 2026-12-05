from fastapi import APIRouter, FastAPI
from starlette.middleware.sessions import SessionMiddleware

from app.config import get_impostazioni
from app.routers import auth, budget, categorie, importazioni, impostazioni, movimenti, obiettivi, regole, report, token


def crea_app() -> FastAPI:
    app = FastAPI(title="Spese", docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None)
    imp = get_impostazioni()
    app.add_middleware(
        SessionMiddleware, secret_key=imp.secret_key, https_only=imp.cookie_secure, same_site="lax",
        session_cookie="spese_api", path="/api",
    )
    api = APIRouter(prefix="/api")

    @api.get("/salute")
    def salute() -> str:
        return "ok"

    for r in (auth, movimenti, importazioni, categorie, budget, obiettivi, impostazioni, regole, report, token):
        api.include_router(r.router)
    app.include_router(api)
    return app


app = crea_app()
