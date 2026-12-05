from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Impostazioni(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="SPESE_")

    db_url: str
    db_analytics_url: str
    password_hash: str
    api_token_hash: str
    secret_key: str
    cookie_secure: bool = True


@lru_cache
def get_impostazioni() -> Impostazioni:
    return Impostazioni()
