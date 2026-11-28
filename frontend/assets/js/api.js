const GbkApi = {
  getToken() {
    return localStorage.getItem('gbk_access_token');
  },

  getUser() {
    try {
      const raw = localStorage.getItem('gbk_current_user');
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  },

  saveSession(token, user) {
    localStorage.setItem('gbk_access_token', token);
    localStorage.setItem('gbk_current_user', JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem('gbk_access_token');
    localStorage.removeItem('gbk_current_user');
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(options.headers || {}),
    };

    const response = await fetch(endpoint, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && !endpoint.includes('/api/auth/login')) {
      this.clearSession();
      window.location.replace('/pages/login.html');
      throw new Error(data.message || 'Sesi berakhir. Silakan masuk kembali.');
    }

    if (!response.ok) {
      const err = new Error(data.message || 'Permintaan ke server gagal.');
      err.status = response.status;
      err.details = data.errors || null;
      throw err;
    }

    return data;
  },

  async logout() {
    try {
      await this.request('/api/auth/logout', { method: 'POST' });
    } catch (_) {}
    this.clearSession();
    window.location.replace('/pages/login.html');
  },
};
