from datetime import datetime
from typing import List, Optional
from uuid import UUID
from app.services.websocket_manager import ws_manager

class AlertingService:
    """
    Alerting Service.
    Handles delivery of alerts via WebSockets, Slack, and Email.
    """
    
    async def trigger_alert(
        self, 
        org_id: UUID, 
        project_id: UUID, 
        title: str, 
        severity: str, 
        metric_name: Optional[str] = None,
        value: Optional[float] = None
    ):
        """
        Trigger an alert across all channels.
        """
        alert_payload = {
            "type": "alert",
            "title": title,
            "severity": severity,
            "metric_name": metric_name,
            "value": value,
            "created_at": datetime.utcnow().isoformat(),
            "project_id": str(project_id)
        }
        
        # 1. Send via WebSocket to live dashboard
        await ws_manager.broadcast_to_org(org_id, alert_payload)
        
        # 2. Log to console (simulating Slack/Email)
        print(f"🔔 ALERT [{severity.upper()}]: {title} for project {project_id}")
        
        # In a real implementation:
        # if severity == "critical":
        #    await self.send_slack_message(org_id, title)
        #    await self.send_email(org_id, title)

    async def send_slack_message(self, org_id: UUID, message: str):
        # Implementation for Slack webhooks
        pass

    async def send_email(self, org_id: UUID, message: str):
        # Implementation for SendGrid/SMTP
        pass

alerting_service = AlertingService()
