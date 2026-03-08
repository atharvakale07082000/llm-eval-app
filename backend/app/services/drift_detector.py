import random
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from uuid import UUID

class DriftDetector:
    """
    Statistical Drift Detection Service.
    Monitors metric distributions over time to detect significant shifts.
    """
    
    async def detect_drift(self, project_id: UUID, metric_name: str, current_value: float) -> Optional[Dict]:
        """
        Check if the current metric value deviates significantly from the baseline.
        This is a simplified version using random thresholds to simulate detection.
        """
        # In a real app, you'd fetch the last N days/hours of data from MongoDB
        # and compute mean/std-dev or use something like PSI (Population Stability Index).
        
        # Simulate simple threshold-based 'drift' for demo purposes
        baseline_avg = 0.85 # Assume high quality is baseline
        if metric_name == "quality" and current_value < 0.7:
             return {
                "metric": metric_name,
                "baseline": baseline_avg,
                "current": current_value,
                "severity": "high",
                "message": f"Significant drift detected in {metric_name}. Quality dropped below 70%."
            }
        
        if metric_name == "latency" and current_value > 2000: # 2s
            return {
                "metric": metric_name,
                "baseline": 500,
                "current": current_value,
                "severity": "medium",
                "message": f"Latency spike detected: {current_value}ms vs 500ms baseline."
            }
            
        return None

drift_detector = DriftDetector()
