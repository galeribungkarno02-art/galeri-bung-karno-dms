document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('gbk_token') || localStorage.getItem('token');
  window.location.replace(token ? '/pages/dashboard.html' : '/pages/login.html');
});
