/**
 * LLM Eval Platform — API Client
 * Replaces mock data with real API calls.
 * Uses this file as a centralized data layer.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const API_PREFIX = '/api/v1';

class ApiClient {
    constructor() {
        this.token = null;
        this.baseUrl = `${API_BASE}${API_PREFIX}`;
    }

    setToken(token) {
        this.token = token;
        if (typeof window !== 'undefined') {
            localStorage.setItem('llmeval_token', token);
        }
    }

    getToken() {
        if (this.token) return this.token;
        if (typeof window !== 'undefined') {
            this.token = localStorage.getItem('llmeval_token');
        }
        return this.token;
    }

    clearToken() {
        this.token = null;
        if (typeof window !== 'undefined') {
            localStorage.removeItem('llmeval_token');
        }
    }

    async request(path, options = {}) {
        const url = `${this.baseUrl}${path}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(url, {
            ...options,
            headers,
        });

        if (response.status === 401) {
            this.clearToken();
            if (typeof window !== 'undefined') {
                window.location.href = '/login';
            }
            throw new Error('Unauthorized');
        }

        if (!response.ok) {
            const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
            throw new Error(error.detail || `HTTP ${response.status}`);
        }

        return response.json();
    }

    // ─── Auth ────────────────────────────────────────
    async register(email, password, fullName, orgName) {
        const data = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password, full_name: fullName, org_name: orgName }),
        });
        this.setToken(data.access_token);
        return data;
    }

    async login(email, password) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
        this.setToken(data.access_token);
        return data;
    }

    async getMe() {
        return this.request('/auth/me');
    }

    async createApiKey(name) {
        return this.request('/auth/api-keys', {
            method: 'POST',
            body: JSON.stringify({ name }),
        });
    }

    async listApiKeys() {
        return this.request('/auth/api-keys');
    }

    // ─── Projects ────────────────────────────────────
    async createProject(name) {
        return this.request('/projects', {
            method: 'POST',
            body: JSON.stringify({ name }),
        });
    }

    async listProjects() {
        return this.request('/projects');
    }

    async getProject(id) {
        return this.request(`/projects/${id}`);
    }

    // ─── Datasets ────────────────────────────────────
    async createDataset(projectId, name, description = null) {
        return this.request(`/datasets?project_id=${projectId}`, {
            method: 'POST',
            body: JSON.stringify({ name, description }),
        });
    }

    async listDatasets(projectId) {
        return this.request(`/datasets?project_id=${projectId}`);
    }

    async addRecords(datasetId, records) {
        return this.request(`/datasets/${datasetId}/records`, {
            method: 'POST',
            body: JSON.stringify(records),
        });
    }

    // ─── Evaluations ─────────────────────────────────
    async createEvalRun(projectId, { modelName, datasetId, metrics, name }) {
        return this.request(`/evaluations?project_id=${projectId}`, {
            method: 'POST',
            body: JSON.stringify({
                model_name: modelName,
                dataset_id: datasetId,
                metrics: metrics || ['correctness', 'relevance'],
                name,
            }),
        });
    }

    async listEvalRuns(projectId, status = null) {
        const params = status ? `&status=${status}` : '';
        return this.request(`/evaluations?project_id=${projectId}${params}`);
    }

    async getEvalRun(runId) {
        return this.request(`/evaluations/${runId}`);
    }

    async getEvalResults(runId, page = 1) {
        return this.request(`/evaluations/${runId}/results?page=${page}`);
    }

    // ─── Monitoring ──────────────────────────────────
    async logTrace(projectId, traceData) {
        return this.request(`/monitoring/traces?project_id=${projectId}`, {
            method: 'POST',
            body: JSON.stringify(traceData),
        });
    }

    async listTraces(projectId, { modelName, hours = 24, page = 1 } = {}) {
        const params = new URLSearchParams({ project_id: projectId, hours, page });
        if (modelName) params.set('model_name', modelName);
        return this.request(`/monitoring/traces?${params}`);
    }

    async getKPIs(projectId, hours = 24) {
        return this.request(`/monitoring/kpis?project_id=${projectId}&hours=${hours}`);
    }

    async listAlerts(resolved = false) {
        return this.request(`/monitoring/alerts?resolved=${resolved}`);
    }

    async resolveAlert(alertId) {
        return this.request(`/monitoring/alerts/${alertId}/resolve`, {
            method: 'PATCH',
        });
    }

    // ─── Playground ──────────────────────────────────
    async testPlayground({ prompt, modelName, provider, apiKey, reference, metrics }) {
        return this.request('/playground/test', {
            method: 'POST',
            body: JSON.stringify({
                prompt,
                model_name: modelName,
                provider,
                api_key: apiKey,
                reference,
                metrics
            }),
        });
    }
}

// Singleton instance
export const api = new ApiClient();
export default api;
