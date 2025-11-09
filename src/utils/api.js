// API utility for handling API URLs in development and production
const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export const apiUrl = (endpoint) => {
  // Remove leading slash from endpoint if present
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
  
  // If VITE_API_URL is set, use it (production)
  if (API_BASE_URL) {
    return `${API_BASE_URL}/${cleanEndpoint}`;
  }
  
  // Otherwise, use relative URL (works with proxy in dev, or same origin in prod)
  return `/api/${cleanEndpoint}`;
};

export const fetchAPI = async (endpoint, options = {}) => {
  const url = apiUrl(endpoint);
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
};

