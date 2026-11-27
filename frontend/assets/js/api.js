const GBK_API = {
  baseUrl: '/api/v1',
  tokenKey: 'gbk_auth_token',
  userKey: 'gbk_auth_user',

  getToken() {
    return localStorage.getItem(this.tokenKey);
  },

  setToken(token) {
    localStorage.setItem(this.tokenKey, token);
  },

  clearToken() {
    localStorage.removeItem(this.tokenKey);
  },

  getUser() {
    try {
      const raw = localStorage.getItem(this.userKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setSession(token, user) {
    if (token) localStorage.setItem(this.tokenKey, token);
    if (user) localStorage.setItem(this.userKey, JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const isFormData = options.body instanceof FormData;

    const headers = {
      ...(options.headers || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (!isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers
    });

    const contentType = response.headers.get('content-type') || '';
    let payload = null;

    if (contentType.includes('application/json')) {
      payload = await response.json();
    } else {
      const text = await response.text();
      payload = { success: response.ok, message: text || `HTTP Error ${response.status}` };
    }

    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      this.clearSession();
      window.location.href = '/pages/login.html';
      throw new Error('Sesi Anda telah berakhir. Silakan login kembali.');
    }

    if (!response.ok || (payload && payload.success === false)) {
      throw new Error((payload && payload.message) || `Permintaan gagal (${response.status})`);
    }

    return payload;
  }
};
