const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface LoginData {
  email: string;
  password: string;
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

interface TransferData {
  recipientUserId: string;
  currency: string;
  amount: number;
}

interface ExchangeData {
  fromCurrency: string;
  toCurrency: string;
  amount: number;
}

class ApiClient {
  private getAuthHeader(): HeadersInit {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...this.getAuthHeader(),
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'An error occurred' }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Auth endpoints
  async login(data: LoginData) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async register(data: RegisterData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  async getProfile() {
    return this.request('/auth/profile');
  }

  // Account endpoints
  async getAccounts() {
    return this.request('/accounts');
  }

  async getAccountBalance(accountId: string) {
    return this.request(`/accounts/${accountId}/balance`);
  }

  // Transaction endpoints
  async transfer(data: TransferData) {
    return this.request('/transactions/transfer', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async exchange(data: ExchangeData) {
    return this.request('/transactions/exchange', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTransactions(params?: { type?: string; page?: number; limit?: number }) {
    const searchParams = new URLSearchParams();
    if (params?.type) searchParams.append('type', params.type);
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    
    const query = searchParams.toString();
    return this.request(`/transactions${query ? `?${query}` : ''}`);
  }
}

export const api = new ApiClient();
