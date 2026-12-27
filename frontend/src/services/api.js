import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Health Check
// Risk Events
export const getRiskEvents = async (params = {}) => {
    const response = await api.get('/risks', { params });
    return response.data;
};

// One page of events, with the number of matches on all pages
export const getRiskPage = async (params = {}) => {
    const response = await api.get('/risks', { params });
    return { events: response.data, total: Number(response.headers['x-total-count'] ?? response.data.length) };
};

export const getRiskCounts = async (userId = null) => {
    const params = {};
    if (userId) params.user_id = userId;
    try {
        const response = await api.get('/risks/count', { params });
        return response.data;
    } catch (error) {
        console.error('getRiskCounts failed:', error);
        throw error;
    }
};

export const getUserRisks = async (userId) => {
    const response = await api.get(`/risks/user/${userId}`);
    return response.data;
};

// Explanations
export const getExplanation = async (eventId) => {
    const response = await api.get(`/explain/${eventId}`);
    return response.data;
};

/** The event in simple words, written by the AI on the server's PC. Can take a minute. */
export const getSimpleExplanation = async (eventId) => {
    const response = await api.get(`/explain/${eventId}/simple`);
    return response.data;
};

// User Baselines
export const getAllUsers = async () => {
    const response = await api.get('/users');
    return response.data;
};

export const getUserBaseline = async (userId) => {
    const response = await api.get(`/users/${userId}/baseline`);
    return response.data;
};

export const getEventDivergence = async (eventId) => {
    const response = await api.get(`/baselines/divergence/${eventId}`);
    return response.data;
};

// Risk Trajectories
export const getUserTrajectory = async (userId, lookbackDays = null) => {
    const params = lookbackDays ? { lookback_days: lookbackDays } : {};
    const response = await api.get(`/users/${userId}/trajectory`, { params });
    return response.data;
};

export const getUserEscalation = async (userId) => {
    const response = await api.get(`/users/${userId}/escalation`);
    return response.data;
};

export const getUserPatterns = async (userId) => {
    const response = await api.get(`/users/${userId}/patterns`);
    return response.data;
};

export const getTrajectoryStatistics = async () => {
    const response = await api.get('/analytics/trajectory-statistics');
    return response.data;
};

// How the user's habits compare with everyone's
export const getUserBehavior = async (userId) => {
    const response = await api.get(`/users/${userId}/behavior`);
    return response.data;
};

// Attack Chains
export const getChainStatistics = async () => {
    const response = await api.get('/analytics/chain-statistics');
    return response.data;
};

export const getUserChains = async (userId) => {
    const response = await api.get(`/users/${userId}/chains/summary`);
    return response.data;
};

export const getUserChainsList = async (userId) => {
    const response = await api.get(`/users/${userId}/chains`);
    return response.data;
};

export const getHighRiskChains = async (params = {}) => {
    const response = await api.get('/chains/high-risk', { params });
    return response.data;
};

// Analytics
export const getOverview = async (days = 7, history = 40) => {
    const response = await api.get('/analytics/overview', { params: { days, history } });
    return response.data;
};

export const getTrendingUsers = async (params = {}) => {
    const response = await api.get('/analytics/trending-users', { params });
    return response.data;
};

export const getChainPatterns = async (params = {}) => {
    const response = await api.get('/analytics/chains', { params });
    return response.data;
};

// Alias for backward compatibility
export const getAttackPatterns = getChainPatterns;

// Pipeline
export const runPipeline = async () => {
    const response = await api.post('/pipeline/run-all');
    return response.data;
};

export const getModelMetrics = async () => {
    const response = await api.get('/metrics');
    return response.data;
};

// Simulation
export const getSimulationOptions = async () => {
    const response = await api.get('/simulation/options');
    return response.data;
};

export const injectThreat = async (data) => {
    const response = await api.post('/simulation/inject', data);
    return response.data;
};

export const getSimulationStatus = async (userId = null) => {
    const params = userId ? { user_id: userId } : {};
    const response = await api.get('/simulation/status', { params });
    return response.data;
};

export default api;
