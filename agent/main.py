import asyncio
import logging
from livekit.agents import cli, WorkerOptions
from pizza_agent import entrypoint

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)

    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
        )
    )
