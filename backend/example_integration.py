"""
LLM Eval Platform — Example Integration
Shows how to connect your Python AI service to the dashboard.

Run this after starting the backend:
    docker-compose up -d
    python example_integration.py
"""
import time
import random
from llm_eval import LLMEvalClient


def main():
    # ─── 1. Setup ─────────────────────────────────────
    # First, register via the API or dashboard to get an API key.
    # For this example, we assume you have one.
    
    client = LLMEvalClient(
        api_key="le_your_api_key_here",  # Replace with your actual API key
        base_url="http://localhost:8000",
    )

    # Create a project (or use an existing one)
    project = client.create_project("My AI Service")
    if project:
        client.project_id = project["id"]
        print(f"✅ Created project: {project['name']} (ID: {project['id']})")
    else:
        print("⚠️  Could not create project. Make sure the API is running.")
        return

    # ─── 2. Log Production Traces ─────────────────────
    print("\n📊 Logging sample production traces...")
    
    sample_conversations = [
        {
            "prompt": "What is the refund policy for enterprise plans?",
            "response": "Our enterprise refund policy allows for a full refund within 30 days of purchase. After that, we offer prorated refunds for the remaining subscription period.",
            "model": "gpt-4.1",
        },
        {
            "prompt": "How do I configure SSO with Azure AD?",
            "response": "To configure SSO with Azure AD: 1) Navigate to Settings > Authentication, 2) Click 'Add Provider', 3) Select Azure AD, 4) Enter your Tenant ID and Client ID from the Azure portal.",
            "model": "claude-sonnet-4",
        },
        {
            "prompt": "Summarize the Q4 earnings report",
            "response": "Q4 showed strong revenue growth of 23% YoY, reaching $4.2B. Operating margin improved to 28%, driven by AI product adoption. The company raised full-year guidance.",
            "model": "gemini-2.5-pro",
        },
        {
            "prompt": "Write a Python function to sort a list",
            "response": "```python\ndef sort_list(lst, reverse=False):\n    return sorted(lst, reverse=reverse)\n```",
            "model": "gpt-4.1",
        },
        {
            "prompt": "What are the system requirements?",
            "response": "Minimum requirements: 8GB RAM, 4-core CPU, 50GB disk. Recommended: 16GB RAM, 8-core CPU, 100GB SSD. Supports Linux, macOS, and Windows.",
            "model": "llama-4-scout",
        },
    ]

    for conv in sample_conversations:
        latency = random.uniform(200, 2500)  # Simulated latency
        tokens_in = random.randint(20, 100)
        tokens_out = random.randint(50, 300)
        cost = (tokens_in * 0.00003 + tokens_out * 0.00006)  # Simulated cost

        result = client.log(
            model_name=conv["model"],
            prompt=conv["prompt"],
            response=conv["response"],
            latency_ms=round(latency, 2),
            tokens_input=tokens_in,
            tokens_output=tokens_out,
            cost_usd=round(cost, 6),
            tags={"source": "example_integration", "type": "qa"},
        )
        if result:
            print(f"  ✓ Logged trace for {conv['model']}")
        time.sleep(0.1)

    # ─── 3. Use the @trace Decorator ──────────────────
    print("\n🔍 Using @trace decorator for automatic logging...")

    @client.trace(model_name="gpt-4.1", tags={"endpoint": "/generate"})
    def generate_response(prompt):
        """Simulated AI function — in reality this would call your LLM."""
        time.sleep(random.uniform(0.1, 0.5))  # Simulate latency
        return f"AI response to: {prompt}"

    # These calls are automatically logged
    generate_response("Tell me about quantum computing")
    generate_response("What is machine learning?")
    generate_response("Explain neural networks")

    # Flush any remaining buffered traces
    client.flush()
    print("  ✓ Auto-traced 3 function calls")

    # ─── 4. Create a Dataset ──────────────────────────
    print("\n📁 Creating evaluation dataset...")
    
    dataset = client.create_dataset("Customer Support QA")
    if dataset:
        print(f"  ✓ Created dataset: {dataset['name']} (ID: {dataset['id']})")

        records = [
            {
                "input_text": "What is the refund policy?",
                "expected_output": "Full refund within 30 days of purchase.",
                "context": "Refund policy document section 3.2",
            },
            {
                "input_text": "How to reset my password?",
                "expected_output": "Go to Settings > Security > Reset Password.",
                "context": "User guide chapter 2",
            },
            {
                "input_text": "What are the pricing tiers?",
                "expected_output": "Free, Pro ($29/mo), and Enterprise (custom).",
                "context": "Pricing page FAQ",
            },
        ]
        result = client.add_records(dataset["id"], records)
        if result:
            print(f"  ✓ Added {len(records)} records to dataset")

    # ─── 5. Start an Evaluation Run ───────────────────
    print("\n🧪 Starting evaluation run...")
    
    if dataset:
        eval_run = client.create_eval_run(
            model_name="gpt-4.1",
            dataset_id=dataset["id"],
            metrics=["exact_match", "f1_overlap", "length_ratio"],
            name="Customer Support QA Eval - GPT-4.1",
        )
        if eval_run:
            print(f"  ✓ Eval run started: {eval_run['id']} (status: {eval_run['status']})")

    # ─── Done! ────────────────────────────────────────
    print("\n🎉 Integration complete!")
    print("   Open http://localhost:3000 to see your data in the dashboard.")

    client.close()


if __name__ == "__main__":
    main()
