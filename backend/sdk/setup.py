from setuptools import setup, find_packages

setup(
    name="llm-eval-sdk",
    version="0.1.0",
    description="Python SDK for the LLM Eval Platform",
    packages=find_packages(),
    python_requires=">=3.10",
    install_requires=[
        "httpx>=0.24.0",
    ],
    extras_require={
        "dev": ["pytest", "pytest-asyncio"],
    },
)
