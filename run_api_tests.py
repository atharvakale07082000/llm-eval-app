import asyncio
import subprocess
import sys
import os

def run_pytest():
    print("🚀 Running API Integration Tests...")
    # Add backend/tests to python path to allow imports of api_client
    env = os.environ.copy()
    env["PYTHONPATH"] = os.path.join(os.getcwd(), "backend", "tests") + ":" + env.get("PYTHONPATH", "")
    
    result = subprocess.run(
        ["pytest", "backend/tests", "-v"],
        env=env,
        capture_output=False
    )
    
    if result.returncode == 0:
        print("\n✅ All API tests passed!")
    else:
        print("\n❌ Some tests failed.")
    
    sys.exit(result.returncode)

if __name__ == "__main__":
    run_pytest()
